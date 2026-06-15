import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import type { Gender, Patient } from "../types";
import { useAuth } from "../auth/AuthContext";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  fmtDate,
} from "../components/ui";

function age(birth: string | null): string {
  if (!birth) return "—";
  const d = new Date(birth);
  const diff = Date.now() - d.getTime();
  return `${Math.floor(diff / (365.25 * 24 * 3600 * 1000))} лет`;
}

function CreatePatient({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (p: Patient) => void;
}) {
  const empty = {
    first_name: "",
    last_name: "",
    phone: "",
    email: "",
    gender: "" as "" | Gender,
    birth_date: "",
    address: "",
    allergies: "",
  };
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit() {
    setBusy(true);
    setErr("");
    try {
      const p = await api.createPatient({
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone,
        email: form.email,
        gender: form.gender || null,
        birth_date: form.birth_date || null,
        address: form.address,
        allergies: form.allergies,
      });
      onCreated(p);
      setForm(empty);
      onClose();
    } catch {
      setErr("Не удалось создать пациента");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Новый пациент">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Имя">
            <Input
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
            />
          </Field>
          <Field label="Фамилия">
            <Input
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Телефон">
            <Input
              value={form.phone}
              placeholder="+7999..."
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Пол">
            <Select
              value={form.gender}
              onChange={(e) =>
                setForm({ ...form, gender: e.target.value as "" | Gender })
              }
            >
              <option value="">— не указан —</option>
              <option value="male">Мужской</option>
              <option value="female">Женский</option>
              <option value="other">Другой</option>
            </Select>
          </Field>
          <Field label="Дата рождения">
            <Input
              type="date"
              value={form.birth_date}
              onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Адрес">
          <Input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </Field>
        <Field label="Аллергии / противопоказания">
          <Input
            value={form.allergies}
            placeholder="нет"
            onChange={(e) => setForm({ ...form, allergies: e.target.value })}
          />
        </Field>
        {err && <p className="text-sm text-tooth-removed">{err}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button
            onClick={submit}
            disabled={busy || !form.first_name || !form.last_name || !form.phone}
          >
            {busy ? "Сохранение…" : "Создать"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function Patients() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const canCreate =
    session?.role === "admin" || session?.role === "receptionist";

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      api
        .patients(search || undefined)
        .then(setPatients)
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="fade-in">
      <PageHeader title="Пациенты" subtitle={`${patients.length} в списке`}>
        {canCreate && (
          <Button onClick={() => setShowCreate(true)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            Новый пациент
          </Button>
        )}
      </PageHeader>

      <div className="mb-5 max-w-md">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Поиск по имени, телефону или email…"
        />
      </div>

      {loading ? (
        <Spinner />
      ) : patients.length === 0 ? (
        <EmptyState
          title="Пациенты не найдены"
          hint={
            search
              ? "Попробуйте изменить запрос."
              : "Добавьте первого пациента, чтобы начать."
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {patients.map((p) => (
            <Card
              key={p.id}
              className="cursor-pointer p-4 transition hover:-translate-y-0.5 hover:shadow-pop"
            >
              <button
                onClick={() => navigate(`/patients/${p.id}`)}
                className="flex w-full items-center gap-3 text-left"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft font-display text-sm font-bold text-primary-dark">
                  {p.first_name[0]}
                  {p.last_name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">
                    {p.last_name} {p.first_name}
                  </p>
                  <p className="tabnum text-sm text-ink-muted">{p.phone}</p>
                </div>
                {p.allergies && (
                  <span
                    title={`Аллергия: ${p.allergies}`}
                    className="rounded-full bg-tooth-caries/15 px-2 py-0.5 text-[10px] font-bold uppercase text-tooth-caries"
                  >
                    Аллергия
                  </span>
                )}
              </button>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-muted">
                <span>{age(p.birth_date)}</span>
                <span className="tabnum">{fmtDate(p.birth_date)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CreatePatient
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={(p) => setPatients((prev) => [p, ...prev])}
      />
    </div>
  );
}
