from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Payment, Service


class ServiceRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get(self, service_id: int) -> Service | None:
        return await self.db.get(Service, service_id)

    async def list(self, only_active: bool = False) -> list[Service]:
        stmt = select(Service).order_by(Service.category, Service.name)
        if only_active:
            stmt = stmt.where(Service.is_active.is_(True))
        res = await self.db.execute(stmt)
        return list(res.scalars().all())

    async def create(self, **kwargs) -> Service:
        service = Service(**kwargs)
        self.db.add(service)
        await self.db.flush()
        return service


class PaymentRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_for_patient(self, patient_id: int) -> list[Payment]:
        res = await self.db.execute(
            select(Payment)
            .where(Payment.patient_id == patient_id)
            .order_by(Payment.created_at.desc())
        )
        return list(res.scalars().all())

    async def create(self, **kwargs) -> Payment:
        payment = Payment(**kwargs)
        self.db.add(payment)
        await self.db.flush()
        return payment
