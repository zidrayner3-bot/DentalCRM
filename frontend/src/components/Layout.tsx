import type { ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { ROLE_LABEL } from "./ui";
import type { Role } from "../types";

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  roles: Role[];
}

const icon = (d: string) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path
      d={d}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const NAV: NavItem[] = [
  {
    to: "/",
    label: "Сводка",
    roles: ["admin", "receptionist", "doctor"],
    icon: icon("M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6V11h-6v9zm0-16v5h6V4h-6z"),
  },
  {
    to: "/patients",
    label: "Пациенты",
    roles: ["admin", "receptionist", "doctor"],
    icon: icon(
      "M16 7a4 4 0 11-8 0 4 4 0 018 0zM3 20a7 7 0 0118 0",
    ),
  },
  {
    to: "/appointments",
    label: "Записи",
    roles: ["admin", "receptionist", "doctor"],
    icon: icon(
      "M8 2v4m8-4v4M3 8h18M5 4h14a2 2 0 012 2v13a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
    ),
  },
  {
    to: "/doctors",
    label: "Врачи",
    roles: ["admin", "receptionist", "doctor"],
    icon: icon(
      "M12 11a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 0114 0M19 8v4m2-2h-4",
    ),
  },
  {
    to: "/services",
    label: "Услуги и цены",
    roles: ["admin", "receptionist", "doctor"],
    icon: icon(
      "M4 7h16M4 12h16M4 17h10M19 15l2 2-2 2",
    ),
  },
];

export function Layout({ children }: { children: ReactNode }) {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const role = session?.role;
  const items = NAV.filter((n) => role && n.roles.includes(role));

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface px-4 py-6 md:flex">
        <div className="flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3c3 0 4 2 4 5 0 2-1 3-1 6s-1 7-2 7-1-3-1-4-1-1-2 0-1 4-2 4-2-4-2-7-1-4-1-6c0-3 1-5 4-5 1 0 1 1 3 1s2-1 3-1z"
                fill="currentColor"
                opacity="0.95"
              />
            </svg>
          </div>
          <div>
            <p className="font-display text-base font-bold leading-none text-ink">
              DentalCRM
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">Клиника · CRM</p>
          </div>
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {items.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-primary-soft text-primary-dark"
                    : "text-ink-soft hover:bg-canvas"
                }`
              }
            >
              {n.icon}
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 border-t border-line pt-4">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-canvas font-display text-sm font-bold text-ink">
              {(session?.fullName || session?.email || "U")[0].toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {session?.fullName || session?.email || "Пользователь"}
              </p>
              <p className="text-[11px] text-ink-muted">
                {role ? ROLE_LABEL[role] : ""}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="mt-3 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-canvas"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 17l5-5-5-5M20 12H9M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Выйти
          </button>
        </div>
      </aside>

      {/* mobile top bar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 md:hidden">
          <span className="font-display text-base font-bold text-ink">
            DentalCRM
          </span>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="text-sm font-medium text-ink-soft"
          >
            Выйти
          </button>
        </header>

        {/* mobile nav */}
        <nav className="flex gap-1 overflow-x-auto border-b border-line bg-surface px-2 py-2 md:hidden">
          {items.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                `shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium ${
                  isActive
                    ? "bg-primary-soft text-primary-dark"
                    : "text-ink-soft"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <main className="flex-1 px-5 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
