from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.enums import Role
from app.db.session import get_db
from app.models import User
from app.repositories.clinical import DoctorRepository
from app.schemas import MeOut, RefreshRequest, TokenPair
from app.services.auth import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenPair)
async def login(
    form: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db),
):
    # OAuth2 form uses `username` field — we treat it as email.
    return await AuthService(db).login(form.username, form.password)


@router.post("/refresh", response_model=TokenPair)
async def refresh(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    return await AuthService(db).refresh(body.refresh_token)


@router.get("/me", response_model=MeOut)
async def me(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    doctor_id = None
    if user.role == Role.DOCTOR:
        doctor = await DoctorRepository(db).get_by_user(user.id)
        doctor_id = doctor.id if doctor else None
    return MeOut(
        id=user.id, email=user.email, role=user.role,
        full_name=user.full_name, phone=user.phone, doctor_id=doctor_id,
    )
