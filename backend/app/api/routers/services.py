from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.core.enums import Role
from app.db.session import get_db
from app.repositories.catalog import ServiceRepository
from app.schemas import ServiceCreate, ServiceOut, ServiceUpdate

router = APIRouter(prefix="/services", tags=["services"])

ALL = require_roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
ADMIN = require_roles(Role.ADMIN)


@router.get("", response_model=list[ServiceOut])
async def list_services(
    active: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    _=Depends(ALL),
):
    return await ServiceRepository(db).list(only_active=active)


@router.post("", response_model=ServiceOut, status_code=201)
async def create_service(
    body: ServiceCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(ADMIN),
):
    return await ServiceRepository(db).create(**body.model_dump())


@router.patch("/{service_id}", response_model=ServiceOut)
async def update_service(
    service_id: int,
    body: ServiceUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(ADMIN),
):
    repo = ServiceRepository(db)
    service = await repo.get(service_id)
    if service is None:
        raise HTTPException(404, "Service not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(service, key, value)
    await db.flush()
    return service
