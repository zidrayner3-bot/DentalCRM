import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../api/client";
import { Button, Field, Input } from "../components/ui";

const DEMO = [
  { email: "admin@clinic.ru", pass: "admin123", role: "Администратор" },
  { email: "reception@clinic.ru", pass: "reception123", role: "Ресепшн" },
  { email: "petrov@clinic.ru", pass: "doctor123", role: "Врач" },
];

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? "Неверный email или пароль"
          : "Не удалось подключиться к серверу",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* brand side */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 lg:flex">
        <div className="flex items-center gap-3 text-white">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3c3 0 4 2 4 5 0 2-1 3-1 6s-1 7-2 7-1-3-1-4-1-1-2 0-1 4-2 4-2-4-2-7-1-4-1-6c0-3 1-5 4-5 1 0 1 1 3 1s2-1 3-1z"
                fill="currentColor"
              />
            </svg>
          </div>
          <span className="font-display text-xl font-bold">DentalCRM</span>
        </div>
        <div>
          <h1 className="font-display text-4xl font-bold leading-tight text-white">
            Пациенты, лечение и расписание —
            <span className="text-primary"> в одном месте.</span>
          </h1>
          <p className="mt-4 max-w-md text-base text-white/70">
            Единая система для стоматологической клиники: карточки пациентов,
            зубная карта, планы лечения и записи на приём.
          </p>
        </div>
        <div className="flex gap-6 text-white/60">
          {["Пациенты", "Зубная карта", "Расписание"].map((f) => (
            <span key={f} className="text-sm">
              {f}
            </span>
          ))}
        </div>
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: "#0EA897" }}
        />
      </div>

      {/* form side */}
      <div className="flex items-center justify-center bg-canvas px-6 py-12">
        <div className="w-full max-w-sm">
          <h2 className="font-display text-2xl font-bold text-ink">Вход</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Войдите в систему клиники
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <Field label="Email">
              <Input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@clinic.ru"
                required
              />
            </Field>
            <Field label="Пароль">
              <Input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </Field>

            {error && (
              <p className="rounded-xl bg-tooth-removed/10 px-3 py-2 text-sm font-medium text-tooth-removed">
                {error}
              </p>
            )}

            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "Вход…" : "Войти"}
            </Button>
          </form>

          <div className="mt-8">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Демо-доступы
            </p>
            <div className="space-y-1.5">
              {DEMO.map((d) => (
                <button
                  key={d.email}
                  onClick={() => {
                    setEmail(d.email);
                    setPassword(d.pass);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-line bg-surface px-3 py-2 text-left text-sm transition hover:border-primary/40"
                >
                  <span className="font-medium text-ink">{d.email}</span>
                  <span className="text-xs text-ink-muted">{d.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
