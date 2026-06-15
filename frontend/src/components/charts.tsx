/** Lightweight dependency-free charts (SVG / divs) for the dashboards. */

export function BarChart({
  data,
  color = "#0EA897",
  formatValue,
}: {
  data: { label: string; value: number }[];
  color?: string;
  formatValue?: (v: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-56 items-end gap-2">
      {data.map((d, i) => {
        const h = (d.value / max) * 100;
        return (
          <div key={i} className="flex flex-1 flex-col items-center gap-2">
            <span className="tabnum text-[11px] font-semibold text-ink-soft">
              {formatValue ? formatValue(d.value) : d.value}
            </span>
            <div className="flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t-lg transition-all"
                style={{ height: `${Math.max(h, 3)}%`, background: color }}
              />
            </div>
            <span className="tabnum text-[10px] text-ink-muted">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Donut({
  data,
  size = 160,
}: {
  data: { label: string; value: number; color: string }[];
  size?: number;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-6">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {data.map((d, i) => {
            const frac = d.value / total;
            const dash = frac * c;
            const seg = (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={d.color}
                strokeWidth={16}
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += dash;
            return seg;
          })}
        </g>
        <text
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-ink font-display"
          style={{ fontSize: 22, fontWeight: 700 }}
        >
          {total}
        </text>
      </svg>
      <ul className="space-y-2">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2 text-sm">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: d.color }}
            />
            <span className="text-ink-soft">{d.label}</span>
            <span className="tabnum ml-auto font-semibold text-ink">
              {d.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  color = "#0EA897",
}: {
  value: number;
  max: number;
  color?: string;
}) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  );
}
