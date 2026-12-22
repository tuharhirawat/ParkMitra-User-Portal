import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

interface AnalyticsTabProps {
  chartConfig: Record<string, { label: string; color: string }>;
  bookingsPerListing: { name: string; bookings: number }[];
  peakHours: { hour: string; bookings: number }[];
}

const AnalyticsTab = ({ chartConfig, bookingsPerListing, peakHours }: AnalyticsTabProps) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
    <div className="bg-card border border-border rounded-card p-4 sm:p-6">
      <h3 className="font-display font-semibold text-foreground mb-4">Bookings Per Listing</h3>
      <div role="img" aria-label="Bar chart showing bookings per listing">
        <ChartContainer config={chartConfig} className="h-64 w-full">
          <BarChart data={bookingsPerListing}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={{ stroke: "hsl(var(--border))" }} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="bookings" fill="var(--color-bookings)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
    <div className="bg-card border border-border rounded-card p-4 sm:p-6">
      <h3 className="font-display font-semibold text-foreground mb-4">Peak Booking Hours</h3>
      <div role="img" aria-label="Bar chart showing peak booking hours">
        <ChartContainer config={chartConfig} className="h-64 w-full">
          <BarChart data={peakHours}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={{ stroke: "hsl(var(--border))" }} tickLine={false} interval={2} />
            <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="bookings" fill="var(--color-bookings)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  </div>
);

export default AnalyticsTab;