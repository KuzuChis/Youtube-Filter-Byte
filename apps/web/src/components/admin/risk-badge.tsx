import type { RiskLevel } from "@/lib/risk";

/**
 * Status risiko dan bar-nya. Warnanya dari token tema, dan ketiga tingkatnya
 * dipetakan di satu tempat supaya badge dan bar tidak bisa berselisih.
 *
 * Ambangnya sendiri tidak ada di sini — ia hidup di `lib/risk.ts`, tempat yang
 * sama dengan versi Streamlit (`pages.py:233-241`).
 */
const GAYA: Record<RiskLevel, { badge: string; bar: string }> = {
  SAFE: { badge: "border-safe-line bg-safe-soft text-safe", bar: "bg-safe" },
  WARNING: {
    badge: "border-warning-line bg-warning-soft text-warning",
    bar: "bg-warning",
  },
  DANGEROUS: {
    badge: "border-danger-line bg-danger-soft text-danger",
    bar: "bg-danger",
  },
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${GAYA[level].badge}`}
    >
      {level}
    </span>
  );
}

export function RiskBar({
  level,
  percent,
}: {
  level: RiskLevel;
  percent: number;
}) {
  return (
    <span className="flex items-center gap-2">
      <span
        className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-line"
        role="presentation"
      >
        <span
          className={`block h-full rounded-full ${GAYA[level].bar}`}
          // Lebar bar adalah data, bukan gaya — persennya datang dari database.
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </span>
      <span className="font-mono text-xs">{percent.toFixed(1)}%</span>
    </span>
  );
}
