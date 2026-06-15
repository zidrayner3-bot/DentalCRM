import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import type {
  Appointment,
  Gender,
  Patient,
  PatientFinance,
  Payment,
  PaymentMethod,
  Procedure,
  TreatmentPlan,
  TreatmentStatus,
} from "../types";
import { useAuth } from "../auth/AuthContext";
import { DentalChart } from "../components/DentalChart";
import { ProgressBar } from "../components/charts";
import {
  APPT_COLOR,
  APPT_LABEL,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  GENDER_LABEL,
  Input,
  Modal,
  PAYMENT_LABEL,
  PROC_LABEL,
  RUB,
  Select,
  Spinner,
  TREAT_COLOR,
  TREAT_LABEL,
  Textarea,
  fmtDate,
  fmtDateTime,
} from "../components/ui";

type Tab = "info" | "history" | "plans" | "finance" | "chart";

const TABS: { key: Tab; label: string }[] = [
  { key: "info", label: "Карточка" },
  { key: "history", label: "Визиты" },
  { key: "plans", label: "Планы лечения" },
  { key: "finance", label: "Финансы" },
  { key: "chart", label: "Зубная карта" },
];

const PLAN_STATUSES: TreatmentStatus[] = [
  "planned",
  "in_progress",
  "done",
  "cancelled",
];

