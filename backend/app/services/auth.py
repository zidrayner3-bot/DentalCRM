from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    create_access_token, create_refresh_token, decode_token, verify_password
)
from app.repositories.user import UserRepository
from app.schemas import TokenPair


class AuthService:
    def __init__(self, db: AsyncSession):
        self.repo = UserRepository(db)

    async def login(self, email: str, password: str) -> TokenPair:
        user = await self.repo.get_by_email(email)
        if user is None or not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
            )
        return self._issue(user.id, user.role.value)

    async def refresh(self, refresh_token: str) -> TokenPair:
        try:
            payload = decode_token(refresh_token)
            if payload.get("type") != "refresh":
                raise ValueError
            user_id = int(payload["sub"])
            role = payload["role"]
        except (ValueError, KeyError):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token",
            )
        user = await self.repo.get(user_id)
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return self._issue(user.id, role)

    @staticmethod
    def _issue(user_id: int, role: str) -> TokenPair:
        return TokenPair(
            access_token=create_access_token(str(user_id), role),
            refresh_token=create_refresh_token(str(user_id), role),
        )
