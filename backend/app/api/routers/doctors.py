from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.core.enums import Role
from app.core.security import hash_password
from app.db.session import get_db
from app.repositories.clinical import AppointmentRepository, DoctorRepository
from app.repositories.user import UserRepository
from app.schemas import AppointmentDetail, DoctorCreate, DoctorOut, DoctorUpdate

router = APIRouter(prefix="/doctors", tags=["doctors"])

ALL = require_roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
ADMIN = require_roles(Role.ADMIN)


@router.get("", response_model=list[DoctorOut])
async def list_doctors(db: AsyncSession = Depends(get_db), _=Depends(ALL)):
    return await DoctorRepository(db).list()


@router.post("", response_model=DoctorOut, status_code=201)
async def create_doctor(
    body: DoctorCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(ADMIN),
):
    users = UserRepository(db)
    if await users.get_by_email(body.email):
        raise HTTPException(409, "Email already registered")
    user = await users.create(
        email=body.email,
        password_hash=hash_password(body.password),
        role=Role.DOCTOR,
        full_name=body.full_name,
    )
    return await DoctorRepository(db).create(
        user,
        specialization=body.specialization,
        working_hours=body.working_hours,
        color=body.color,
        bio=body.bio,
    )


@router.get("/{doctor_id}", response_model=DoctorOut)
async def get_doctor(
    doctor_id: int, db: AsyncSession = Depends(get_db), _=Depends(ALL)
):
    doctor = await DoctorRepository(db).get(doctor_id)
    if doctor is None:
        raise HTTPException(404, "Doctor not found")
    return doctor


@router.patch("/{doctor_id}", response_model=DoctorOut)
async def update_doctor(
    doctor_id: int,
    body: DoctorUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(ADMIN),
):
    repo = DoctorRepository(db)
    doctor = await repo.get(doctor_id)
    if doctor is None:
        raise HTTPException(404, "Doctor not found")
    data = body.model_dump(exclude_unset=True)
    full_name = data.pop("full_name", None)
    if full_name is not None:
        doctor.user.full_name = full_name
    for key, value in data.items():
        setattr(doctor, key, value)
    await db.flush()
    return await repo.get(doctor_id)


@router.get("/{doctor_id}/schedule", response_model=list[AppointmentDetail])
async def doctor_schedule(
    doctor_id: int, db: AsyncSession = Depends(get_db), _=Depends(ALL)
):
    return await AppointmentRepository(db).list_detailed(doctor_id=doctor_id)
