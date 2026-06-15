# DentalCRM — CRM для стоматологии

CRM для стоматологической клиники: ведение пациентов, контроль лечения,
управление расписанием врачей. Единый REST API для интеграции с сайтом клиники.

**Стек:** FastAPI · async SQLAlchemy 2.0 · PostgreSQL · Alembic · Docker · JWT

## История для жюри

> Мы сделали CRM для стоматологии, которая помогает вести пациентов,
> контролировать лечение и управлять расписанием врачей через единый
> интерфейс и API для интеграции с сайтом клиники.

## Роли

| Роль          | Возможности |
|---------------|-------------|
| **admin**         | вся статистика, управление врачами/администраторами, пациенты, доходы |
| **receptionist**  | записи на приём, перенос записей, карточки пациентов |
| **doctor**        | своё расписание, карточка пациента, заполнение лечения, зубная карта |

## Быстрый старт

```bash
docker compose up --build
```

Контейнер автоматически: дождётся БД → применит миграции → засеет демо-данные →
запустит API на http://localhost:8000

- Swagger UI: http://localhost:8000/docs
- Health:     http://localhost:8000/health

### Демо-логины

| Email                 | Пароль       | Роль |
|-----------------------|--------------|------|
| admin@clinic.ru       | admin123     | admin |
| reception@clinic.ru   | reception123 | receptionist |
| petrov@clinic.ru      | doctor123    | doctor (Терапевт) |
| sidorov@clinic.ru     | doctor123    | doctor (Хирург) |
| kuznetsov@clinic.ru   | doctor123    | doctor (Ортодонт) |

## Авторизация

Логин использует OAuth2 password flow. В Swagger нажмите **Authorize** и введите
email в поле `username` + пароль. Либо вручную:

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -d "username=admin@clinic.ru&password=admin123"
```

Ответ содержит `access_token` и `refresh_token`. Передавайте
`Authorization: Bearer <access_token>` в защищённые запросы.

## API

```
POST   /api/auth/login
POST   /api/auth/refresh

GET    /api/dashboard/stats                 (admin)
GET    /api/dashboard/appointments-by-day   (admin)

GET    /api/patients                        ?search=
POST   /api/patients
GET    /api/patients/{id}
PATCH  /api/patients/{id}
GET    /api/patients/{id}/treatment-plans
GET    /api/patients/{id}/teeth             — зубная карта
PATCH  /api/patients/{id}/teeth/{tooth}     — сменить состояние зуба (doctor)

GET    /api/doctors
POST   /api/doctors                         (admin)
GET    /api/doctors/{id}
GET    /api/doctors/{id}/schedule

GET    /api/appointments                    ?doctor_id=&day=
POST   /api/appointments
PATCH  /api/appointments/{id}

POST   /api/treatment-plans                 (doctor/admin)
GET    /api/treatment-plans/{id}
```

## Зубная карта

Используется международная нумерация FDI (32 постоянных зуба, 4 квадранта:
11–18, 21–28, 31–38, 41–48). Состояния: `healthy`, `caries`, `filling`,
`removed`, `implant`. Врач меняет состояние через `PATCH .../teeth/{tooth}`.

## Локальный запуск без Docker

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# поднимите Postgres и пропишите DATABASE_URL (см. .env.example)
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
```

## Структура

```
app/
├── api/
│   ├── deps.py              — get_current_user, require_roles
│   └── routers/             — auth, patients, doctors, appointments, dashboard
├── core/                    — config, security (bcrypt+JWT), enums
├── db/                      — async session, Base
├── models/                  — SQLAlchemy ORM
├── repositories/            — слой доступа к данным
├── schemas/                 — Pydantic DTO
├── services/                — бизнес-логика (auth)
├── seed.py                  — демо-данные
└── main.py
alembic/                     — миграции
```
