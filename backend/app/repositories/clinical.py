from __future__ import annotations

from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.enums import AppointmentStatus, TreatmentStatus
from app.models import (
    Appointment, Doctor, Patient, Payment, Procedure, ToothRecord,
    TreatmentPlan, User,
)


class DoctorRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get(self, doctor_id: int) -> Doctor | None:
        res = await self.db.execute(
            select(Doctor).options(selectinload(Doctor.user)).where(Doctor.id == doctor_id)
        )
        return res.scalar_one_or_none()

    async def get_by_user(self, user_id: int) -> Doctor | None:
        res = await self.db.execute(
            select(Doctor).options(selectinload(Doctor.user)).where(Doctor.user_id == user_id)
        )
        return res.scalar_one_or_none()

    async def list(self) -> list[Doctor]:
        res = await self.db.execute(
            select(Doctor).options(selectinload(Doctor.user)).order_by(Doctor.id)
        )
        return list(res.scalars().all())

    async def create(self, user: User, **kwargs) -> Doctor:
        doctor = Doctor(user_id=user.id, **kwargs)
        self.db.add(doctor)
        await self.db.flush()
        await self.db.refresh(doctor, ["user"])
        return doctor

    async def count(self) -> int:
        res = await self.db.execute(select(func.count(Doctor.id)))
        return res.scalar_one()


class AppointmentRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get(self, appointment_id: int) -> Appointment | None:
        return await self.db.get(Appointment, appointment_id)

    async def list(
        self, doctor_id: int | None = None, patient_id: int | None = None,
        day: datetime | None = None,
    ) -> list[Appointment]:
        stmt = select(Appointment).order_by(Appointment.starts_at)
        if doctor_id is not None:
            stmt = stmt.where(Appointment.doctor_id == doctor_id)
        if patient_id is not None:
            stmt = stmt.where(Appointment.patient_id == patient_id)
        if day is not None:
            stmt = stmt.where(func.date(Appointment.starts_at) == day.date())
        res = await self.db.execute(stmt)
        return list(res.scalars().all())

    async def list_detailed(
        self, doctor_id: int | None = None, day: datetime | None = None,
    ) -> list[dict]:
        """Appointments enriched with patient and doctor display names."""
        stmt = (
            select(
                Appointment,
                (Patient.last_name + " " + Patient.first_name).label("patient_name"),
                User.full_name.label("doctor_name"),
            )
            .join(Patient, Appointment.patient_id == Patient.id)
            .join(Doctor, Appointment.doctor_id == Doctor.id)
            .join(User, Doctor.user_id == User.id)
            .order_by(Appointment.starts_at)
        )
        if doctor_id is not None:
            stmt = stmt.where(Appointment.doctor_id == doctor_id)
        if day is not None:
            stmt = stmt.where(func.date(Appointment.starts_at) == day.date())
        res = await self.db.execute(stmt)
        out: list[dict] = []
        for appt, patient_name, doctor_name in res.all():
            out.append(
                {
                    **{c: getattr(appt, c) for c in (
                        "id", "patient_id", "doctor_id", "starts_at",
                        "duration_min", "status", "reason", "notes",
                    )},
                    "patient_name": patient_name,
                    "doctor_name": doctor_name,
                }
            )
        return out

    async def create(self, **kwargs) -> Appointment:
        appt = Appointment(**kwargs)
        self.db.add(appt)
        await self.db.flush()
        return appt

    async def count_today(self, doctor_id: int | None = None) -> int:
        stmt = select(func.count(Appointment.id)).where(
            func.date(Appointment.starts_at) == func.current_date()
        )
        if doctor_id is not None:
            stmt = stmt.where(Appointment.doctor_id == doctor_id)
        res = await self.db.execute(stmt)
        return res.scalar_one()

    async def by_day(self, days: int = 14) -> list[tuple[str, int]]:
        stmt = (
            select(
                func.to_char(Appointment.starts_at, "YYYY-MM-DD").label("day"),
                func.count(Appointment.id),
            )
            .group_by("day")
            .order_by("day")
            .limit(days)
        )
        res = await self.db.execute(stmt)
        return [(row[0], row[1]) for row in res.all()]

    async def status_breakdown(self) -> list[tuple[str, int]]:
        stmt = (
            select(Appointment.status, func.count(Appointment.id))
            .group_by(Appointment.status)
        )
        res = await self.db.execute(stmt)
        return [(row[0].value, row[1]) for row in res.all()]

    async def load_by_doctor(self) -> list[tuple[int, str, str, int]]:
        stmt = (
            select(
                Doctor.id,
                User.full_name,
                Doctor.color,
                func.count(Appointment.id),
            )
            .join(User, Doctor.user_id == User.id)
            .outerjoin(Appointment, Appointment.doctor_id == Doctor.id)
            .group_by(Doctor.id, User.full_name, Doctor.color)
            .order_by(func.count(Appointment.id).desc())
        )
        res = await self.db.execute(stmt)
        return [(r[0], r[1], r[2], r[3]) for r in res.all()]


class TreatmentPlanRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get(self, plan_id: int) -> TreatmentPlan | None:
        res = await self.db.execute(
            select(TreatmentPlan)
            .options(selectinload(TreatmentPlan.procedures))
            .where(TreatmentPlan.id == plan_id)
        )
        return res.scalar_one_or_none()

    async def list_for_patient(self, patient_id: int) -> list[TreatmentPlan]:
        res = await self.db.execute(
            select(TreatmentPlan)
            .options(selectinload(TreatmentPlan.procedures))
            .where(TreatmentPlan.patient_id == patient_id)
            .order_by(TreatmentPlan.created_at.desc())
        )
        return list(res.scalars().all())

    async def list_for_doctor(self, doctor_id: int) -> list[TreatmentPlan]:
        res = await self.db.execute(
            select(TreatmentPlan)
            .options(selectinload(TreatmentPlan.procedures))
            .where(
                TreatmentPlan.doctor_id == doctor_id,
                TreatmentPlan.status == TreatmentStatus.IN_PROGRESS,
            )
            .order_by(TreatmentPlan.created_at.desc())
        )
        return list(res.scalars().all())

    async def create(
        self, patient_id: int, diagnosis: str, estimated_cost: float,
        procedures: list[dict], doctor_id: int | None = None,
    ) -> TreatmentPlan:
        plan = TreatmentPlan(
            patient_id=patient_id, diagnosis=diagnosis,
            estimated_cost=estimated_cost, doctor_id=doctor_id,
        )
        plan.procedures = [Procedure(**p) for p in procedures]
        self.db.add(plan)
        await self.db.flush()
        await self.db.refresh(plan, ["procedures"])
        return plan

    async def get_procedure(self, procedure_id: int) -> Procedure | None:
        return await self.db.get(Procedure, procedure_id)

    async def count_active(self) -> int:
        res = await self.db.execute(
            select(func.count(TreatmentPlan.id)).where(
                TreatmentPlan.status == TreatmentStatus.IN_PROGRESS
            )
        )
        return res.scalar_one()


class PaymentAnalytics:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def revenue_today(self) -> float:
        res = await self.db.execute(
            select(func.coalesce(func.sum(Payment.amount), 0)).where(
                func.date(Payment.created_at) == func.current_date()
            )
        )
        return float(res.scalar_one())

    async def revenue_month(self) -> float:
        res = await self.db.execute(
            select(func.coalesce(func.sum(Payment.amount), 0)).where(
                Payment.created_at >= func.date_trunc("month", func.now())
            )
        )
        return float(res.scalar_one())

    async def outstanding(self) -> float:
        billed = await self.db.execute(
            select(func.coalesce(func.sum(TreatmentPlan.estimated_cost), 0))
        )
        paid = await self.db.execute(
            select(func.coalesce(func.sum(Payment.amount), 0))
        )
        return float(billed.scalar_one()) - float(paid.scalar_one())

    async def revenue_by_day(self, days: int = 14) -> list[tuple[str, float]]:
        stmt = (
            select(
                func.to_char(Payment.created_at, "YYYY-MM-DD").label("day"),
                func.coalesce(func.sum(Payment.amount), 0),
            )
            .group_by("day")
            .order_by("day")
            .limit(days)
        )
        res = await self.db.execute(stmt)
        return [(row[0], float(row[1])) for row in res.all()]


class ToothRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_for_patient(self, patient_id: int) -> list[ToothRecord]:
        res = await self.db.execute(
            select(ToothRecord)
            .where(ToothRecord.patient_id == patient_id)
            .order_by(ToothRecord.tooth_number)
        )
        return list(res.scalars().all())

    async def get_one(self, patient_id: int, tooth_number: int) -> ToothRecord | None:
        res = await self.db.execute(
            select(ToothRecord).where(
                ToothRecord.patient_id == patient_id,
                ToothRecord.tooth_number == tooth_number,
            )
        )
        return res.scalar_one_or_none()

    async def upsert(
        self, patient_id: int, tooth_number: int, condition, note: str | None = None
    ) -> ToothRecord:
        record = await self.get_one(patient_id, tooth_number)
        if record is None:
            record = ToothRecord(
                patient_id=patient_id, tooth_number=tooth_number,
                condition=condition, note=note or "",
            )
            self.db.add(record)
        else:
            record.condition = condition
            if note is not None:
                record.note = note
        await self.db.flush()
        return record
