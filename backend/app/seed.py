"""Seed demo data for the jury walkthrough.

Run: python -m app.seed   (after migrations are applied)
Idempotent: clears the relevant tables first.
"""
import asyncio
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete

from app.core.enums import (
    AppointmentStatus, Gender, PaymentMethod, ProcedureStatus, Role,
    ToothCondition, TreatmentStatus,
)
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models import (
    Appointment, Doctor, Patient, Payment, Procedure, Service, ToothRecord,
    TreatmentPlan, User,
)

# FDI permanent teeth numbering (4 quadrants)
TOOTH_NUMBERS = (
    list(range(11, 19)) + list(range(21, 29))
    + list(range(31, 39)) + list(range(41, 49))
)

FIRST_M = ["Иван", "Пётр", "Сергей", "Алексей", "Дмитрий", "Андрей", "Максим"]
FIRST_F = ["Анна", "Мария", "Елена", "Ольга", "Наталья", "Ирина", "Екатерина"]
LAST = ["Иванов", "Петров", "Сидоров", "Кузнецов", "Смирнов", "Попов", "Волков", "Орлов"]
STREETS = ["ул. Ленина", "пр. Мира", "ул. Гагарина", "ул. Садовая", "пр. Победы"]
ALLERGIES = ["", "", "", "Пенициллин", "Лидокаин", "Латекс"]

SERVICES = [
    ("Консультация и осмотр", "Диагностика", 1000, 20),
    ("Прицельный снимок (рентген)", "Диагностика", 500, 10),
    ("Профессиональная гигиена", "Гигиена", 4500, 60),
    ("Лечение кариеса (пломба)", "Терапия", 5500, 60),
    ("Лечение пульпита", "Терапия", 9500, 90),
    ("Удаление зуба простое", "Хирургия", 3500, 40),
    ("Удаление зуба сложное", "Хирургия", 7000, 60),
    ("Имплантация (1 имплант)", "Хирургия", 45000, 120),
    ("Металлокерамическая коронка", "Ортопедия", 18000, 90),
    ("Брекет-система (установка)", "Ортодонтия", 65000, 120),
    ("Отбеливание зубов", "Эстетика", 16000, 90),
]


async def reset(db):
    for model in (
        ToothRecord, Payment, Procedure, TreatmentPlan, Appointment,
        Service, Doctor, Patient, User,
    ):
        await db.execute(delete(model))


