from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.core.enums import Role
from app.db.session import get_db
from app.repositories.clinical import AppointmentRepository, TreatmentPlanRepository
from app.schemas import (
    AppointmentCreate, AppointmentDetail, AppointmentOut, AppointmentUpdate,
    ProcedureOut, ProcedureUpdate, TreatmentPlanCreate, TreatmentPlanOut,
    TreatmentPlanUpdate,
)

router = APIRouter(tags=["appointments"])

ALL = require_roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
FRONT_DESK = require_roles(Role.ADMIN, Role.RECEPTIONIST)
CLINICAL = require_roles(Role.DOCTOR, Role.ADMIN)


@router.get("/appointments", response_model=list[AppointmentDetail])
async def list_appointments(
    doctor_id: int | None = Query(None),
    day: datetime | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _=Depends(ALL),
):
    return await AppointmentRepository(db).list_detailed(doctor_id=doctor_id, day=day)


@router.post("/appointments", response_model=AppointmentOut, status_code=201)
async def create_appointment(
    body: AppointmentCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(FRONT_DESK),
):
    return await AppointmentRepository(db).create(**body.model_dump())


@router.patch("/appointments/{appointment_id}", response_model=AppointmentOut)
async def update_appointment(
    appointment_id: int,
    body: AppointmentUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(ALL),
):
    repo = AppointmentRepository(db)
    appt = await repo.get(appointment_id)
    if appt is None:
        raise HTTPException(404, "Appointment not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(appt, key, value)
    await db.flush()
    return appt


# ---------- Treatment plans ----------
@router.post("/treatment-plans", response_model=TreatmentPlanOut, status_code=201)
async def create_treatment_plan(
    body: TreatmentPlanCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(CLINICAL),
):
    procedures = [p.model_dump() for p in body.procedures]
    return await TreatmentPlanRepository(db).create(
        patient_id=body.patient_id,
        doctor_id=body.doctor_id,
        diagnosis=body.diagnosis,
        estimated_cost=body.estimated_cost,
        procedures=procedures,
    )


@router.get("/treatment-plans/{plan_id}", response_model=TreatmentPlanOut)
async def get_treatment_plan(
    plan_id: int, db: AsyncSession = Depends(get_db), _=Depends(ALL)
):
    plan = await TreatmentPlanRepository(db).get(plan_id)
    if plan is None:
        raise HTTPException(404, "Treatment plan not found")
    return plan


@router.patch("/treatment-plans/{plan_id}", response_model=TreatmentPlanOut)
async def update_treatment_plan(
    plan_id: int,
    body: TreatmentPlanUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(CLINICAL),
):
    repo = TreatmentPlanRepository(db)
    plan = await repo.get(plan_id)
    if plan is None:
        raise HTTPException(404, "Treatment plan not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(plan, key, value)
    await db.flush()
    return await repo.get(plan_id)


@router.patch("/procedures/{procedure_id}", response_model=ProcedureOut)
async def update_procedure(
    procedure_id: int,
    body: ProcedureUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(CLINICAL),
):
    repo = TreatmentPlanRepository(db)
    proc = await repo.get_procedure(procedure_id)
    if proc is None:
        raise HTTPException(404, "Procedure not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(proc, key, value)
    await db.flush()
    return proc
