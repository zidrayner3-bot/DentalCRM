from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.enums import Role
from app.db.session import get_db
from app.models import User
from app.repositories.clinical import AppointmentRepository, DoctorRepository, TreatmentPlanRepository
from app.schemas import AppointmentDetail, TreatmentPlanOut

router = APIRouter(prefix="/me", tags=["me"])


@router.get("/agenda", response_model=list[AppointmentDetail])
async def my_agenda(
    day: datetime | None = Query(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Doctors see only their own appointments; front-desk sees everyone's."""
    when = day or datetime.utcnow()
    doctor_id = None
    if user.role == Role.DOCTOR:
        doctor = await DoctorRepository(db).get_by_user(user.id)
        doctor_id = doctor.id if doctor else -1
    return await AppointmentRepository(db).list_detailed(doctor_id=doctor_id, day=when)


@router.get("/treatment-plans", response_model=list[TreatmentPlanOut])
async def my_plans(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Active treatment plans assigned to the current doctor."""
    if user.role != Role.DOCTOR:
        return []
    doctor = await DoctorRepository(db).get_by_user(user.id)
    if doctor is None:
        return []
    return await TreatmentPlanRepository(db).list_for_doctor(doctor.id)
