import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Wifi, Phone, MessageSquare, Globe2, Activity, TrendingUp } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { useState } from "react";
import { useAuth } from "@/lib/auth";

const CHART_COLORS = [
  "hsl(217, 91%, 48%)",
  "hsl(142, 76%, 36%)",
  "hsl(262, 83%, 48%)",
  "hsl(32, 98%, 48%)",
];

function UsageGauge({ label, used, total, icon: Icon, color, unit }: {
  label: string; used: number; total: number; icon: any; color: string; unit: string;
}) {
  const pct = total > 0 ? Math.min((used / total) * 100, 100) : 0;
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <Icon className={`h-4 w-4 ${color}`} />
          <span className="text-sm font-medium text-foreground">{label}</span>
        </div>
        <div className="flex items-end justify-between gap-2 mb-2">
          <span className="text-2xl font-bold text-foreground">{used.toLocaleString()}</span>
          <span className="text-xs text-muted-foreground">/ {total.toLocaleString()} {unit}</span>
        </div>
        <div className="h-2 bg-muted rounded-sm overflow-hidden">
          <div
            className="h-full rounded-sm transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: pct > 90 ? "hsl(0, 84%, 42%)" : pct > 75 ? "hsl(32, 98%, 48%)" : "hsl(217, 91%, 48%)" }}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-1">{pct.toFixed(1)}% used</p>
      </CardContent>
    </Card>
  );
}

export default function UsagePage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState("7d");

  const { data: usage, isLoading } = useQuery<any>({
    queryKey: [`/api/usage?period=${period}`],
  });

  const { data: usageHistory } = useQuery<any[]>({
    queryKey: [`/api/usage/history?period=${period}`],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    );
  }

  const summary = usage?.summary || {};
  const plan = usage?.plan || {};
  const dailyData = usage?.dailyUsage || [];
  const costBreakdown = usage?.costBreakdown || {};

  const sym = plan.currency === "GBP" ? "\u00a3" : plan.currency === "USD" ? "$" : plan.currency === "AUD" ? "A$" : "\u20b9";

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-usage-title">Usage Tracking</h1>
          <p className="text-sm text-muted-foreground">
            {user?.role === "customer" ? "Your consumption overview" : "Network usage analytics"}
          </p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-36" data-testid="select-usage-period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="7d">Last 7 Days</SelectItem>
            <SelectItem value="30d">Last 30 Days</SelectItem>
            <SelectItem value="90d">Last 90 Days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <UsageGauge
          label="Data"
          used={Number(summary.dataMb || 0)}
          total={plan.dataLimitMb || 1}
          icon={Wifi}
          color="text-chart-1"
          unit="MB"
        />
        <UsageGauge
          label="Voice"
          used={Number(summary.voiceMinutes || 0)}
          total={plan.voiceMinutes || 1}
          icon={Phone}
          color="text-chart-2"
          unit="min"
        />
        <UsageGauge
          label="SMS"
          used={summary.smsCount || 0}
          total={plan.smsLimit || 1}
          icon={MessageSquare}
          color="text-chart-3"
          unit="msg"
        />
        <UsageGauge
          label="International"
          used={Number(summary.intlMinutes || 0)}
          total={plan.intlMinutes || 1}
          icon={Globe2}
          color="text-chart-4"
          unit="min"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="p-5 pb-2">
            <h3 className="text-sm font-semibold text-foreground">Daily Consumption</h3>
            <p className="text-xs text-muted-foreground">Usage breakdown by day</p>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                  <Area type="monotone" dataKey="dataMb" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.1} name="Data (MB)" />
                  <Area type="monotone" dataKey="voiceMin" stroke={CHART_COLORS[1]} fill={CHART_COLORS[1]} fillOpacity={0.1} name="Voice (min)" />
                  <Area type="monotone" dataKey="sms" stroke={CHART_COLORS[2]} fill={CHART_COLORS[2]} fillOpacity={0.1} name="SMS" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-5 pb-2">
            <h3 className="text-sm font-semibold text-foreground">Cost Breakdown</h3>
            <p className="text-xs text-muted-foreground">Current period charges</p>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="space-y-4 mt-2">
              {[
                { label: "Data", cost: costBreakdown.dataCost || 0, icon: Wifi, color: "text-chart-1" },
                { label: "Voice", cost: costBreakdown.voiceCost || 0, icon: Phone, color: "text-chart-2" },
                { label: "SMS", cost: costBreakdown.smsCost || 0, icon: MessageSquare, color: "text-chart-3" },
                { label: "International", cost: costBreakdown.intlCost || 0, icon: Globe2, color: "text-chart-4" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <item.icon className={`h-3.5 w-3.5 ${item.color}`} />
                    <span className="text-sm text-foreground">{item.label}</span>
                  </div>
                  <span className="text-sm font-semibold text-foreground">{sym}{Number(item.cost).toFixed(2)}</span>
                </div>
              ))}
              <div className="pt-3 border-t flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">Total</span>
                <span className="text-lg font-bold text-foreground">
                  {sym}{Number(costBreakdown.totalCost || 0).toFixed(2)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {user?.role === "admin" && (usageHistory || []).length > 0 && (
        <Card>
          <CardHeader className="p-5 pb-2">
            <h3 className="text-sm font-semibold text-foreground">User Usage Details</h3>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Data (MB)</TableHead>
                    <TableHead>Voice (min)</TableHead>
                    <TableHead>SMS</TableHead>
                    <TableHead>Intl. (min)</TableHead>
                    <TableHead>Total Cost</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(usageHistory || []).map((record: any) => (
                    <TableRow key={record.id} data-testid={`row-usage-${record.id}`}>
                      <TableCell className="text-sm font-medium">{record.userName || "Unknown"}</TableCell>
                      <TableCell className="text-sm">{Number(record.dataMb).toFixed(1)}</TableCell>
                      <TableCell className="text-sm">{Number(record.voiceMinutes).toFixed(1)}</TableCell>
                      <TableCell className="text-sm">{record.smsCount}</TableCell>
                      <TableCell className="text-sm">{Number(record.intlMinutes).toFixed(1)}</TableCell>
                      <TableCell className="text-sm font-semibold">{sym}{Number(record.totalCost).toFixed(2)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {record.date ? new Date(record.date).toLocaleDateString("en-GB") : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
