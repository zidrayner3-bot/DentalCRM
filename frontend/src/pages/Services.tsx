import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import type { Service } from "../types";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  RUB,
  Spinner,
} from "../components/ui";

function ServiceModal({
  open,
  initial,
  onClose,
  onSaved,
}: {
  open: boolean;
  initial: Service | null;
  onClose: () => void;
  onSaved: (s: Service) => void;
}) {
  const [form, setForm] = useState({
    name: "",
    category: "",
    price: "",
    duration_min: "30",
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open)
      setForm({
        name: initial?.name ?? "",
        category: initial?.category ?? "",
        price: initial ? String(initial.price) : "",
        duration_min: initial ? String(initial.duration_min) : "30",
      });
  }, [open, initial]);

  async function submit() {
    setBusy(true);
    try {
      const body = {
        name: form.name,
        category: form.category || "Прочее",
        price: Number(form.price) || 0,
        duration_min: Number(form.duration_min) || 30,
      };
      const saved = initial
        ? await api.updateService(initial.id, body)
        : await api.createService(body);
      onSaved(saved);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Редактировать услугу" : "Новая услуга"}
    >
      <div className="space-y-4">
        <Field label="Название">
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Лечение кариеса"
          />
        </Field>
        <Field label="Категория">
          <Input
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            placeholder="Терапия"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Цена, ₽">
            <Input
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </Field>
          <Field label="Длительность, мин">
            <Input
              type="number"
              value={form.duration_min}
              onChange={(e) =>
                setForm({ ...form, duration_min: e.target.value })
              }
            />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={submit} disabled={busy || !form.name}>
            {busy ? "Сохранение…" : "Сохранить"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function Services() {
  const { session } = useAuth();
  const isAdmin = session?.role === "admin";
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);

  useEffect(() => {
    api
      .services()
      .then(setServices)
      .finally(() => setLoading(false));
  }, []);

  const grouped = useMemo(() => {
    const map: Record<string, Service[]> = {};
    services.forEach((s) => (map[s.category] ??= []).push(s));
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
  }, [services]);

  function upsert(s: Service) {
    setServices((prev) => {
      const i = prev.findIndex((x) => x.id === s.id);
      if (i === -1) return [...prev, s];
      const next = [...prev];
      next[i] = s;
      return next;
    });
  }

  async function toggle(s: Service) {
    const updated = await api.updateService(s.id, { is_active: !s.is_active });
    upsert(updated);
  }

  return (
    <div className="fade-in">
      <PageHeader title="Услуги и цены" subtitle="Прайс-лист клиники">
        {isAdmin && (
          <Button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            + Новая услуга
          </Button>
        )}
      </PageHeader>

      {loading ? (
        <Spinner />
      ) : services.length === 0 ? (
        <EmptyState title="Прайс-лист пуст" />
      ) : (
        <div className="space-y-6">
          {grouped.map(([category, items]) => (
            <div key={category}>
              <h2 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-ink-muted">
                {category}
              </h2>
              <Card className="divide-y divide-line overflow-hidden">
                {items.map((s) => (
                  <div
                    key={s.id}
                    className={`flex items-center gap-4 px-4 py-3 ${
                      s.is_active ? "" : "opacity-50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{s.name}</p>
                      <p className="text-xs text-ink-muted">
                        {s.duration_min} мин
                        {!s.is_active && " · не активна"}
                      </p>
                    </div>
                    <span className="tabnum font-display text-lg font-semibold text-ink">
                      {RUB.format(s.price)}
                    </span>
                    {isAdmin && (
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setEditing(s);
                            setModalOpen(true);
                          }}
                          className="rounded-lg px-2 py-1 text-sm font-medium text-primary hover:bg-primary-soft"
                        >
                          Изм.
                        </button>
                        <button
                          onClick={() => toggle(s)}
                          className="rounded-lg px-2 py-1 text-sm font-medium text-ink-muted hover:bg-canvas"
                        >
                          {s.is_active ? "Скрыть" : "Вернуть"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </Card>
            </div>
          ))}
        </div>
      )}

      <ServiceModal
        open={modalOpen}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSaved={upsert}
      />
    </div>
  );
}
