export type Role = "admin" | "receptionist" | "doctor";

export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";
export type TreatmentStatus = "planned" | "in_progress" | "done" | "cancelled";
export type ProcedureStatus = "pending" | "done";
export type ToothCondition =
  | "healthy"
  | "caries"
  | "filling"
  | "crown"
  | "root_canal"
  | "removed"
  | "implant";
export type Gender = "male" | "female" | "other";
export type PaymentMethod = "cash" | "card" | "transfer" | "insurance";

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface User {
  id: number;
  email: string;
  role: Role;
  full_name: string;
  phone?: string;
}

export interface Me extends User {
  doctor_id: number | null;
}

export interface Doctor {
  id: number;
  specialization: string;
  working_hours: string;
  color: string;
  bio: string;
  user: User;
}

export interface Patient {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  gender: Gender | null;
  birth_date: string | null;
  address: string;
  allergies: string;
  notes: string;
  created_at: string;
}

export interface PatientFinance {
  total_billed: number;
  total_paid: number;
  balance: number;
}

export interface Service {
  id: number;
  name: string;
  category: string;
  price: number;
  duration_min: number;
  is_active: boolean;
}

export interface Appointment {
  id: number;
  patient_id: number;
  doctor_id: number;
  starts_at: string;
  duration_min: number;
  status: AppointmentStatus;
  reason: string;
  notes: string;
  patient_name?: string;
  doctor_name?: string;
}

export interface Procedure {
  id: number;
  name: string;
  tooth_number: number | null;
  cost: number;
  status: ProcedureStatus;
}

export interface TreatmentPlan {
  id: number;
  patient_id: number;
  doctor_id: number | null;
  diagnosis: string;
  status: TreatmentStatus;
  estimated_cost: number;
  created_at: string;
  procedures: Procedure[];
}

export interface Payment {
  id: number;
  patient_id: number;
  treatment_plan_id: number | null;
  amount: number;
  method: PaymentMethod;
  comment: string;
  created_at: string;
}

export interface Tooth {
  tooth_number: number;
  condition: ToothCondition;
  note: string;
}

export interface DashboardStats {
  total_patients: number;
  appointments_today: number;
  new_patients_month: number;
  active_treatment_plans: number;
  revenue_today: number;
  revenue_month: number;
  outstanding_balance: number;
  doctors_count: number;
}

export interface AppointmentsByDay {
  day: string;
  count: number;
}

export interface RevenueByDay {
  day: string;
  amount: number;
}

export interface StatusSlice {
  status: string;
  count: number;
}

export interface DoctorLoad {
  doctor_id: number;
  name: string;
  color: string;
  appointments: number;
  revenue: number;
}