async def main():
    async with AsyncSessionLocal() as db:
        await reset(db)

        # ----- Staff users -----
        admin = User(
            email="admin@clinic.ru", password_hash=hash_password("admin123"),
            role=Role.ADMIN, full_name="Владелец Клиники", phone="+79990000001",
        )
        reception = User(
            email="reception@clinic.ru", password_hash=hash_password("reception123"),
            role=Role.RECEPTIONIST, full_name="Администратор Ресепшн", phone="+79990000002",
        )
        db.add_all([admin, reception])
        await db.flush()

        # ----- Doctors -----
        doctor_specs = [
            ("petrov@clinic.ru", "Доктор Петров", "Терапевт", "#0EA897"),
            ("sidorov@clinic.ru", "Доктор Сидоров", "Хирург-имплантолог", "#5B8DEF"),
            ("kuznetsov@clinic.ru", "Доктор Кузнецов", "Ортодонт", "#8B5CF6"),
        ]
        doctors = []
        for email, name, spec, color in doctor_specs:
            u = User(
                email=email, password_hash=hash_password("doctor123"),
                role=Role.DOCTOR, full_name=name, phone="+79990000003",
            )
            db.add(u)
            await db.flush()
            d = Doctor(
                user_id=u.id, specialization=spec, working_hours="09:00-18:00",
                color=color, bio=f"{spec}, стаж более 10 лет.",
            )
            db.add(d)
            doctors.append(d)
        await db.flush()

        # ----- Services price-list -----
        for name, cat, price, dur in SERVICES:
            db.add(Service(name=name, category=cat, price=price, duration_min=dur))

        # ----- Patients -----
        patients = []
        for i in range(40):
            gender = random.choice([Gender.MALE, Gender.FEMALE])
            first = random.choice(FIRST_M if gender == Gender.MALE else FIRST_F)
            p = Patient(
                first_name=first,
                last_name=random.choice(LAST),
                phone=f"+7999{random.randint(1000000, 9999999)}",
                email=f"patient{i+1}@mail.ru",
                gender=gender,
                birth_date=datetime(
                    random.randint(1970, 2010), random.randint(1, 12), random.randint(1, 28)
                ).date(),
                address=f"{random.choice(STREETS)}, д. {random.randint(1, 120)}",
                allergies=random.choice(ALLERGIES),
                created_at=datetime.now(timezone.utc)
                - timedelta(days=random.randint(0, 25)),
            )
            db.add(p)
            patients.append(p)
        await db.flush()

        # ----- Appointments across last 7 days + next 3 -----
        statuses = [
            AppointmentStatus.COMPLETED, AppointmentStatus.COMPLETED,
            AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW,
        ]
        reasons = [s[0] for s in SERVICES]
        base = datetime.now(timezone.utc).replace(hour=9, minute=0, second=0, microsecond=0)
        for day_offset in range(-6, 4):
            for slot in range(random.randint(2, 6)):
                if day_offset < 0:
                    status = random.choice(statuses)
                elif day_offset == 0:
                    status = random.choice(
                        [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED,
                         AppointmentStatus.COMPLETED]
                    )
                else:
                    status = random.choice(
                        [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED]
                    )
                db.add(Appointment(
                    patient_id=random.choice(patients).id,
                    doctor_id=random.choice(doctors).id,
                    starts_at=base + timedelta(days=day_offset, hours=slot),
                    duration_min=random.choice([30, 60, 90]),
                    status=status,
                    reason=random.choice(reasons),
                    notes="",
                ))

        # ----- Treatment plans + procedures + payments -----
        diagnoses = ["Кариес", "Пульпит", "Гингивит", "Периодонтит", "Отсутствие зуба"]
        plans = []
        for p in random.sample(patients, 24):
            doc = random.choice(doctors)
            cost = random.choice([8000, 12000, 15000, 22000, 45000])
            plan = TreatmentPlan(
                patient_id=p.id,
                doctor_id=doc.id,
                diagnosis=random.choice(diagnoses),
                status=random.choice(
                    [TreatmentStatus.IN_PROGRESS, TreatmentStatus.IN_PROGRESS,
                     TreatmentStatus.PLANNED, TreatmentStatus.DONE]
                ),
                estimated_cost=cost,
                created_at=datetime.now(timezone.utc) - timedelta(days=random.randint(0, 20)),
            )
            plan.procedures = [
                Procedure(name="Лечение кариеса (пломба)", tooth_number=random.choice(TOOTH_NUMBERS),
                          cost=5500, status=ProcedureStatus.DONE),
                Procedure(name="Профессиональная гигиена", cost=4500,
                          status=random.choice([ProcedureStatus.PENDING, ProcedureStatus.DONE])),
            ]
            db.add(plan)
            plans.append(plan)
        await db.flush()

        # ----- Payments (partial for some plans) -----
        for plan in random.sample(plans, 16):
            paid = float(plan.estimated_cost) * random.choice([0.3, 0.5, 1.0])
            db.add(Payment(
                patient_id=plan.patient_id,
                treatment_plan_id=plan.id,
                amount=round(paid, -2),
                method=random.choice(list(PaymentMethod)),
                comment="Оплата по плану лечения",
                created_at=datetime.now(timezone.utc) - timedelta(days=random.randint(0, 13)),
            ))

        # ----- Dental charts -----
        cond_choices = [
            ToothCondition.CARIES, ToothCondition.FILLING, ToothCondition.CROWN,
            ToothCondition.ROOT_CANAL, ToothCondition.REMOVED, ToothCondition.IMPLANT,
        ]
        for p in patients:
            for tn in TOOTH_NUMBERS:
                cond = ToothCondition.HEALTHY
                if random.random() > 0.82:
                    cond = random.choice(cond_choices)
                db.add(ToothRecord(patient_id=p.id, tooth_number=tn, condition=cond))

        await db.commit()
        print(f"Seeded: {len(patients)} patients, {len(doctors)} doctors, "
              f"{len(SERVICES)} services, {len(plans)} treatment plans")
        print("Logins:")
        print("  admin@clinic.ru / admin123")
        print("  reception@clinic.ru / reception123")
        print("  petrov@clinic.ru / doctor123  (and sidorov, kuznetsov)")


if __name__ == "__main__":
    asyncio.run(main())
