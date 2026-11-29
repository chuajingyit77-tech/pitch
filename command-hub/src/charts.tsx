type Series = { name: string; data: number[]; color?: string };

type BarProps = {
  categories: string[];
  series: Series[];
  height?: number;
  colors?: string[];
};

const DEFAULT_COLORS = ["#00E5C9", "#0077B6", "#F5A524", "#C4784A"];

export function BarChart({ categories, series, height = 220, colors = DEFAULT_COLORS }: BarProps) {
  const pad = { t: 16, r: 12, b: 48, l: 36 };
  const w = 640;
  const h = height;
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;
  const max = Math.max(1, ...series.flatMap((s) => s.data));
  const groupW = plotW / categories.length;
  const barW = Math.min(22, (groupW * 0.7) / series.length);

  return (
    <div>
      <svg className="chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Bar chart">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = pad.t + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={y} y2={y} stroke="rgba(255,255,255,0.06)" />
              <text x={pad.l - 8} y={y + 3} textAnchor="end" fill="#8B95A8" fontSize="10">
                {Math.round(max * t)}
              </text>
            </g>
          );
        })}
        {categories.map((cat, i) => {
          const gx = pad.l + i * groupW + groupW / 2;
          return (
            <g key={cat}>
              {series.map((s, si) => {
                const v = s.data[i] ?? 0;
                const bh = (v / max) * plotH;
                const x = gx - (series.length * barW) / 2 + si * barW;
                const y = pad.t + plotH - bh;
                const color = s.color ?? colors[si % colors.length];
                return (
                  <rect
                    key={s.name}
                    x={x}
                    y={y}
                    width={barW - 2}
                    height={Math.max(bh, 0)}
                    rx={3}
                    fill={color}
                    opacity={0.9}
                  >
                    <title>{`${cat} · ${s.name}: ${v}`}</title>
                  </rect>
                );
              })}
              <text
                x={gx}
                y={h - 18}
                textAnchor="middle"
                fill="#8B95A8"
                fontSize="10"
              >
                {cat}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="chart-legend">
        {series.map((s, i) => (
          <span key={s.name}>
            <i style={{ background: s.color ?? colors[i % colors.length] }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

type LineProps = {
  categories: string[];
  series: Series[];
  height?: number;
  colors?: string[];
};

export function LineChart({ categories, series, height = 220, colors = DEFAULT_COLORS }: LineProps) {
  const pad = { t: 16, r: 12, b: 40, l: 36 };
  const w = 640;
  const h = height;
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;
  const max = Math.max(1, ...series.flatMap((s) => s.data));
  const step = plotW / Math.max(1, categories.length - 1);

  const pathFor = (data: number[]) =>
    data
      .map((v, i) => {
        const x = pad.l + i * step;
        const y = pad.t + plotH * (1 - v / max);
        return `${i === 0 ? "M" : "L"}${x},${y}`;
      })
      .join(" ");

  return (
    <div>
      <svg className="chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Line chart">
        {[0, 0.5, 1].map((t) => {
          const y = pad.t + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={y} y2={y} stroke="rgba(255,255,255,0.06)" />
              <text x={pad.l - 8} y={y + 3} textAnchor="end" fill="#8B95A8" fontSize="10">
                {Math.round(max * t)}
              </text>
            </g>
          );
        })}
        {series.map((s, si) => {
          const color = s.color ?? colors[si % colors.length];
          return (
            <g key={s.name}>
              <path d={pathFor(s.data)} fill="none" stroke={color} strokeWidth={2.5} />
              {s.data.map((v, i) => {
                const x = pad.l + i * step;
                const y = pad.t + plotH * (1 - v / max);
                return <circle key={i} cx={x} cy={y} r={3} fill={color} />;
              })}
            </g>
          );
        })}
        {categories.map((cat, i) => {
          if (i % 2 !== 0 && categories.length > 8) return null;
          const x = pad.l + i * step;
          return (
            <text key={cat} x={x} y={h - 14} textAnchor="middle" fill="#8B95A8" fontSize="10">
              {cat}
            </text>
          );
        })}
      </svg>
      <div className="chart-legend">
        {series.map((s, i) => (
          <span key={s.name}>
            <i style={{ background: s.color ?? colors[i % colors.length] }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}
