import { request, tokenStore } from "./client";
import type {
  Appointment,
  AppointmentsByDay,
  AppointmentStatus,
  DashboardStats,
  Doctor,
  DoctorLoad,
  Me,
  Patient,
  PatientFinance,
  Payment,
  PaymentMethod,
  Procedure,
  ProcedureStatus,
  RevenueByDay,
  Service,
  StatusSlice,
  TokenPair,
  Tooth,
  ToothCondition,
  TreatmentPlan,
  TreatmentStatus,
} from "../types";

export const api = {
  // ---------- Auth ----------
  async login(email: string, password: string): Promise<TokenPair> {
    const pair = await request<TokenPair>("/api/auth/login", {
      method: "POST",
      form: { username: email, password },
      retry: false,
    });
    tokenStore.set(pair);
    return pair;
  },
  me: () => request<Me>("/api/auth/me"),

  // ---------- Dashboard ----------
  dashboardStats: () => request<DashboardStats>("/api/dashboard/stats"),
  appointmentsByDay: () =>
    request<AppointmentsByDay[]>("/api/dashboard/appointments-by-day"),
  revenueByDay: () => request<RevenueByDay[]>("/api/dashboard/revenue-by-day"),
  appointmentStatus: () =>
    request<StatusSlice[]>("/api/dashboard/appointment-status"),
  doctorLoad: () => request<DoctorLoad[]>("/api/dashboard/doctor-load"),

  // ---------- Me (role-aware) ----------
  myAgenda: (day?: string) =>
    request<Appointment[]>(`/api/me/agenda${day ? `?day=${day}` : ""}`),
  myPlans: () => request<TreatmentPlan[]>("/api/me/treatment-plans"),

  // ---------- Patients ----------
  patients: (search?: string) =>
    request<Patient[]>(
      `/api/patients${search ? `?search=${encodeURIComponent(search)}` : ""}`,
    ),
  patient: (id: number) => request<Patient>(`/api/patients/${id}`),
  createPatient: (body: Partial<Patient>) =>
    request<Patient>("/api/patients", { method: "POST", body }),
  updatePatient: (id: number, body: Partial<Patient>) =>
    request<Patient>(`/api/patients/${id}`, { method: "PATCH", body }),
  patientPlans: (id: number) =>
    request<TreatmentPlan[]>(`/api/patients/${id}/treatment-plans`),
  patientFinance: (id: number) =>
    request<PatientFinance>(`/api/patients/${id}/finance`),
  patientPayments: (id: number) =>
    request<Payment[]>(`/api/patients/${id}/payments`),
  addPayment: (
    id: number,
    body: {
      amount: number;
      method: PaymentMethod;
      treatment_plan_id?: number | null;
      comment?: string;
    },
  ) => request<Payment>(`/api/patients/${id}/payments`, { method: "POST", body }),

  // ---------- Dental chart ----------
  teeth: (patientId: number) =>
    request<Tooth[]>(`/api/patients/${patientId}/teeth`),
  setTooth: (
    patientId: number,
    tooth: number,
    condition: ToothCondition,
    note?: string,
  ) =>
    request<Tooth>(`/api/patients/${patientId}/teeth/${tooth}`, {
      method: "PATCH",
      body: { condition, note },
    }),

  // ---------- Doctors ----------
  doctors: () => request<Doctor[]>("/api/doctors"),
  doctor: (id: number) => request<Doctor>(`/api/doctors/${id}`),
  createDoctor: (body: {
    email: string;
    password: string;
    full_name: string;
    specialization: string;
    working_hours?: string;
    color?: string;
    bio?: string;
  }) => request<Doctor>("/api/doctors", { method: "POST", body }),
  updateDoctor: (id: number, body: Partial<Doctor> & { full_name?: string }) =>
    request<Doctor>(`/api/doctors/${id}`, { method: "PATCH", body }),
  doctorSchedule: (id: number) =>
    request<Appointment[]>(`/api/doctors/${id}/schedule`),

  // ---------- Services ----------
  services: (activeOnly = false) =>
    request<Service[]>(`/api/services${activeOnly ? "?active=true" : ""}`),
  createService: (body: Partial<Service>) =>
    request<Service>("/api/services", { method: "POST", body }),
  updateService: (id: number, body: Partial<Service>) =>
    request<Service>(`/api/services/${id}`, { method: "PATCH", body }),

  // ---------- Appointments ----------
  appointments: (params?: { doctor_id?: number; day?: string }) => {
    const q = new URLSearchParams();
    if (params?.doctor_id) q.set("doctor_id", String(params.doctor_id));
    if (params?.day) q.set("day", params.day);
    const qs = q.toString();
    return request<Appointment[]>(`/api/appointments${qs ? `?${qs}` : ""}`);
  },
  createAppointment: (body: {
    patient_id: number;
    doctor_id: number;
    starts_at: string;
    duration_min?: number;
    reason?: string;
    notes?: string;
  }) => request<Appointment>("/api/appointments", { method: "POST", body }),
  updateAppointment: (
    id: number,
    body: {
      starts_at?: string;
      duration_min?: number;
      status?: AppointmentStatus;
      reason?: string;
      notes?: string;
    },
  ) => request<Appointment>(`/api/appointments/${id}`, { method: "PATCH", body }),

  // ---------- Treatment plans ----------
  createPlan: (body: {
    patient_id: number;
    doctor_id?: number | null;
    diagnosis: string;
    estimated_cost?: number;
    procedures?: {
      name: string;
      tooth_number?: number | null;
      cost?: number;
      status?: string;
    }[];
  }) => request<TreatmentPlan>("/api/treatment-plans", { method: "POST", body }),
  updatePlan: (
    id: number,
    body: { status?: TreatmentStatus; diagnosis?: string; estimated_cost?: number },
  ) => request<TreatmentPlan>(`/api/treatment-plans/${id}`, { method: "PATCH", body }),
  updateProcedure: (
    id: number,
    body: { status?: ProcedureStatus; cost?: number; name?: string },
  ) => request<Procedure>(`/api/procedures/${id}`, { method: "PATCH", body }),
};
