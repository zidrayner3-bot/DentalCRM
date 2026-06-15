from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.core.enums import Role
from app.db.session import get_db
from app.models import Patient
from app.repositories.clinical import (
    AppointmentRepository, DoctorRepository, PaymentAnalytics,
    TreatmentPlanRepository,
)
from app.repositories.patient import PatientRepository
from app.schemas import (
    AppointmentsByDay, DashboardStats, DoctorLoad, RevenueByDay, StatusSlice,
)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

ADMIN = require_roles(Role.ADMIN)


@router.get("/stats", response_model=DashboardStats)
async def stats(
    db: AsyncSession = Depends(get_db),
    _=Depends(ADMIN),
):
    patients = PatientRepository(db)
    appts = AppointmentRepository(db)
    plans = TreatmentPlanRepository(db)
    doctors = DoctorRepository(db)
    money = PaymentAnalytics(db)

    new_month = await db.execute(
        select(func.count(Patient.id)).where(
            Patient.created_at >= func.date_trunc("month", func.now())
        )
    )
    return DashboardStats(
        total_patients=await patients.count(),
        appointments_today=await appts.count_today(),
        new_patients_month=new_month.scalar_one(),
        active_treatment_plans=await plans.count_active(),
        revenue_today=await money.revenue_today(),
        revenue_month=await money.revenue_month(),
        outstanding_balance=await money.outstanding(),
        doctors_count=await doctors.count(),
    )


@router.get("/appointments-by-day", response_model=list[AppointmentsByDay])
async def appointments_by_day(
    db: AsyncSession = Depends(get_db),
    _=Depends(ADMIN),
):
    rows = await AppointmentRepository(db).by_day()
    return [AppointmentsByDay(day=d, count=c) for d, c in rows]


@router.get("/revenue-by-day", response_model=list[RevenueByDay])
async def revenue_by_day(
    db: AsyncSession = Depends(get_db),
    _=Depends(ADMIN),
):
    rows = await PaymentAnalytics(db).revenue_by_day()
    return [RevenueByDay(day=d, amount=a) for d, a in rows]


@router.get("/appointment-status", response_model=list[StatusSlice])
async def appointment_status(
    db: AsyncSession = Depends(get_db),
    _=Depends(ADMIN),
):
    rows = await AppointmentRepository(db).status_breakdown()
    return [StatusSlice(status=s, count=c) for s, c in rows]


@router.get("/doctor-load", response_model=list[DoctorLoad])
async def doctor_load(
    db: AsyncSession = Depends(get_db),
    _=Depends(ADMIN),
):
    rows = await AppointmentRepository(db).load_by_doctor()
    return [
        DoctorLoad(doctor_id=did, name=name, color=color, appointments=count, revenue=0)
        for did, name, color, count in rows
    ]
