export interface BarRow {
  label: string;
  sublabel?: string;
  value: number;
  display: string;
  tone?: 'emerald' | 'amber' | 'crimson' | 'neutral';
}

interface BarChartProps {
  title: string;
  subtitle?: string;
  rows: BarRow[];
  maxOverride?: number;
}

const TONE_FILL: Record<NonNullable<BarRow['tone']>, string> = {
  emerald: '#10b981',
  amber: '#f59e0b',
  crimson: '#ef4444',
  neutral: '#64748b',
};

export function BarChart({ title, subtitle, rows, maxOverride }: BarChartProps) {
  const maxVal = maxOverride ?? Math.max(...rows.map((r) => r.value), 1);

  return (
    <div className="v-pane v-stack" style={{ gap: 5, padding: '7px 10px' }}>
      <div className="v-between">
        <strong style={{ fontSize: 10.5 }}>{title}</strong>
        {subtitle ? <span className="v-mono muted" style={{ fontSize: 9.5 }}>{subtitle}</span> : null}
      </div>
      <div className="v-stack" style={{ gap: 4 }}>
        {rows.map((row, idx) => {
          const pct = Math.max(2, Math.min(100, (row.value / maxVal) * 100));
          const fill = TONE_FILL[row.tone ?? 'emerald'];
          return (
            <div key={idx} className="v-stack" style={{ gap: 1.5 }}>
              <div className="v-between" style={{ fontSize: 10 }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 8 }}>
                  <strong>{row.label}</strong>
                  {row.sublabel ? <span className="muted"> · {row.sublabel}</span> : null}
                </span>
                <span className="v-mono" style={{ color: fill, fontWeight: 700, whiteSpace: 'nowrap' }}>{row.display}</span>
              </div>
              <svg
                width="100%"
                height="7"
                viewBox="0 0 100 7"
                preserveAspectRatio="none"
                style={{ display: 'block', borderRadius: 2, background: 'rgba(255,255,255,0.06)' }}
                aria-hidden="true"
              >
                <rect x="0" y="0" width={pct} height="7" fill={fill} rx="1" />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}
