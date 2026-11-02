import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export function DeviceStatusChart({
  data,
}: {
  data: { name: string; value: number; fill: string }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={4}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "oklch(0.14 0.04 300)",
            border: "1px solid oklch(0.56 0.25 302 / 15%)",
            borderRadius: 12,
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
