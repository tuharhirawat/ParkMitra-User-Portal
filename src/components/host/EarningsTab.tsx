import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";

interface EarningsTabProps {
  chartConfig: Record<string, { label: string; color: string }>;
  earningsOverTime: { month: string; earnings: number }[];
  earningsPerListing: { title: string; earned: number }[];
}

const EarningsTab = ({ chartConfig, earningsOverTime, earningsPerListing }: EarningsTabProps) => (
  <>
    <div className="bg-card border border-border rounded-card p-4 sm:p-6">
      <h3 className="font-display font-semibold text-foreground mb-4">Earnings Over Time</h3>
      <div role="img" aria-label="Line chart showing earnings over time">
        <ChartContainer config={chartConfig} className="h-72 w-full">
          <LineChart data={earningsOverTime}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={{ stroke: "hsl(var(--border))" }} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line type="monotone" dataKey="earnings" stroke="var(--color-earnings)" strokeWidth={2} dot isAnimationActive={false} />
          </LineChart>
        </ChartContainer>
      </div>
    </div>
    <div className="mt-6 space-y-3">
      <h3 className="font-display font-semibold text-foreground">Earnings Per Listing</h3>
      <div className="bg-card border border-border rounded-card divide-y divide-border overflow-hidden">
        {earningsPerListing.map((row) => (
          <div key={row.title} className="p-4 flex justify-between items-center gap-4 hover:bg-secondary/40 transition-colors [transition-duration:150ms]">
            <span className="text-foreground font-medium min-w-0 break-words">{row.title}</span>
            <span className="font-semibold text-foreground tabular-nums shrink-0">₹{row.earned.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  </>
);

export default EarningsTab;