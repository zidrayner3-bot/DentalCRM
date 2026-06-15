import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type {
  Appointment,
  AppointmentStatus,
  Doctor,
  Patient,
  Service,
} from "../types";
import { useAuth } from "../auth/AuthContext";
import {
  APPT_COLOR,
  APPT_LABEL,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  fmtTime,
} from "../components/ui";

const HOURS = Array.from({ length: 10 }, (_, i) => 9 + i); // 09:00–18:00

function toLocalISO(date: string, hour: number): string {
  const h = String(hour).padStart(2, "0");
  return `${date}T${h}:00:00`;
}

function CreateAppt({
  date,
  patients,
  doctors,
  services,
  open,
  onClose,
  onCreated,
}: {
  date: string;
  patients: Patient[];
  doctors: Doctor[];
  services: Service[];
  open: boolean;
  onClose: () => void;
  onCreated: (a: Appointment) => void;
}) {
  const [patientId, setPatientId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [hour, setHour] = useState("9");
  const [reason, setReason] = useState("");
  const [duration, setDuration] = useState("30");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  function pickService(name: string) {
    setReason(name);
    const s = services.find((x) => x.name === name);
    if (s) setDuration(String(s.duration_min));
  }

  async function submit() {
    setBusy(true);
    try {
      const a = await api.createAppointment({
        patient_id: Number(patientId),
        doctor_id: Number(doctorId),
        starts_at: toLocalISO(date, Number(hour)),
        duration_min: Number(duration) || 30,
        reason,
        notes,
      });
      onCreated(a);
      onClose();
      setNotes("");
      setReason("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Новая запись">
      <div className="space-y-4">
        <Field label="Пациент">
          <Select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
            <option value="">— выберите —</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.last_name} {p.first_name} · {p.phone}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Врач">
          <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            <option value="">— выберите —</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.user.full_name} · {d.specialization}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Услуга / причина">
          <Select value={reason} onChange={(e) => pickService(e.target.value)}>
            <option value="">— выберите услугу —</option>
            {services.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Дата">
            <Input value={date} disabled />
          </Field>
          <Field label="Время">
            <Select value={hour} onChange={(e) => setHour(e.target.value)}>
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, "0")}:00
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Мин.">
            <Select value={duration} onChange={(e) => setDuration(e.target.value)}>
              {[30, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Заметка">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={submit} disabled={busy || !patientId || !doctorId}>
            {busy ? "Сохранение…" : "Записать"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function Appointments() {
  const { session } = useAuth();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [docFilter, setDocFilter] = useState("");

  const canManage =
    session?.role === "admin" || session?.role === "receptionist";

  function reload() {
    setLoading(true);
    api
      .appointments({ day: date })
      .then((rows) =>
        setAppts(
          docFilter
            ? rows.filter((a) => a.doctor_id === Number(docFilter))
            : rows,
        ),
      )
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    Promise.all([api.patients(), api.doctors(), api.services(true)]).then(
      ([p, d, s]) => {
        setPatients(p);
        setDoctors(d);
        setServices(s);
      },
    );
  }, []);

  useEffect(reload, [date, docFilter]);

  async function setStatus(a: Appointment, status: AppointmentStatus) {
    const updated = await api.updateAppointment(a.id, { status });
    setAppts((prev) =>
      prev.map((x) => (x.id === a.id ? { ...x, ...updated } : x)),
    );
  }

  const byHour = useMemo(() => {
    const map: Record<number, Appointment[]> = {};
    appts.forEach((a) => {
      const h = new Date(a.starts_at).getHours();
      (map[h] ??= []).push(a);
    });
    return map;
  }, [appts]);

  return (
    <div className="fade-in">
      <PageHeader title="Записи" subtitle="Календарь приёмов на день">
        {canManage && (
          <Button onClick={() => setShowCreate(true)}>+ Новая запись</Button>
        )}
      </PageHeader>

      <div className="mb-5 flex flex-wrap gap-3">
        <Input
          type="date"
          value={date}
          className="w-auto"
          onChange={(e) => setDate(e.target.value)}
        />
        <Select
          className="w-auto"
          value={docFilter}
          onChange={(e) => setDocFilter(e.target.value)}
        >
          <option value="">Все врачи</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.user.full_name}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <Spinner />
      ) : appts.length === 0 ? (
        <EmptyState
          title="На этот день записей нет"
          hint={canManage ? "Создайте первую запись." : undefined}
        />
      ) : (
        <Card className="overflow-hidden">
          {HOURS.map((h) => (
            <div
              key={h}
              className="flex gap-4 border-b border-line px-4 py-3 last:border-0"
            >
              <div className="tabnum w-14 shrink-0 pt-1 text-sm font-semibold text-ink-muted">
                {String(h).padStart(2, "0")}:00
              </div>
              <div className="flex flex-1 flex-wrap gap-2">
                {(byHour[h] ?? []).length === 0 ? (
                  <span className="pt-1 text-sm text-line">—</span>
                ) : (
                  (byHour[h] ?? []).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center gap-3 rounded-xl border border-line bg-canvas/50 px-3 py-2"
                    >
                      <span
                        className="h-9 w-1 rounded-full"
                        style={{
                          background:
                            doctors.find((d) => d.id === a.doctor_id)?.color ??
                            "#C6D2CE",
                        }}
                      />
                      <div>
                        <Link
                          to={`/patients/${a.patient_id}`}
                          className="text-sm font-semibold text-ink hover:text-primary-dark"
                        >
                          {a.patient_name ?? `#${a.patient_id}`}
                        </Link>
                        <p className="text-xs text-ink-muted">
                          {fmtTime(a.starts_at)} · {a.reason || "Приём"} ·{" "}
                          {a.doctor_name ?? ""}
                        </p>
                      </div>
                      <Badge color={APPT_COLOR[a.status]}>
                        {APPT_LABEL[a.status]}
                      </Badge>
                      {canManage &&
                        (a.status === "scheduled" ||
                          a.status === "confirmed") && (
                          <div className="flex gap-1">
                            <button
                              title="Завершить"
                              onClick={() => setStatus(a, "completed")}
                              className="rounded-lg p-1 text-status-completed hover:bg-primary-soft"
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                <path
                                  d="M5 12l5 5 9-9"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </button>
                            <button
                              title="Отменить"
                              onClick={() => setStatus(a, "cancelled")}
                              className="rounded-lg p-1 text-tooth-removed hover:bg-tooth-removed/10"
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                <path
                                  d="M6 6l12 12M18 6L6 18"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </button>
                          </div>
                        )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      <CreateAppt
        date={date}
        patients={patients}
        doctors={doctors}
        services={services}
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => reload()}
      />
    </div>
  );
}
