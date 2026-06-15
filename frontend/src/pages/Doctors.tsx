import { useEffect, useState } from "react";
import { api } from "../api";
import type { Appointment, Doctor } from "../types";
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
  Spinner,
  Textarea,
  fmtDateTime,
} from "../components/ui";

const PALETTE = ["#0EA897", "#5B8DEF", "#8B5CF6", "#E8924A", "#B23B3B", "#0B8576"];

function DoctorForm({
  open,
  initial,
  onClose,
  onSaved,
}: {
  open: boolean;
  initial: Doctor | null;
  onClose: () => void;
  onSaved: (d: Doctor) => void;
}) {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    specialization: "",
    working_hours: "09:00-18:00",
    color: PALETTE[0],
    bio: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setErr("");
    setForm({
      full_name: initial?.user.full_name ?? "",
      email: initial?.user.email ?? "",
      password: "",
      specialization: initial?.specialization ?? "",
      working_hours: initial?.working_hours ?? "09:00-18:00",
      color: initial?.color ?? PALETTE[0],
      bio: initial?.bio ?? "",
    });
  }, [open, initial]);

  async function submit() {
    setBusy(true);
    setErr("");
    try {
      let saved: Doctor;
      if (initial) {
        saved = await api.updateDoctor(initial.id, {
          full_name: form.full_name,
          specialization: form.specialization,
          working_hours: form.working_hours,
          color: form.color,
          bio: form.bio,
        });
      } else {
        saved = await api.createDoctor(form);
      }
      onSaved(saved);
      onClose();
    } catch {
      setErr("Не удалось сохранить (email может быть занят)");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Редактировать врача" : "Новый врач"}
    >
      <div className="space-y-4">
        <Field label="ФИО">
          <Input
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            placeholder="Доктор Петров"
          />
        </Field>
        {!initial && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Email">
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="Пароль">
              <Input
                type="text"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </Field>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Специализация">
            <Input
              value={form.specialization}
              onChange={(e) =>
                setForm({ ...form, specialization: e.target.value })
              }
              placeholder="Терапевт"
            />
          </Field>
          <Field label="Рабочие часы">
            <Input
              value={form.working_hours}
              onChange={(e) =>
                setForm({ ...form, working_hours: e.target.value })
              }
            />
          </Field>
        </div>
        <Field label="Цвет в расписании">
          <div className="flex gap-2">
            {PALETTE.map((c) => (
              <button
                key={c}
                onClick={() => setForm({ ...form, color: c })}
                className={`h-8 w-8 rounded-full transition ${
                  form.color === c ? "ring-2 ring-offset-2 ring-ink" : ""
                }`}
                style={{ background: c }}
              />
            ))}
          </div>
        </Field>
        <Field label="О враче">
          <Textarea
            rows={2}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </Field>
        {err && <p className="text-sm text-tooth-removed">{err}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button
            onClick={submit}
            disabled={
              busy ||
              !form.full_name ||
              !form.specialization ||
              (!initial && (!form.email || !form.password))
            }
          >
            {busy ? "Сохранение…" : "Сохранить"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function DoctorDrawer({
  doctor,
  canEdit,
  onClose,
  onEdit,
}: {
  doctor: Doctor;
  canEdit: boolean;
  onClose: () => void;
  onEdit: () => void;
}) {
  const [schedule, setSchedule] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .doctorSchedule(doctor.id)
      .then(setSchedule)
      .finally(() => setLoading(false));
  }, [doctor.id]);

  const upcoming = schedule.filter(
    (a) => a.status === "scheduled" || a.status === "confirmed",
  );

  return (
    <Modal open onClose={onClose} title={doctor.user.full_name}>
      <div className="space-y-4">
        {doctor.bio && <p className="text-sm text-ink-soft">{doctor.bio}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-3">
            <p className="text-xs text-ink-muted">Специализация</p>
            <p className="font-semibold text-ink">{doctor.specialization}</p>
          </Card>
          <Card className="p-3">
            <p className="text-xs text-ink-muted">Рабочие часы</p>
            <p className="tabnum font-semibold text-ink">
              {doctor.working_hours}
            </p>
          </Card>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Ближайшие записи ({upcoming.length})
          </p>
          {loading ? (
            <Spinner />
          ) : upcoming.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">Нет записей</p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {upcoming
                .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
                .map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-line px-3 py-2"
                  >
                    <div>
                      <p className="tabnum text-sm font-medium text-ink">
                        {fmtDateTime(a.starts_at)}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {a.patient_name ?? ""}
                      </p>
                    </div>
                    <Badge color={APPT_COLOR[a.status]}>
                      {APPT_LABEL[a.status]}
                    </Badge>
                  </div>
                ))}
            </div>
          )}
        </div>

        {canEdit && (
          <div className="flex justify-end border-t border-line pt-3">
            <Button variant="outline" onClick={onEdit}>
              Редактировать
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function Doctors() {
  const { session } = useAuth();
  const isAdmin = session?.role === "admin";
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [active, setActive] = useState<Doctor | null>(null);

  useEffect(() => {
    api
      .doctors()
      .then(setDoctors)
      .finally(() => setLoading(false));
  }, []);

  function upsert(d: Doctor) {
    setDoctors((prev) => {
      const i = prev.findIndex((x) => x.id === d.id);
      if (i === -1) return [...prev, d];
      const next = [...prev];
      next[i] = d;
      return next;
    });
    setActive((a) => (a && a.id === d.id ? d : a));
  }

  return (
    <div className="fade-in">
      <PageHeader title="Врачи" subtitle={`${doctors.length} в штате`}>
        {isAdmin && (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            + Новый врач
          </Button>
        )}
      </PageHeader>

      {loading ? (
        <Spinner />
      ) : doctors.length === 0 ? (
        <EmptyState title="Нет врачей" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {doctors.map((d) => (
            <Card key={d.id} className="p-5">
              <button
                onClick={() => setActive(d)}
                className="flex w-full items-center gap-3 text-left"
              >
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full font-display text-sm font-bold text-white"
                  style={{ background: d.color }}
                >
                  {d.user.full_name
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">
                    {d.user.full_name}
                  </p>
                  <p className="text-sm text-primary-dark">{d.specialization}</p>
                </div>
              </button>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-muted">
                <span>Рабочие часы</span>
                <span className="tabnum">{d.working_hours}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {active && (
        <DoctorDrawer
          doctor={active}
          canEdit={!!isAdmin}
          onClose={() => setActive(null)}
          onEdit={() => {
            setEditing(active);
            setActive(null);
            setFormOpen(true);
          }}
        />
      )}
      <DoctorForm
        open={formOpen}
        initial={editing}
        onClose={() => setFormOpen(false)}
        onSaved={upsert}
      />
    </div>
  );
}
