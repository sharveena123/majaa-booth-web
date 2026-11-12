import type { TooltipProps } from "recharts";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

type Slice = { name: string; value: number; fill: string };

function DeviceStatusTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const row = payload[0];
  if (!row) return null;
  const name = String(row.name ?? "");
  const value = Number(row.value ?? 0);
  if (!name) return null;
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-foreground">{name}</p>
      <p className="text-muted-foreground">
        {value} device{value === 1 ? "" : "s"}
      </p>
    </div>
  );
}

export function DeviceStatusChart({ data }: { data: Slice[] }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const slices = data.filter((d) => d.value > 0);

  if (total === 0) {
    return (
      <p className="flex h-full min-h-[10rem] items-center justify-center text-sm text-muted-foreground">
        No registered devices yet. Link a booth to see online / stale / offline counts.
      </p>
    );
  }

  return (
    <div className="flex h-full min-h-[10rem] flex-col gap-3">
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={slices.length > 1 ? 4 : 0}
            >
              {slices.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip content={DeviceStatusTooltip} cursor={{ fill: "rgba(255,255,255,0.06)" }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {data.map((row) => (
          <li key={row.name} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.fill }} aria-hidden />
            <span className="text-foreground">{row.name}</span>
            <span>{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
