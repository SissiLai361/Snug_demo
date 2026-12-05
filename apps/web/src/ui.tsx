import type { Night, RiskLevel } from "@snug/core";
import type { Mode } from "./data";

export function Logo({ size = 32, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden="true">
        <path d="M58 92 Q128 170 198 92" fill="none" stroke="var(--coral)" strokeWidth="30" strokeLinecap="round" />
        <path d="M42 132 Q128 230 214 132" fill="none" stroke="var(--navy)" strokeWidth="30" strokeLinecap="round" />
      </svg>
      {withName && <span className="logo-name" style={{ fontSize: size * 0.62 }}>Snug</span>}
    </span>
  );
}

/** Logo that links back to the start page (target _top so it also works inside the /demo frames). */
export function HomeLink({ size = 28 }: { size?: number }) {
  return (
    <a className="home-link" href="/" target="_top" aria-label="Snug, back to the start page" title="Back to the start page">
      <Logo size={size} />
    </a>
  );
}

export function BackLink() {
  return (
    <a className="back-link" href="/" target="_top">
      ← Start page
    </a>
  );
}

export function ModeBadge({ mode }: { mode: Mode }) {
  const text = mode === "live" ? "Live" : mode === "local" ? "Demo mode" : "Connecting…";
  return (
    <span className={`mode mode-${mode}`} title={mode === "local" ? "No server: data stays in this browser and syncs between its tabs. Deploy with the server for phone-to-laptop sync." : ""}>
      <span className="dot" /> {text}
    </span>
  );
}

export function RiskPill({ level, label }: { level: RiskLevel; label: string }) {
  return <span className={`pill pill-${level}`}>{label}</span>;
}

/** Nightly use bars with the 4-hour line. */
export function UsageChart({ nights, count = 30, height = 150, width = 600 }: { nights: Night[]; count?: number; height?: number; width?: number }) {
  const data = [...nights].sort((a, b) => a.night - b.night).slice(-count);
  const W = width;
  const H = height;
  const pad = { l: 28, r: 8, t: 10, b: 22 };
  const max = 9;
  const bw = (W - pad.l - pad.r) / Math.max(data.length, 1);
  const y = (h: number) => pad.t + (H - pad.t - pad.b) * (1 - Math.min(h, max) / max);
  const first = data[0]?.night;
  const last = data[data.length - 1]?.night;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Nightly use for the last ${data.length} nights, with the 4-hour target line`}>
      {[0, 4, 8].map((h) => (
        <text key={h} x={pad.l - 6} y={y(h) + 4} textAnchor="end" className="axis">
          {h}h
        </text>
      ))}
      {data.map((n, i) => (
        <rect
          key={n.night}
          x={pad.l + i * bw + bw * 0.15}
          y={y(n.hours)}
          width={bw * 0.7}
          height={Math.max(1, y(0) - y(n.hours))}
          rx={Math.min(3, bw * 0.2)}
          className={n.hours >= 4 ? "bar-ok" : "bar-low"}
        >
          <title>{`Night ${n.night}: ${n.hours} h`}</title>
        </rect>
      ))}
      <line x1={pad.l} x2={W - pad.r} y1={y(4)} y2={y(4)} className="target" />
      {first !== undefined && (
        <>
          <text x={pad.l} y={H - 4} className="axis">Night {first}</text>
          <text x={W - pad.r} y={H - 4} textAnchor="end" className="axis">Night {last}</text>
        </>
      )}
    </svg>
  );
}

export const timeAgo = (iso: string) => {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};
