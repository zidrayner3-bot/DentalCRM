from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.core.enums import (
    AppointmentStatus, Gender, PaymentMethod, ProcedureStatus, Role,
    ToothCondition, TreatmentStatus,
)


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Auth ----------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


# ---------- Users / Doctors ----------
class UserOut(ORMModel):
    id: int
    email: EmailStr
    role: Role
    full_name: str
    phone: str = ""


class MeOut(UserOut):
    doctor_id: int | None = None


class DoctorCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    specialization: str
    working_hours: str = "09:00-18:00"
    color: str = "#0EA897"
    bio: str = ""


class DoctorUpdate(BaseModel):
    specialization: str | None = None
    working_hours: str | None = None
    color: str | None = None
    bio: str | None = None
    full_name: str | None = None


class DoctorOut(ORMModel):
    id: int
    specialization: str
    working_hours: str
    color: str
    bio: str
    user: UserOut


# ---------- Patients ----------
class PatientCreate(BaseModel):
    first_name: str
    last_name: str
    phone: str
    email: str = ""
    gender: Gender | None = None
    birth_date: date | None = None
    address: str = ""
    allergies: str = ""
    notes: str = ""


class PatientUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    phone: str | None = None
    email: str | None = None
    gender: Gender | None = None
    birth_date: date | None = None
    address: str | None = None
    allergies: str | None = None
    notes: str | None = None


class PatientOut(ORMModel):
    id: int
    first_name: str
    last_name: str
    phone: str
    email: str
    gender: Gender | None
    birth_date: date | None
    address: str
    allergies: str
    notes: str
    created_at: datetime


class PatientFinance(BaseModel):
    total_billed: float
    total_paid: float
    balance: float


# ---------- Services ----------
class ServiceCreate(BaseModel):
    name: str
    category: str = "Прочее"
    price: float = 0
    duration_min: int = 30
    is_active: bool = True


class ServiceUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    price: float | None = None
    duration_min: int | None = None
    is_active: bool | None = None


class ServiceOut(ORMModel):
    id: int
    name: str
    category: str
    price: float
    duration_min: int
    is_active: bool


# ---------- Appointments ----------
class AppointmentCreate(BaseModel):
    patient_id: int
    doctor_id: int
    starts_at: datetime
    duration_min: int = 30
    reason: str = ""
    notes: str = ""


class AppointmentUpdate(BaseModel):
    starts_at: datetime | None = None
    duration_min: int | None = None
    status: AppointmentStatus | None = None
    reason: str | None = None
    notes: str | None = None


class AppointmentOut(ORMModel):
    id: int
    patient_id: int
    doctor_id: int
    starts_at: datetime
    duration_min: int
    status: AppointmentStatus
    reason: str
    notes: str


class AppointmentDetail(AppointmentOut):
    patient_name: str
    doctor_name: str


# ---------- Treatment plans ----------
class ProcedureCreate(BaseModel):
    name: str
    tooth_number: int | None = None
    cost: float = 0
    status: ProcedureStatus = ProcedureStatus.PENDING


class ProcedureUpdate(BaseModel):
    status: ProcedureStatus | None = None
    cost: float | None = None
    name: str | None = None


class ProcedureOut(ORMModel):
    id: int
    name: str
    tooth_number: int | None
    cost: float
    status: ProcedureStatus


class TreatmentPlanCreate(BaseModel):
    patient_id: int
    doctor_id: int | None = None
    diagnosis: str
    estimated_cost: float = 0
    procedures: list[ProcedureCreate] = Field(default_factory=list)


class TreatmentPlanUpdate(BaseModel):
    status: TreatmentStatus | None = None
    diagnosis: str | None = None
    estimated_cost: float | None = None


class TreatmentPlanOut(ORMModel):
    id: int
    patient_id: int
    doctor_id: int | None
    diagnosis: str
    status: TreatmentStatus
    estimated_cost: float
    created_at: datetime
    procedures: list[ProcedureOut]


# ---------- Payments ----------
class PaymentCreate(BaseModel):
    amount: float
    method: PaymentMethod = PaymentMethod.CASH
    treatment_plan_id: int | None = None
    comment: str = ""


class PaymentOut(ORMModel):
    id: int
    patient_id: int
    treatment_plan_id: int | None
    amount: float
    method: PaymentMethod
    comment: str
    created_at: datetime


# ---------- Teeth ----------
class ToothOut(ORMModel):
    tooth_number: int
    condition: ToothCondition
    note: str


class ToothUpdate(BaseModel):
    condition: ToothCondition
    note: str | None = None


# ---------- Dashboard ----------
class DashboardStats(BaseModel):
    total_patients: int
    appointments_today: int
    new_patients_month: int
    active_treatment_plans: int
    revenue_today: float
    revenue_month: float
    outstanding_balance: float
    doctors_count: int


class AppointmentsByDay(BaseModel):
    day: str
    count: int


class StatusSlice(BaseModel):
    status: str
    count: int


class DoctorLoad(BaseModel):
    doctor_id: int
    name: str
    color: str
    appointments: int
    revenue: float


class RevenueByDay(BaseModel):
    day: str
    amount: float
