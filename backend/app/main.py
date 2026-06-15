from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routers import (
    appointments, auth, dashboard, doctors, me, patients, services,
)
from app.core.config import settings

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="CRM для стоматологии: пациенты, лечение, расписание, зубная карта.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (
    auth.router, me.router, dashboard.router, patients.router,
    doctors.router, appointments.router, services.router,
):
    app.include_router(r, prefix=settings.API_V1_PREFIX)


@app.get("/health", tags=["meta"])
async def health():
    return {"status": "ok", "service": settings.PROJECT_NAME}
