from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.core.enums import Role
from app.db.session import get_db
from app.repositories.catalog import PaymentRepository
from app.repositories.clinical import ToothRepository, TreatmentPlanRepository
from app.repositories.patient import PatientRepository
from app.schemas import (
    PatientCreate, PatientFinance, PatientOut, PatientUpdate, PaymentCreate,
    PaymentOut, ToothOut, ToothUpdate, TreatmentPlanOut,
)

router = APIRouter(prefix="/patients", tags=["patients"])

ALL = require_roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
FRONT_DESK = require_roles(Role.ADMIN, Role.RECEPTIONIST)
CLINICAL = require_roles(Role.DOCTOR, Role.ADMIN)


@router.get("", response_model=list[PatientOut])
async def list_patients(
    search: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _=Depends(ALL),
):
    return await PatientRepository(db).list(search)


@router.post("", response_model=PatientOut, status_code=201)
async def create_patient(
    body: PatientCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(FRONT_DESK),
):
    return await PatientRepository(db).create(**body.model_dump())


@router.get("/{patient_id}", response_model=PatientOut)
async def get_patient(
    patient_id: int, db: AsyncSession = Depends(get_db), _=Depends(ALL)
):
    patient = await PatientRepository(db).get(patient_id)
    if patient is None:
        raise HTTPException(404, "Patient not found")
    return patient


@router.patch("/{patient_id}", response_model=PatientOut)
async def update_patient(
    patient_id: int,
    body: PatientUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(ALL),
):
    patient = await PatientRepository(db).get(patient_id)
    if patient is None:
        raise HTTPException(404, "Patient not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(patient, key, value)
    await db.flush()
    return patient


@router.get("/{patient_id}/treatment-plans", response_model=list[TreatmentPlanOut])
async def patient_plans(
    patient_id: int, db: AsyncSession = Depends(get_db), _=Depends(ALL)
):
    return await TreatmentPlanRepository(db).list_for_patient(patient_id)


# ---------- Finance ----------
@router.get("/{patient_id}/finance", response_model=PatientFinance)
async def patient_finance(
    patient_id: int, db: AsyncSession = Depends(get_db), _=Depends(ALL)
):
    if await PatientRepository(db).get(patient_id) is None:
        raise HTTPException(404, "Patient not found")
    return await PatientRepository(db).finance(patient_id)


@router.get("/{patient_id}/payments", response_model=list[PaymentOut])
async def patient_payments(
    patient_id: int, db: AsyncSession = Depends(get_db), _=Depends(ALL)
):
    return await PaymentRepository(db).list_for_patient(patient_id)


@router.post("/{patient_id}/payments", response_model=PaymentOut, status_code=201)
async def add_payment(
    patient_id: int,
    body: PaymentCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(FRONT_DESK),
):
    if await PatientRepository(db).get(patient_id) is None:
        raise HTTPException(404, "Patient not found")
    return await PaymentRepository(db).create(patient_id=patient_id, **body.model_dump())


# ---------- Dental chart ----------
@router.get("/{patient_id}/teeth", response_model=list[ToothOut])
async def get_teeth(
    patient_id: int, db: AsyncSession = Depends(get_db), _=Depends(ALL)
):
    if await PatientRepository(db).get(patient_id) is None:
        raise HTTPException(404, "Patient not found")
    return await ToothRepository(db).list_for_patient(patient_id)


@router.patch("/{patient_id}/teeth/{tooth}", response_model=ToothOut)
async def update_tooth(
    patient_id: int,
    tooth: int,
    body: ToothUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(CLINICAL),
):
    if await PatientRepository(db).get(patient_id) is None:
        raise HTTPException(404, "Patient not found")
    return await ToothRepository(db).upsert(patient_id, tooth, body.condition, body.note)
