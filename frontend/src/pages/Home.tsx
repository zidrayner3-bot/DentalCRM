import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import type {
  Appointment,
  AppointmentsByDay,
  DashboardStats,
  DoctorLoad,
  RevenueByDay,
  StatusSlice,
  TreatmentPlan,
} from "../types";
import { BarChart, Donut, ProgressBar } from "../components/charts";
import {
  APPT_COLOR,
  APPT_LABEL,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  RUB,
  Spinner,
  StatCard,
  TREAT_COLOR,
  TREAT_LABEL,
  fmtTime,
} from "../components/ui";
import type { AppointmentStatus } from "../types";

const today = () => new Date().toISOString().slice(0, 10);

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return "Доброй ночи";
  if (h < 12) return "Доброе утро";
  if (h < 18) return "Добрый день";
  return "Добрый вечер";
}

const compactRub = (n: number) =>
  n >= 1000 ? `${Math.round(n / 1000)}к` : String(Math.round(n));

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */
function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [byDay, setByDay] = useState<AppointmentsByDay[]>([]);
  const [revenue, setRevenue] = useState<RevenueByDay[]>([]);
  const [statuses, setStatuses] = useState<StatusSlice[]>([]);
  const [load, setLoad] = useState<DoctorLoad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.dashboardStats(),
      api.appointmentsByDay(),
      api.revenueByDay(),
      api.appointmentStatus(),
      api.doctorLoad(),
    ])
      .then(([s, d, r, st, l]) => {
        setStats(s);
        setByDay(d);
        setRevenue(r);
        setStatuses(st);
        setLoad(l);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Загрузка аналитики" />;

  const maxLoad = Math.max(1, ...load.map((l) => l.appointments));

  return (
    <div className="fade-in">
      <PageHeader title="Сводка клиники" subtitle="Ключевые показатели и аналитика" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Выручка за сегодня"
          value={stats ? RUB.format(stats.revenue_today) : "—"}
          accent="#0EA897"
        />
        <StatCard
          label="Выручка за месяц"
          value={stats ? RUB.format(stats.revenue_month) : "—"}
          accent="#5B8DEF"
        />
        <StatCard
          label="Дебиторская задолженность"
          value={stats ? RUB.format(stats.outstanding_balance) : "—"}
          accent="#E8924A"
          hint="ожидается к оплате"
        />
        <StatCard
          label="Приёмов сегодня"
          value={stats?.appointments_today ?? "—"}
          accent="#8B5CF6"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Пациентов всего"
          value={stats?.total_patients ?? "—"}
          accent="#0B8576"
        />
        <StatCard
          label="Новых за месяц"
          value={stats?.new_patients_month ?? "—"}
          accent="#5B8DEF"
        />
        <StatCard
          label="Активных планов лечения"
          value={stats?.active_treatment_plans ?? "—"}
          accent="#E8924A"
        />
        <StatCard
          label="Врачей в штате"
          value={stats?.doctors_count ?? "—"}
          accent="#8B5CF6"
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-5 font-display text-lg font-semibold text-ink">
            Выручка по дням, ₽
          </h2>
          {revenue.length ? (
            <BarChart
              color="#0EA897"
              data={revenue.map((r) => ({
                label: r.day.slice(5),
                value: r.amount,
              }))}
              formatValue={compactRub}
            />
          ) : (
            <p className="py-12 text-center text-sm text-ink-muted">Нет данных</p>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-5 font-display text-lg font-semibold text-ink">
            Приёмы по дням
          </h2>
          {byDay.length ? (
            <BarChart
              color="#5B8DEF"
              data={byDay.map((d) => ({ label: d.day.slice(5), value: d.count }))}
            />
          ) : (
            <p className="py-12 text-center text-sm text-ink-muted">Нет данных</p>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-5 font-display text-lg font-semibold text-ink">
            Статусы приёмов
          </h2>
          {statuses.length ? (
            <Donut
              data={statuses.map((s) => ({
                label: APPT_LABEL[s.status as AppointmentStatus] ?? s.status,
                value: s.count,
                color: APPT_COLOR[s.status as AppointmentStatus] ?? "#C6D2CE",
              }))}
            />
          ) : (
            <p className="py-12 text-center text-sm text-ink-muted">Нет данных</p>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-5 font-display text-lg font-semibold text-ink">
            Загрузка врачей
          </h2>
          <div className="space-y-4">
            {load.map((l) => (
              <div key={l.doctor_id}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-ink">{l.name}</span>
                  <span className="tabnum text-ink-muted">
                    {l.appointments} приёмов
                  </span>
                </div>
                <ProgressBar value={l.appointments} max={maxLoad} color={l.color} />
              </div>
            ))}
            {load.length === 0 && (
              <p className="text-sm text-ink-muted">Нет данных</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared agenda list                                                  */
/* ------------------------------------------------------------------ */
function AgendaList({
  appts,
  onConfirm,
}: {
  appts: Appointment[];
  onConfirm?: (a: Appointment) => void;
}) {
  if (appts.length === 0)
    return <EmptyState title="На сегодня записей нет" />;
  return (
    <div className="space-y-2">
      {appts
        .slice()
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
        .map((a) => (
          <Card key={a.id} className="flex items-center gap-4 p-4">
            <div className="tabnum w-14 shrink-0 font-display text-lg font-bold text-ink">
              {fmtTime(a.starts_at)}
            </div>
            <div className="min-w-0 flex-1">
              <Link
                to={`/patients/${a.patient_id}`}
                className="truncate font-semibold text-ink hover:text-primary-dark"
              >
                {a.patient_name ?? `Пациент #${a.patient_id}`}
              </Link>
              <p className="truncate text-xs text-ink-muted">
                {a.reason || "Приём"} · {a.doctor_name ?? ""} · {a.duration_min} мин
              </p>
            </div>
            <Badge color={APPT_COLOR[a.status]}>{APPT_LABEL[a.status]}</Badge>
            {onConfirm && a.status === "scheduled" && (
              <Button
                variant="outline"
                className="px-3 py-1.5"
                onClick={() => onConfirm(a)}
              >
                Подтвердить
              </Button>
            )}
          </Card>
        ))}
    </div>
  );
}

function countBy(appts: Appointment[], status: AppointmentStatus) {
  return appts.filter((a) => a.status === status).length;
}

/* ------------------------------------------------------------------ */
/* Reception                                                           */
/* ------------------------------------------------------------------ */
function ReceptionHome() {
  const { session } = useAuth();
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  function reload() {
    api
      .myAgenda(today())
      .then(setAppts)
      .finally(() => setLoading(false));
  }
  useEffect(reload, []);

  async function confirm(a: Appointment) {
    const updated = await api.updateAppointment(a.id, { status: "confirmed" });
    setAppts((prev) =>
      prev.map((x) => (x.id === a.id ? { ...x, ...updated } : x)),
    );
  }

  return (
    <div className="fade-in">
      <PageHeader
        title={`${greeting()}, ${session?.fullName?.split(" ")[0] ?? ""}`}
        subtitle="Записи на сегодня и быстрые действия"
      >
        <div className="flex gap-2">
          <Link to="/appointments">
            <Button>+ Новая запись</Button>
          </Link>
          <Link to="/patients">
            <Button variant="outline">+ Пациент</Button>
          </Link>
        </div>
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Всего записей сегодня" value={appts.length} accent="#5B8DEF" />
        <StatCard
          label="Подтверждено"
          value={countBy(appts, "confirmed")}
          accent="#0EA897"
        />
        <StatCard
          label="Ожидают подтверждения"
          value={countBy(appts, "scheduled")}
          accent="#E8924A"
        />
      </div>

      <h2 className="mb-3 font-display text-lg font-semibold text-ink">
        Расписание на сегодня
      </h2>
      {loading ? <Spinner /> : <AgendaList appts={appts} onConfirm={confirm} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Doctor                                                              */
/* ------------------------------------------------------------------ */
function DoctorHome() {
  const { session } = useAuth();
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [plans, setPlans] = useState<TreatmentPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.myAgenda(today()), api.myPlans()])
      .then(([a, p]) => {
        setAppts(a);
        setPlans(p);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Загрузка рабочего дня" />;

  const done = countBy(appts, "completed");

  return (
    <div className="fade-in">
      <PageHeader
        title={`${greeting()}, ${session?.fullName ?? "доктор"}`}
        subtitle="Ваш рабочий день"
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Приёмов сегодня" value={appts.length} accent="#0EA897" />
        <StatCard label="Завершено" value={done} accent="#0B8576" />
        <StatCard label="Активных планов" value={plans.length} accent="#E8924A" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">
            Мои приёмы сегодня
          </h2>
          <AgendaList appts={appts} />
        </div>

        <div>
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">
            Активные планы лечения
          </h2>
          {plans.length === 0 ? (
            <EmptyState title="Нет активных планов" />
          ) : (
            <div className="space-y-2">
              {plans.map((p) => {
                const done = p.procedures.filter((x) => x.status === "done").length;
                return (
                  <Card key={p.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/patients/${p.patient_id}`}
                        className="font-semibold text-ink hover:text-primary-dark"
                      >
                        {p.diagnosis}
                      </Link>
                      <Badge color={TREAT_COLOR[p.status]}>
                        {TREAT_LABEL[p.status]}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Процедур выполнено: {done} из {p.procedures.length} ·{" "}
                      {RUB.format(p.estimated_cost)}
                    </p>
                    <div className="mt-2">
                      <ProgressBar
                        value={done}
                        max={p.procedures.length || 1}
                        color="#0EA897"
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Home() {
  const { session } = useAuth();
  if (session?.role === "admin") return <AdminDashboard />;
  if (session?.role === "doctor") return <DoctorHome />;
  return <ReceptionHome />;
}
