
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar } from "recharts";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/services/api";

interface HostSpaceOverviewEarningsTabProps {
  spaceId: string;
}

const HostSpaceOverviewEarningsTab = ({ spaceId }: HostSpaceOverviewEarningsTabProps) => {
  const [earningsOverTime, setEarningsOverTime] = useState<{ month: string; earnings: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const totalEarnings = earningsOverTime.reduce(
    (total, item) => total + Number(item.earnings),
    0
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get(`/Host/spaces/${spaceId}/earnings/trend`)
      .then(({ data }) => {
        if (!cancelled) setEarningsOverTime(data);
      })
      .catch(() => {
        if (!cancelled) setEarningsOverTime([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [spaceId]);

  return (
    <div className="bg-card border border-border rounded-card p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-display font-semibold text-foreground">Earnings — last 6 months</h3>
        {loading ? (
          <span className="text-sm text-muted-foreground" role="status">
            Loading...
          </span>
        ) : (
          <span className="text-xl font-semibold text-foreground tabular-nums">
            ₹{totalEarnings.toLocaleString("en-IN")}
          </span>
        )}
      </div>
      <div className="h-64" role="img" aria-label="Bar chart showing earnings over the last 6 months">
        {loading ? (
          <Skeleton className="w-full h-full rounded-media" />
        ) : earningsOverTime.length === 0 ? (
          <div className="h-full flex items-center justify-center rounded-media border border-dashed border-border text-sm text-muted-foreground">
            No earnings data available yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={earningsOverTime}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={{ stroke: "hsl(var(--border))" }} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  borderColor: "hsl(var(--border))",
                  borderRadius: "7px",
                  color: "hsl(var(--popover-foreground))",
                }}
                formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, "Earnings"]}
              />
              <Bar dataKey="earnings" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default HostSpaceOverviewEarningsTab;