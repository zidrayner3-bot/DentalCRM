"""initial schema

Revision ID: 0001_initial
Revises:
Create Date: 2026-06-15

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


role_enum = sa.Enum("ADMIN", "RECEPTIONIST", "DOCTOR", name="role")
appt_status_enum = sa.Enum(
    "SCHEDULED", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW",
    name="appointmentstatus",
)
treat_status_enum = sa.Enum(
    "PLANNED", "IN_PROGRESS", "DONE", "CANCELLED", name="treatmentstatus"
)
proc_status_enum = sa.Enum("PENDING", "DONE", name="procedurestatus")
tooth_cond_enum = sa.Enum(
    "HEALTHY", "CARIES", "FILLING", "CROWN", "ROOT_CANAL", "REMOVED", "IMPLANT",
    name="toothcondition",
)
gender_enum = sa.Enum("MALE", "FEMALE", "OTHER", name="gender")
payment_method_enum = sa.Enum(
    "CASH", "CARD", "TRANSFER", "INSURANCE", name="paymentmethod"
)


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("role", role_enum, nullable=False),
        sa.Column("full_name", sa.String(255), nullable=False, server_default=""),
        sa.Column("phone", sa.String(32), nullable=False, server_default=""),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "doctors",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "user_id", sa.Integer(),
            sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True,
        ),
        sa.Column("specialization", sa.String(120), nullable=False),
        sa.Column("working_hours", sa.String(120), nullable=False, server_default="09:00-18:00"),
        sa.Column("color", sa.String(9), nullable=False, server_default="#0EA897"),
        sa.Column("bio", sa.Text(), nullable=False, server_default=""),
    )

    op.create_table(
        "patients",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("first_name", sa.String(120), nullable=False),
        sa.Column("last_name", sa.String(120), nullable=False),
        sa.Column("phone", sa.String(32), nullable=False),
        sa.Column("email", sa.String(255), nullable=False, server_default=""),
        sa.Column("gender", gender_enum, nullable=True),
        sa.Column("birth_date", sa.Date(), nullable=True),
        sa.Column("address", sa.String(255), nullable=False, server_default=""),
        sa.Column("allergies", sa.String(255), nullable=False, server_default=""),
        sa.Column("notes", sa.Text(), nullable=False, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_patients_phone", "patients", ["phone"])

    op.create_table(
        "services",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("category", sa.String(120), nullable=False, server_default="Прочее"),
        sa.Column("price", sa.Numeric(10, 2), nullable=False, server_default="0"),
        sa.Column("duration_min", sa.Integer(), nullable=False, server_default="30"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
    )

    op.create_table(
        "appointments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "patient_id", sa.Integer(),
            sa.ForeignKey("patients.id", ondelete="CASCADE"), nullable=False,
        ),
        sa.Column(
            "doctor_id", sa.Integer(),
            sa.ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False,
        ),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("duration_min", sa.Integer(), nullable=False, server_default="30"),
        sa.Column("status", appt_status_enum, nullable=False),
        sa.Column("reason", sa.String(255), nullable=False, server_default=""),
        sa.Column("notes", sa.String(500), nullable=False, server_default=""),
    )
    op.create_index("ix_appointments_starts_at", "appointments", ["starts_at"])

    op.create_table(
        "treatment_plans",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "patient_id", sa.Integer(),
            sa.ForeignKey("patients.id", ondelete="CASCADE"), nullable=False,
        ),
        sa.Column(
            "doctor_id", sa.Integer(),
            sa.ForeignKey("doctors.id", ondelete="SET NULL"), nullable=True,
        ),
        sa.Column("diagnosis", sa.String(255), nullable=False),
        sa.Column("status", treat_status_enum, nullable=False),
        sa.Column("estimated_cost", sa.Numeric(10, 2), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "procedures",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "treatment_plan_id", sa.Integer(),
            sa.ForeignKey("treatment_plans.id", ondelete="CASCADE"), nullable=False,
        ),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("tooth_number", sa.Integer(), nullable=True),
        sa.Column("cost", sa.Numeric(10, 2), nullable=False, server_default="0"),
        sa.Column("status", proc_status_enum, nullable=False),
    )

    op.create_table(
        "payments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "patient_id", sa.Integer(),
            sa.ForeignKey("patients.id", ondelete="CASCADE"), nullable=False,
        ),
        sa.Column(
            "treatment_plan_id", sa.Integer(),
            sa.ForeignKey("treatment_plans.id", ondelete="SET NULL"), nullable=True,
        ),
        sa.Column("amount", sa.Numeric(10, 2), nullable=False),
        sa.Column("method", payment_method_enum, nullable=False),
        sa.Column("comment", sa.String(255), nullable=False, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_payments_patient_id", "payments", ["patient_id"])

    op.create_table(
        "tooth_records",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "patient_id", sa.Integer(),
            sa.ForeignKey("patients.id", ondelete="CASCADE"), nullable=False,
        ),
        sa.Column("tooth_number", sa.Integer(), nullable=False),
        sa.Column("condition", tooth_cond_enum, nullable=False),
        sa.Column("note", sa.String(255), nullable=False, server_default=""),
        sa.UniqueConstraint("patient_id", "tooth_number", name="uq_patient_tooth"),
    )


def downgrade() -> None:
    op.drop_table("tooth_records")
    op.drop_index("ix_payments_patient_id", table_name="payments")
    op.drop_table("payments")
    op.drop_table("procedures")
    op.drop_table("treatment_plans")
    op.drop_index("ix_appointments_starts_at", table_name="appointments")
    op.drop_table("appointments")
    op.drop_table("services")
    op.drop_index("ix_patients_phone", table_name="patients")
    op.drop_table("patients")
    op.drop_table("doctors")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
    for enum in (
        "paymentmethod", "gender", "toothcondition", "procedurestatus",
        "treatmentstatus", "appointmentstatus", "role",
    ):
        sa.Enum(name=enum).drop(op.get_bind(), checkfirst=True)