/* ------------------------------------------------------------------ */
/* Edit patient modal                                                  */
/* ------------------------------------------------------------------ */
function EditPatient({
  patient,
  open,
  onClose,
  onSaved,
}: {
  patient: Patient;
  open: boolean;
  onClose: () => void;
  onSaved: (p: Patient) => void;
}) {
  const [form, setForm] = useState(patient);
  const [busy, setBusy] = useState(false);
  useEffect(() => setForm(patient), [patient, open]);

  async function submit() {
    setBusy(true);
    try {
      const saved = await api.updatePatient(patient.id, {
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone,
        email: form.email,
        gender: form.gender || null,
        birth_date: form.birth_date || null,
        address: form.address,
        allergies: form.allergies,
        notes: form.notes,
      });
      onSaved(saved);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Редактировать карточку">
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
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </Field>
          <Field label="Email">
            <Input
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Пол">
            <Select
              value={form.gender ?? ""}
              onChange={(e) =>
                setForm({ ...form, gender: (e.target.value || null) as Gender | null })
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
              value={form.birth_date ?? ""}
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
            onChange={(e) => setForm({ ...form, allergies: e.target.value })}
          />
        </Field>
        <Field label="Заметки">
          <Textarea
            rows={3}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? "Сохранение…" : "Сохранить"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* New treatment plan modal                                            */
/* ------------------------------------------------------------------ */
function PlanModal({
  patientId,
  doctorId,
  open,
  onClose,
  onCreated,
}: {
  patientId: number;
  doctorId: number | null;
  open: boolean;
  onClose: () => void;
  onCreated: (p: TreatmentPlan) => void;
}) {
  const [diagnosis, setDiagnosis] = useState("");
  const [cost, setCost] = useState("");
  const [procs, setProcs] = useState<{ name: string; cost: string }[]>([
    { name: "", cost: "" },
  ]);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const plan = await api.createPlan({
        patient_id: patientId,
        doctor_id: doctorId,
        diagnosis,
        estimated_cost: Number(cost) || 0,
        procedures: procs
          .filter((p) => p.name.trim())
          .map((p) => ({ name: p.name, cost: Number(p.cost) || 0 })),
      });
      onCreated(plan);
      setDiagnosis("");
      setCost("");
      setProcs([{ name: "", cost: "" }]);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Новый план лечения">
      <div className="space-y-4">
        <Field label="Диагноз">
          <Input
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            placeholder="Кариес"
          />
        </Field>
        <Field label="Оценочная стоимость, ₽">
          <Input
            type="number"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder="12000"
          />
        </Field>
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Процедуры
          </p>
          <div className="space-y-2">
            {procs.map((p, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={p.name}
                  placeholder="Пломба"
                  onChange={(e) => {
                    const next = [...procs];
                    next[i] = { ...next[i], name: e.target.value };
                    setProcs(next);
                  }}
                />
                <Input
                  type="number"
                  className="w-28"
                  value={p.cost}
                  placeholder="₽"
                  onChange={(e) => {
                    const next = [...procs];
                    next[i] = { ...next[i], cost: e.target.value };
                    setProcs(next);
                  }}
                />
              </div>
            ))}
          </div>
          <button
            onClick={() => setProcs([...procs, { name: "", cost: "" }])}
            className="mt-2 text-sm font-medium text-primary hover:text-primary-dark"
          >
            + добавить процедуру
          </button>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={submit} disabled={busy || !diagnosis}>
            {busy ? "Сохранение…" : "Создать план"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Payment modal                                                       */
/* ------------------------------------------------------------------ */
function PaymentModal({
  patientId,
  plans,
  open,
  onClose,
  onAdded,
}: {
  patientId: number;
  plans: TreatmentPlan[];
  open: boolean;
  onClose: () => void;
  onAdded: (p: Payment) => void;
}) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [planId, setPlanId] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const p = await api.addPayment(patientId, {
        amount: Number(amount) || 0,
        method,
        treatment_plan_id: planId ? Number(planId) : null,
        comment,
      });
      onAdded(p);
      setAmount("");
      setComment("");
      setPlanId("");
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Принять оплату">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Сумма, ₽">
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="5000"
            />
          </Field>
          <Field label="Способ">
            <Select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            >
              <option value="cash">Наличные</option>
              <option value="card">Карта</option>
              <option value="transfer">Перевод</option>
              <option value="insurance">Страховка</option>
            </Select>
          </Field>
        </div>
        <Field label="План лечения (необязательно)">
          <Select value={planId} onChange={(e) => setPlanId(e.target.value)}>
            <option value="">— без привязки —</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.diagnosis} · {RUB.format(p.estimated_cost)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Комментарий">
          <Input value={comment} onChange={(e) => setComment(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={submit} disabled={busy || !amount}>
            {busy ? "Сохранение…" : "Принять"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export function PatientDetail() {
  const { id } = useParams();
  const pid = Number(id);
  const navigate = useNavigate();
  const { session } = useAuth();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [plans, setPlans] = useState<TreatmentPlan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [finance, setFinance] = useState<PatientFinance | null>(null);
  const [tab, setTab] = useState<Tab>("info");
  const [loading, setLoading] = useState(true);
  const [showPlan, setShowPlan] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const isDoctorOrAdmin =
    session?.role === "doctor" || session?.role === "admin";
  const isFrontDesk =
    session?.role === "admin" || session?.role === "receptionist";

  function reloadFinance() {
    Promise.all([api.patientFinance(pid), api.patientPayments(pid)]).then(
      ([f, p]) => {
        setFinance(f);
        setPayments(p);
      },
    );
  }

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.patient(pid),
      api.appointments({}),
      api.patientPlans(pid),
      api.patientFinance(pid),
      api.patientPayments(pid),
    ])
      .then(([p, a, pl, f, pay]) => {
        setPatient(p);
        setAppts(a.filter((x) => x.patient_id === pid));
        setPlans(pl);
        setFinance(f);
        setPayments(pay);
      })
      .finally(() => setLoading(false));
  }, [pid]);

  async function setPlanStatus(plan: TreatmentPlan, status: TreatmentStatus) {
    const updated = await api.updatePlan(plan.id, { status });
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? updated : p)));
  }

  async function toggleProcedure(plan: TreatmentPlan, proc: Procedure) {
    const next = proc.status === "done" ? "pending" : "done";
    const updated = await api.updateProcedure(proc.id, { status: next });
    setPlans((prev) =>
      prev.map((p) =>
        p.id === plan.id
          ? {
              ...p,
              procedures: p.procedures.map((x) =>
                x.id === proc.id ? updated : x,
              ),
            }
          : p,
      ),
    );
  }

  if (loading) return <Spinner label="Загрузка карточки" />;
  if (!patient)
    return (
      <EmptyState
        title="Пациент не найден"
        action={
          <Button variant="outline" onClick={() => navigate("/patients")}>
            К списку
          </Button>
        }
      />
    );

  return (
    <div className="fade-in">
      <button
        onClick={() => navigate("/patients")}
        className="mb-4 flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path
            d="M15 18l-6-6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Пациенты
      </button>

      <header className="mb-6 flex flex-wrap items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft font-display text-xl font-bold text-primary-dark">
          {patient.first_name[0]}
          {patient.last_name[0]}
        </div>
        <div className="flex-1">
          <h1 className="font-display text-2xl font-bold text-ink">
            {patient.last_name} {patient.first_name}
          </h1>
          <p className="tabnum mt-0.5 text-sm text-ink-muted">
            {patient.phone} · карта №{patient.id}
          </p>
        </div>
        {patient.allergies && (
          <div className="rounded-xl border border-tooth-caries/40 bg-tooth-caries/10 px-3 py-2 text-sm font-medium text-tooth-caries">
            ⚠ Аллергия: {patient.allergies}
          </div>
        )}
        {finance && finance.balance > 0 && (
          <div className="rounded-xl border border-tooth-removed/40 bg-tooth-removed/10 px-3 py-2 text-sm font-medium text-tooth-removed">
            Долг: {RUB.format(finance.balance)}
          </div>
        )}
      </header>

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === t.key
                ? "border-primary text-primary-dark"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "info" && (
        <div className="max-w-lg space-y-4">
          <Card className="p-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-ink">
                Личные данные
              </h2>
              <Button
                variant="outline"
                className="px-3 py-1.5"
                onClick={() => setShowEdit(true)}
              >
                Редактировать
              </Button>
            </div>
            <dl className="divide-y divide-line">
              {[
                ["Телефон", patient.phone],
                ["Email", patient.email || "—"],
                ["Пол", patient.gender ? GENDER_LABEL[patient.gender] : "—"],
                ["Дата рождения", fmtDate(patient.birth_date)],
                ["Адрес", patient.address || "—"],
                ["Аллергии", patient.allergies || "нет"],
                ["В базе с", fmtDate(patient.created_at)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3">
                  <dt className="text-sm text-ink-muted">{k}</dt>
                  <dd className="text-right text-sm font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          {patient.notes && (
            <Card className="p-6">
              <h2 className="mb-2 font-display text-base font-semibold text-ink">
                Заметки
              </h2>
              <p className="whitespace-pre-wrap text-sm text-ink-soft">
                {patient.notes}
              </p>
            </Card>
          )}
        </div>
      )}

      {tab === "history" && (
        <div className="space-y-2">
          {appts.length === 0 ? (
            <EmptyState title="Нет визитов" hint="История приёмов пуста." />
          ) : (
            appts
              .slice()
              .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
              .map((a) => (
                <Card key={a.id} className="flex flex-wrap items-center gap-4 p-4">
                  <div className="tabnum text-sm font-semibold text-ink">
                    {fmtDateTime(a.starts_at)}
                  </div>
                  <Badge color={APPT_COLOR[a.status]}>
                    {APPT_LABEL[a.status]}
                  </Badge>
                  {a.reason && (
                    <span className="text-sm text-ink-soft">{a.reason}</span>
                  )}
                  {a.doctor_name && (
                    <span className="ml-auto text-xs text-ink-muted">
                      {a.doctor_name}
                    </span>
                  )}
                </Card>
              ))
          )}
        </div>
      )}

      {tab === "plans" && (
        <div>
          {isDoctorOrAdmin && (
            <div className="mb-4 flex justify-end">
              <Button onClick={() => setShowPlan(true)}>+ План лечения</Button>
            </div>
          )}
          {plans.length === 0 ? (
            <EmptyState title="Нет планов лечения" />
          ) : (
            <div className="space-y-3">
              {plans.map((plan) => {
                const done = plan.procedures.filter(
                  (x) => x.status === "done",
                ).length;
                return (
                  <Card key={plan.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-lg font-semibold text-ink">
                          {plan.diagnosis}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          от {fmtDate(plan.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <p className="tabnum font-display text-lg font-bold text-ink">
                          {RUB.format(plan.estimated_cost)}
                        </p>
                        {isDoctorOrAdmin ? (
                          <Select
                            className="w-auto py-1.5"
                            value={plan.status}
                            onChange={(e) =>
                              setPlanStatus(
                                plan,
                                e.target.value as TreatmentStatus,
                              )
                            }
                          >
                            {PLAN_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {TREAT_LABEL[s]}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <Badge color={TREAT_COLOR[plan.status]}>
                            {TREAT_LABEL[plan.status]}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {plan.procedures.length > 0 && (
                      <>
                        <div className="mt-3">
                          <ProgressBar
                            value={done}
                            max={plan.procedures.length}
                            color="#0EA897"
                          />
                          <p className="mt-1 text-xs text-ink-muted">
                            Выполнено {done} из {plan.procedures.length}
                          </p>
                        </div>
                        <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                          {plan.procedures.map((pr) => (
                            <li
                              key={pr.id}
                              className="flex items-center justify-between text-sm"
                            >
                              <span className="flex items-center gap-2 text-ink-soft">
                                {isDoctorOrAdmin ? (
                                  <input
                                    type="checkbox"
                                    checked={pr.status === "done"}
                                    onChange={() => toggleProcedure(plan, pr)}
                                    className="h-4 w-4 accent-primary"
                                  />
                                ) : (
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{
                                      background:
                                        pr.status === "done"
                                          ? "#0EA897"
                                          : "#C6D2CE",
                                    }}
                                  />
                                )}
                                {pr.name}
                                {pr.tooth_number && (
                                  <span className="tabnum text-xs text-ink-muted">
                                    зуб {pr.tooth_number}
                                  </span>
                                )}
                                <span className="text-xs text-ink-muted">
                                  · {PROC_LABEL[pr.status]}
                                </span>
                              </span>
                              <span className="tabnum text-ink">
                                {RUB.format(pr.cost)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "finance" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm text-ink-muted">Начислено</p>
              <p className="tabnum mt-1 font-display text-2xl font-bold text-ink">
                {RUB.format(finance?.total_billed ?? 0)}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-ink-muted">Оплачено</p>
              <p className="tabnum mt-1 font-display text-2xl font-bold text-primary-dark">
                {RUB.format(finance?.total_paid ?? 0)}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-ink-muted">Остаток</p>
              <p
                className={`tabnum mt-1 font-display text-2xl font-bold ${
                  (finance?.balance ?? 0) > 0
                    ? "text-tooth-removed"
                    : "text-ink"
                }`}
              >
                {RUB.format(finance?.balance ?? 0)}
              </p>
            </Card>
          </div>

          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">
              История платежей
            </h2>
            {isFrontDesk && (
              <Button onClick={() => setShowPay(true)}>+ Принять оплату</Button>
            )}
          </div>

          {payments.length === 0 ? (
            <EmptyState title="Платежей пока нет" />
          ) : (
            <Card className="divide-y divide-line overflow-hidden">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center gap-4 px-4 py-3">
                  <div className="flex-1">
                    <p className="font-medium text-ink">
                      {PAYMENT_LABEL[p.method]}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {fmtDateTime(p.created_at)}
                      {p.comment && ` · ${p.comment}`}
                    </p>
                  </div>
                  <span className="tabnum font-display text-lg font-semibold text-primary-dark">
                    +{RUB.format(p.amount)}
                  </span>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {tab === "chart" && (
        <Card className="p-6">
          <DentalChart patientId={pid} editable={isDoctorOrAdmin} />
        </Card>
      )}

      <PlanModal
        patientId={pid}
        doctorId={session?.doctorId ?? null}
        open={showPlan}
        onClose={() => setShowPlan(false)}
        onCreated={(p) => setPlans((prev) => [p, ...prev])}
      />
      <PaymentModal
        patientId={pid}
        plans={plans}
        open={showPay}
        onClose={() => setShowPay(false)}
        onAdded={() => reloadFinance()}
      />
      <EditPatient
        patient={patient}
        open={showEdit}
        onClose={() => setShowEdit(false)}
        onSaved={setPatient}
      />
    </div>
  );
}
