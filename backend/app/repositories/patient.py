from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Patient, Payment, TreatmentPlan
from app.schemas import PatientFinance


class PatientRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get(self, patient_id: int) -> Patient | None:
        return await self.db.get(Patient, patient_id)

    async def list(self, search: str | None = None) -> list[Patient]:
        stmt = select(Patient).order_by(Patient.last_name)
        if search:
            like = f"%{search}%"
            stmt = stmt.where(
                or_(
                    Patient.first_name.ilike(like),
                    Patient.last_name.ilike(like),
                    Patient.phone.ilike(like),
                    Patient.email.ilike(like),
                )
            )
        res = await self.db.execute(stmt)
        return list(res.scalars().all())

    async def create(self, **kwargs) -> Patient:
        patient = Patient(**kwargs)
        self.db.add(patient)
        await self.db.flush()
        return patient

    async def count(self) -> int:
        res = await self.db.execute(select(func.count(Patient.id)))
        return res.scalar_one()

    async def finance(self, patient_id: int) -> PatientFinance:
        billed = await self.db.execute(
            select(func.coalesce(func.sum(TreatmentPlan.estimated_cost), 0)).where(
                TreatmentPlan.patient_id == patient_id
            )
        )
        paid = await self.db.execute(
            select(func.coalesce(func.sum(Payment.amount), 0)).where(
                Payment.patient_id == patient_id
            )
        )
        total_billed = float(billed.scalar_one())
        total_paid = float(paid.scalar_one())
        return PatientFinance(
            total_billed=total_billed,
            total_paid=total_paid,
            balance=total_billed - total_paid,
        )
