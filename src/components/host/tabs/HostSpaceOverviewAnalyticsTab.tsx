import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar } from "recharts";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/services/api";

const HostSpaceOverviewAnalyticsTab = ({ spaceId }: { spaceId: string }) => {
  const [peakHours, setPeakHours] = useState<{ hour: number; bookings: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get(`/Host/spaces/${spaceId}/analytics/peakhours`)
      .then(({ data }) => { if (!cancelled) setPeakHours(data); })
      .catch(() => { if (!cancelled) setPeakHours([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [spaceId]);

  return (
    <div className="bg-card border border-border rounded-card p-4 sm:p-6 space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display font-semibold text-foreground">Peak booking hours</h3>
        {loading && (
          <span className="text-sm text-muted-foreground" role="status">
            Loading...
          </span>
        )}
      </div>
      <div className="h-64" role="img" aria-label="Bar chart showing peak booking hours">
        {loading ? (
          <Skeleton className="w-full h-full rounded-media" />
        ) : peakHours.length === 0 ? (
          <div className="h-full flex items-center justify-center rounded-media border border-dashed border-border text-sm text-muted-foreground">
            No analytics data available yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={peakHours}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={{ stroke: "hsl(var(--border))" }} tickLine={false} interval={2} />
              <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  borderColor: "hsl(var(--border))",
                  borderRadius: "7px",
                  color: "hsl(var(--popover-foreground))",
                }}
                labelFormatter={(h) => `${h}:00`}
              />
              <Bar dataKey="bookings" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default HostSpaceOverviewAnalyticsTab;