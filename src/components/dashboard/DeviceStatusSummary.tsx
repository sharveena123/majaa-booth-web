/** Lightweight device status breakdown (no chart library — better on mobile). */
export function DeviceStatusSummary({
  counts,
}: {
  counts: { online: number; stale: number; offline: number };
}) {
  const rows = [
    { label: "Online", value: counts.online, className: "text-primary-glow" },
    { label: "Stale", value: counts.stale, className: "text-highlight" },
    { label: "Offline", value: counts.offline, className: "text-muted-foreground" },
  ];
  const total = counts.online + counts.stale + counts.offline || 1;

  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className={r.className}>{r.label}</span>
            <span className="font-medium">{r.value}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-background/60">
            <div
              className="h-full rounded-full bg-gradient-primary transition-[width] duration-300"
              style={{ width: `${Math.round((r.value / total) * 100)}%`, opacity: r.value ? 1 : 0.25 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
