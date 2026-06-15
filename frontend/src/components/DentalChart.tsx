import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { Tooth, ToothCondition } from "../types";
import { TOOTH_COLOR, TOOTH_LABEL, Spinner } from "./ui";

// FDI quadrants. Upper row left→right: 18..11 | 21..28. Lower: 48..41 | 31..38.
const UPPER = [
  [18, 17, 16, 15, 14, 13, 12, 11],
  [21, 22, 23, 24, 25, 26, 27, 28],
];
const LOWER = [
  [48, 47, 46, 45, 44, 43, 42, 41],
  [31, 32, 33, 34, 35, 36, 37, 38],
];

const CONDITIONS: ToothCondition[] = [
  "healthy",
  "caries",
  "filling",
  "crown",
  "root_canal",
  "removed",
  "implant",
];

export function DentalChart({
  patientId,
  editable,
}: {
  patientId: number;
  editable: boolean;
}) {
  const [teeth, setTeeth] = useState<Record<number, ToothCondition>>({});
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [saving, setSaving] = useState<number | null>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    api
      .teeth(patientId)
      .then((rows: Tooth[]) => {
        if (!alive) return;
        const map: Record<number, ToothCondition> = {};
        rows.forEach((t) => (map[t.tooth_number] = t.condition));
        setTeeth(map);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [patientId]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setSelected(null);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function change(tooth: number, condition: ToothCondition) {
    setSaving(tooth);
    try {
      await api.setTooth(patientId, tooth, condition);
      setTeeth((prev) => ({ ...prev, [tooth]: condition }));
      setSelected(null);
    } finally {
      setSaving(null);
    }
  }

  if (loading) return <Spinner label="Загрузка зубной карты" />;

  const counts = CONDITIONS.reduce(
    (acc, c) => {
      acc[c] = Object.values(teeth).filter((v) => v === c).length;
      return acc;
    },
    {} as Record<ToothCondition, number>,
  );

  const renderTooth = (n: number) => {
    const cond = teeth[n] ?? "healthy";
    const color = TOOTH_COLOR[cond];
    const isRemoved = cond === "removed";
    return (
      <div key={n} className="relative">
        <button
          disabled={!editable}
          onClick={() => editable && setSelected(selected === n ? null : n)}
          className={`group flex h-12 w-9 flex-col items-center justify-end rounded-md border transition ${
            editable ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default"
          } ${selected === n ? "ring-2 ring-primary" : ""}`}
          style={{ borderColor: color }}
          title={`Зуб ${n}: ${TOOTH_LABEL[cond]}`}
        >
          <span
            className="w-full flex-1 rounded-t-md transition"
            style={{
              background: isRemoved
                ? `repeating-linear-gradient(45deg, ${color}, ${color} 2px, transparent 2px, transparent 5px)`
                : color,
              opacity: cond === "healthy" ? 0.5 : 1,
            }}
          />
          <span className="tabnum py-0.5 text-[10px] font-semibold text-ink-soft">
            {n}
          </span>
        </button>

        {selected === n && (
          <div
            ref={popRef}
            className="absolute left-1/2 top-14 z-20 w-40 -translate-x-1/2 rounded-xl border border-line bg-surface p-2 shadow-pop fade-in"
          >
            <p className="px-1 pb-1.5 text-xs font-semibold text-ink-muted">
              Зуб {n}
            </p>
            {CONDITIONS.map((c) => (
              <button
                key={c}
                onClick={() => change(n, c)}
                disabled={saving === n}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-canvas ${
                  cond === c ? "font-semibold" : ""
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ background: TOOTH_COLOR[c] }}
                />
                {TOOTH_LABEL[c]}
                {cond === c && (
                  <svg
                    className="ml-auto text-primary"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <path
                      d="M5 12l5 5 9-9"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const Row = ({ quadrants }: { quadrants: number[][] }) => (
    <div className="flex justify-center gap-3">
      {quadrants.map((q, i) => (
        <div key={i} className="flex gap-1">
          {q.map(renderTooth)}
        </div>
      ))}
    </div>
  );

  return (
    <div>
      <div className="space-y-3 overflow-x-auto rounded-xl bg-canvas/60 p-5">
        <Row quadrants={UPPER} />
        <div className="mx-auto flex max-w-md items-center gap-2 text-[10px] uppercase tracking-widest text-ink-muted">
          <span className="h-px flex-1 bg-line" />
          верх / низ
          <span className="h-px flex-1 bg-line" />
        </div>
        <Row quadrants={LOWER} />
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        {CONDITIONS.map((c) => (
          <div key={c} className="flex items-center gap-1.5 text-xs text-ink-soft">
            <span
              className="h-3 w-3 rounded-sm"
              style={{ background: TOOTH_COLOR[c] }}
            />
            {TOOTH_LABEL[c]}
            <span className="tabnum font-semibold text-ink-muted">
              {counts[c]}
            </span>
          </div>
        ))}
      </div>
      {editable && (
        <p className="mt-3 text-xs text-ink-muted">
          Нажмите на зуб, чтобы изменить состояние.
        </p>
      )}
    </div>
  );
}
