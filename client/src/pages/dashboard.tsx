import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Users, CreditCard, Activity, TrendingUp, TrendingDown,
  AlertTriangle, CheckCircle2, Clock, Smartphone, BarChart3, Globe, CalendarIcon,
  Shield, Server, Wifi, ScanLine, Package, ShoppingCart, ArrowRightLeft, Phone,
  FileCheck, UserPlus, Ban, ShoppingBag, Eye
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Area, AreaChart
} from "recharts";
import { useState } from "react";
import { format } from "date-fns";
import type { Country } from "@shared/schema";
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

function CountryFlag({ code, className }: { code: string; className?: string }) {
  if (code === "GL") {
    return <Globe className={cn("inline-block text-primary", className)} style={{ width: "1.33em", height: "1em" }} />;
  }
  return (
    <span
      className={cn("fi inline-block rounded-sm", `fi-${code.toLowerCase()}`, className)}
      aria-label={`${code} flag`}
    />
  );
}

const CHART_COLORS = [
  "hsl(217, 91%, 48%)",
  "hsl(142, 76%, 36%)",
  "hsl(262, 83%, 48%)",
  "hsl(32, 98%, 48%)",
  "hsl(340, 82%, 52%)",
];

function StatCard({ title, value, subtitle, icon: Icon, trend, trendValue }: {
  title: string; value: string; subtitle?: string;
  icon: any; trend?: "up" | "down"; trendValue?: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</span>
            <span className="text-2xl font-bold text-foreground">{value}</span>
            {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
              <Icon className="h-4 w-4 text-primary" />
            </div>
            {trend && trendValue && (
              <div className={`flex items-center gap-1 text-xs font-medium ${trend === "up" ? "text-chart-2" : "text-destructive"}`}>
                {trend === "up" ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {trendValue}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

type DatePreset = "lifetime" | "month" | "custom";

export default function DashboardPage() {
  const { user } = useAuth();
  const isImpersonating = !!(user as any)?.impersonatedPartnerId;
  const [selectedCountry, setSelectedCountry] = useState("all");
  const [datePreset, setDatePreset] = useState<DatePreset>("lifetime");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const { data: countries } = useQuery<Country[]>({
    queryKey: ["/api/countries"],
  });

  const buildStatsUrl = () => {
    const params = new URLSearchParams();
    if (selectedCountry !== "all") params.set("country", selectedCountry);
    if (datePreset === "month") {
      const now = new Date();
      params.set("startDate", format(new Date(now.getFullYear(), now.getMonth(), 1), "yyyy-MM-dd"));
      params.set("endDate", format(now, "yyyy-MM-dd"));
    } else if (datePreset === "custom" && dateRange?.from) {
      params.set("startDate", format(dateRange.from, "yyyy-MM-dd"));
      if (dateRange.to) params.set("endDate", format(dateRange.to, "yyyy-MM-dd"));
    }
    const qs = params.toString();
    return qs ? `/api/dashboard/stats?${qs}` : "/api/dashboard/stats";
  };

  const statsUrl = buildStatsUrl();

  const { data: stats, isLoading } = useQuery<any>({
    queryKey: [statsUrl],
  });

  const handleDatePreset = (preset: DatePreset) => {
    setDatePreset(preset);
    if (preset !== "custom") {
      setDateRange(undefined);
      setCalendarOpen(false);
    }
  };

  const dateLabel = datePreset === "lifetime"
    ? "Lifetime"
    : datePreset === "month"
      ? "This Month"
      : dateRange?.from
        ? dateRange.to
          ? `${format(dateRange.from, "dd MMM")} - ${format(dateRange.to, "dd MMM yyyy")}`
          : format(dateRange.from, "dd MMM yyyy")
        : "Pick dates";

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}><CardContent className="p-5"><Skeleton className="h-20 w-full" /></CardContent></Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <Card key={i}><CardContent className="p-5"><Skeleton className="h-64 w-full" /></CardContent></Card>
          ))}
        </div>
      </div>
    );
  }

  const revenueData = stats?.revenueChart || [];
  const usageBreakdown = stats?.usageBreakdown || [];
  const paymentStatusData = stats?.paymentStatus || [];
  const dailyUsage = stats?.dailyUsage || [];
  const selectedCountryName = selectedCountry === "all"
    ? "All Countries"
    : countries?.find((c) => c.code === selectedCountry)?.name || selectedCountry;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-dashboard-title">
            {isImpersonating ? "Partner Dashboard" : user?.role === "admin" ? "Admin Dashboard" : user?.role === "partner" ? "Partner Dashboard" : "My Dashboard"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isImpersonating
              ? `Viewing as ${(user as any).impersonatedPartnerName}. Partner-scoped data below.`
              : `Welcome back, ${user?.firstName}. ${selectedCountry === "all" ? "Here's your global overview." : `Viewing ${selectedCountryName} data.`}`
            }
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user?.role === "admin" && !isImpersonating && (
            <Select value={selectedCountry} onValueChange={setSelectedCountry}>
              <SelectTrigger className="w-48" data-testid="select-country-filter">
                <div className="flex items-center gap-2">
                  {selectedCountry === "all" ? (
                    <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
                  ) : (
                    <CountryFlag code={selectedCountry} className="text-sm shrink-0" />
                  )}
                  <SelectValue placeholder="All Countries" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" data-testid="option-country-all">
                  <div className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>All Countries</span>
                  </div>
                </SelectItem>
                {(countries || []).map((c) => (
                  <SelectItem key={c.code} value={c.code} data-testid={`option-country-${c.code}`}>
                    <div className="flex items-center gap-2">
                      <CountryFlag code={c.code} className="text-sm" />
                      <span>{c.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {user?.role === "admin" && (
            <div className="flex items-center gap-1">
              <Button
                variant={datePreset === "lifetime" ? "default" : "outline"}
                onClick={() => handleDatePreset("lifetime")}
                data-testid="button-date-lifetime"
              >
                Lifetime
              </Button>
              <Button
                variant={datePreset === "month" ? "default" : "outline"}
                onClick={() => handleDatePreset("month")}
                data-testid="button-date-month"
              >
                This Month
              </Button>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant={datePreset === "custom" ? "default" : "outline"}
                    onClick={() => { if (datePreset !== "custom") handleDatePreset("custom"); }}
                    data-testid="button-date-custom"
                  >
                    <CalendarIcon className="h-3.5 w-3.5 mr-1.5" />
                    {datePreset === "custom" ? dateLabel : "Custom"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="range"
                    selected={dateRange}
                    onSelect={(range) => {
                      setDateRange(range);
                      setDatePreset("custom");
                      if (range?.from && range?.to) {
                        setCalendarOpen(false);
                      }
                    }}
                    numberOfMonths={2}
                    disabled={{ after: new Date() }}
                    data-testid="calendar-date-picker"
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Customers"
          value={stats?.totalCustomers?.toLocaleString() || "0"}
          subtitle={`${stats?.activeCustomers || 0} active`}
          icon={Users}
          trend="up"
          trendValue="+12%"
        />
        <StatCard
          title="Revenue (MTD)"
          value={`${stats?.currencySymbol || "\u00a3"}${(stats?.monthlyRevenue || 0).toLocaleString()}`}
          subtitle="This month"
          icon={CreditCard}
          trend="up"
          trendValue="+8.5%"
        />
        <StatCard
          title="Total Usage Cost"
          value={`${stats?.currencySymbol || "\u00a3"}${(stats?.totalUsageCost || 0).toLocaleString()}`}
          subtitle="Network cost"
          icon={Activity}
          trend="down"
          trendValue="-3%"
        />
        <StatCard
          title="Active SIMs"
          value={stats?.activeSims?.toLocaleString() || "0"}
          subtitle={`${stats?.pendingKyc || 0} pending KYC`}
          icon={Smartphone}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <StatCard
          title="Profit Margin"
          value={`${stats?.profitMargin || 0}%`}
          subtitle="Revenue - Cost"
          icon={TrendingUp}
          trend="up"
          trendValue="+2.1%"
        />
        <StatCard
          title="Avg Revenue/User"
          value={`${stats?.currencySymbol || "\u00a3"}${(stats?.arpu || 0).toFixed(2)}`}
          subtitle="ARPU"
          icon={BarChart3}
        />
        <StatCard
          title="Unpaid Invoices"
          value={stats?.unpaidInvoices?.toLocaleString() || "0"}
          subtitle={`${stats?.currencySymbol || "\u00a3"}${(stats?.unpaidAmount || 0).toLocaleString()} outstanding`}
          icon={AlertTriangle}
        />
        <StatCard
          title="Reconciled"
          value={`${stats?.reconciliationRate || 0}%`}
          subtitle={`${stats?.reconciledPayments || 0} of ${stats?.totalPayments || 0}`}
          icon={CheckCircle2}
        />
      </div>

      <Card data-testid="card-inventory">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2 p-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">SIM Inventory</h3>
            <p className="text-xs text-muted-foreground">Stock availability</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
            <Package className="h-4 w-4 text-primary" />
          </div>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 p-3 border rounded-md" data-testid="inventory-esim">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-chart-1/10 shrink-0">
                <Wifi className="h-4 w-4 text-chart-1" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-foreground">eSIM</span>
                  <Badge variant="secondary" className="text-[10px]">Digital</Badge>
                </div>
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">Available</span>
                    <span className="text-sm font-bold text-chart-2" data-testid="text-esim-available">{(stats?.inventory?.eSIM?.available || 0).toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-muted rounded-sm h-1.5">
                    <div
                      className="bg-chart-2 h-1.5 rounded-sm transition-all"
                      style={{ width: `${stats?.inventory?.eSIM?.total ? Math.round(((stats.inventory.eSIM.available || 0) / stats.inventory.eSIM.total) * 100) : 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground">Total: {(stats?.inventory?.eSIM?.total || 0).toLocaleString()}</span>
                    <span className="text-xs text-muted-foreground">Allocated: {(stats?.inventory?.eSIM?.allocated || 0).toLocaleString()}</span>
                    <span className="text-xs text-muted-foreground">Damaged: {(stats?.inventory?.eSIM?.damaged || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 border rounded-md" data-testid="inventory-psim">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-chart-4/10 shrink-0">
                <ScanLine className="h-4 w-4 text-chart-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-foreground">pSIM</span>
                  <Badge variant="secondary" className="text-[10px]">Physical</Badge>
                </div>
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">Available</span>
                    <span className="text-sm font-bold text-chart-2" data-testid="text-psim-available">{(stats?.inventory?.pSIM?.available || 0).toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-muted rounded-sm h-1.5">
                    <div
                      className="bg-chart-2 h-1.5 rounded-sm transition-all"
                      style={{ width: `${stats?.inventory?.pSIM?.total ? Math.round(((stats.inventory.pSIM.available || 0) / stats.inventory.pSIM.total) * 100) : 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground">Total: {(stats?.inventory?.pSIM?.total || 0).toLocaleString()}</span>
                    <span className="text-xs text-muted-foreground">Allocated: {(stats?.inventory?.pSIM?.allocated || 0).toLocaleString()}</span>
                    <span className="text-xs text-muted-foreground">Damaged: {(stats?.inventory?.pSIM?.damaged || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card data-testid="card-active-subs">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Active Subscriptions</span>
                <span className="text-2xl font-bold text-foreground">{stats?.orderAnalytics?.totalOrders?.toLocaleString() || "0"}</span>
                <span className="text-xs font-medium text-chart-2">{stats?.subscriptionRate || 0}% of Total Customers</span>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-chart-2/10">
                <ShoppingBag className="h-4 w-4 text-chart-2" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-conversion">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Conversion Rate</span>
                <span className="text-2xl font-bold text-foreground">
                  {stats?.totalCustomers > 0
                    ? `${Math.round(((stats?.orderAnalytics?.byStatus?.find((s: any) => s.name === "Completed")?.count || 0) / Math.max(stats?.orderAnalytics?.totalOrders, 1)) * 100)}%`
                    : "0%"}
                </span>
                <span className="text-xs font-medium text-chart-1">Completed Orders</span>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-chart-1/10">
                <TrendingUp className="h-4 w-4 text-chart-1" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-open-orders">
          <CardContent className="p-5">
            <div className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Open Orders</span>
                  <span className="text-2xl font-bold text-foreground">{stats?.openOrders || 0}</span>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-chart-4/10">
                  <ShoppingCart className="h-4 w-4 text-chart-4" />
                </div>
              </div>
              {(stats?.openOrdersSpark || []).length > 0 && (
                <div className="h-10">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.openOrdersSpark} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <Area type="monotone" dataKey="count" stroke="hsl(32, 98%, 48%)" fill="hsl(32, 98%, 48%)" fillOpacity={0.15} strokeWidth={1.5} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-blocked-orders">
          <CardContent className="p-5">
            <div className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Blocked Orders</span>
                  <span className="text-2xl font-bold text-foreground">{stats?.blockedOrders || 0}</span>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-destructive/10">
                  <Ban className="h-4 w-4 text-destructive" />
                </div>
              </div>
              {(stats?.blockedOrdersSpark || []).length > 0 && (
                <div className="h-10">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.blockedOrdersSpark} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <Area type="monotone" dataKey="count" stroke="hsl(0, 84%, 60%)" fill="hsl(0, 84%, 60%)" fillOpacity={0.15} strokeWidth={1.5} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-order-analytics">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2 p-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Order Analytics</h3>
            <p className="text-xs text-muted-foreground">{stats?.orderAnalytics?.totalOrders || 0} total orders</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
            <ShoppingCart className="h-4 w-4 text-primary" />
          </div>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="space-y-3" data-testid="order-by-plan-type">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">By Plan Type</h4>
              <div className="space-y-2">
                {(stats?.orderAnalytics?.byPlanType || []).map((item: any, i: number) => (
                  <div key={item.name} className="flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="text-sm text-foreground flex-1">{item.name}</span>
                    <span className="text-sm font-semibold text-foreground" data-testid={`text-plan-type-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3" data-testid="order-by-validity">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">By Plan Mode</h4>
              <div className="space-y-2">
                {(stats?.orderAnalytics?.byValidity || []).map((item: any, i: number) => (
                  <div key={item.name} className="flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS[(i + 2) % CHART_COLORS.length] }} />
                    <span className="text-sm text-foreground flex-1">{item.name}</span>
                    <span className="text-sm font-semibold text-foreground" data-testid={`text-validity-${item.name.toLowerCase()}`}>{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3" data-testid="order-porting">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Porting</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <ArrowRightLeft className="h-3.5 w-3.5 text-chart-1" />
                  <span className="text-sm text-foreground flex-1">Port-In</span>
                  <span className="text-sm font-semibold text-foreground" data-testid="text-port-in">{stats?.orderAnalytics?.porting?.portIn || 0}</span>
                </div>
                <div className="flex items-center gap-3">
                  <ArrowRightLeft className="h-3.5 w-3.5 text-chart-4" />
                  <span className="text-sm text-foreground flex-1">Port-Out</span>
                  <span className="text-sm font-semibold text-foreground" data-testid="text-port-out">{stats?.orderAnalytics?.porting?.portOut || 0}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-3.5 w-3.5 text-chart-2" />
                  <span className="text-sm text-foreground flex-1">New Lines</span>
                  <span className="text-sm font-semibold text-foreground" data-testid="text-new-lines">{stats?.orderAnalytics?.porting?.newLines || 0}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3" data-testid="order-by-status">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Order Status</h4>
              <div className="space-y-2">
                {(stats?.orderAnalytics?.byStatus || []).filter((item: any) => item.count > 0).map((item: any) => {
                  const statusColor = item.name === "Completed" ? "text-chart-2" : item.name === "Failed" ? "text-destructive" : item.name === "Processing" ? "text-chart-1" : item.name === "Cancelled" ? "text-muted-foreground" : "text-chart-4";
                  const StatusIcon = item.name === "Completed" ? CheckCircle2 : item.name === "Failed" ? AlertTriangle : Clock;
                  return (
                    <div key={item.name} className="flex items-center gap-3">
                      <StatusIcon className={`h-3.5 w-3.5 ${statusColor}`} />
                      <span className="text-sm text-foreground flex-1">{item.name}</span>
                      <span className="text-sm font-semibold text-foreground" data-testid={`text-order-${item.name.toLowerCase()}`}>{item.count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="card-order-summary">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2 p-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Order Summary</h3>
            <p className="text-xs text-muted-foreground">Source distribution, timeline, and pipeline funnel</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
            <BarChart3 className="h-4 w-4 text-primary" />
          </div>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div data-testid="order-by-source">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Orders by Source</h4>
              {(stats?.orderAnalytics?.bySource || []).length > 0 ? (
                <>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={(stats?.orderAnalytics?.bySource || []).filter((s: any) => s.count > 0)}
                          dataKey="count"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={35}
                          outerRadius={70}
                          paddingAngle={2}
                        >
                          {(stats?.orderAnalytics?.bySource || []).filter((s: any) => s.count > 0).map((_: any, index: number) => (
                            <Cell key={`source-cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            background: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "6px",
                            fontSize: "12px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-3 justify-center mt-2">
                    {(stats?.orderAnalytics?.bySource || []).filter((s: any) => s.count > 0).map((item: any, i: number) => (
                      <div key={item.code} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="text-xs text-muted-foreground">{item.name}</span>
                        <span className="text-xs font-medium text-foreground">({item.count})</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-8">No source data available</p>
              )}
            </div>

            <div data-testid="order-date-series">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Orders by Date</h4>
              {(stats?.orderAnalytics?.orderDateSeries || []).length > 0 ? (
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats?.orderAnalytics?.orderDateSeries || []} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                        tickFormatter={(val: string) => {
                          const d = new Date(val);
                          return `${d.getDate()}/${d.getMonth() + 1}`;
                        }}
                      />
                      <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "6px",
                          fontSize: "12px",
                        }}
                        labelFormatter={(val: string) => {
                          const d = new Date(val);
                          return format(d, "MMM d, yyyy");
                        }}
                      />
                      <Bar dataKey="count" name="Orders" fill="hsl(217, 91%, 48%)" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-8">No order timeline data</p>
              )}
            </div>

            <div data-testid="order-pipeline-funnel">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Pipeline Funnel</h4>
              {(stats?.orderAnalytics?.byPipeline || []).length > 0 ? (
                <div className="space-y-2">
                  {(() => {
                    const pipeline = stats?.orderAnalytics?.byPipeline || [];
                    const maxCount = Math.max(...pipeline.map((s: any) => s.count), 1);
                    return pipeline.map((stage: any, index: number) => {
                      const widthPercent = maxCount > 0 ? Math.max((stage.count / maxCount) * 100, 8) : 8;
                      return (
                        <div key={stage.id} className="space-y-1" data-testid={`funnel-stage-${stage.code}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-foreground">{stage.name}</span>
                            <span className="text-xs font-semibold text-foreground">{stage.count}</span>
                          </div>
                          <div className="w-full bg-muted rounded-sm overflow-hidden" style={{ height: "20px" }}>
                            <div
                              className="h-full rounded-sm transition-all duration-500"
                              style={{
                                width: `${widthPercent}%`,
                                backgroundColor: stage.color || CHART_COLORS[index % CHART_COLORS.length],
                                margin: "0 auto 0 0",
                              }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-8">No pipeline data available</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {user?.role === "admin" && !isImpersonating && selectedCountry === "all" && (
        <div className="flex items-center gap-3 p-3 border rounded-md bg-muted/30" data-testid="banner-federated">
          <Shield className="h-4 w-4 text-primary shrink-0" />
          <div className="flex-1">
            <span className="text-xs font-medium text-foreground">Federated Data Architecture</span>
            <span className="text-xs text-muted-foreground ml-1.5">
              Aggregated view from {(countries || []).filter(c => c.isActive).length} regional data centers. Each country's data resides on servers within its own jurisdiction.
            </span>
          </div>
          <div className="flex items-center gap-1">
            {(countries || []).filter(c => c.isActive).map((c) => (
              <Badge key={c.code} variant="secondary" className="text-[9px] gap-1">
                <Server className="h-2.5 w-2.5" />
                {c.code}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {user?.role === "admin" && !isImpersonating && selectedCountry !== "all" && (
        <div className="flex items-center gap-3 p-3 border rounded-md bg-muted/30" data-testid="banner-residency">
          <Shield className="h-4 w-4 text-primary shrink-0" />
          <div className="flex-1">
            <span className="text-xs font-medium text-foreground">Data Residency: {selectedCountryName}</span>
            <span className="text-xs text-muted-foreground ml-1.5">
              All data sourced from in-country servers. Customer records, CDRs, and billing data do not leave this jurisdiction.
            </span>
          </div>
          <Badge variant="secondary" className="text-[9px] gap-1">
            <Server className="h-2.5 w-2.5" />
            {selectedCountry}
          </Badge>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card data-testid="card-recent-activity">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2 p-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">My Recent Activity</h3>
              <p className="text-xs text-muted-foreground">Latest events across the platform</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
              <Clock className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="space-y-3">
              {(stats?.recentActivity || []).length > 0 ? (
                (stats.recentActivity as any[]).map((item: any, i: number) => {
                  const ActivityIcon = item.type === "payment" ? CreditCard
                    : item.type === "kyc" ? FileCheck
                    : item.type === "customer" ? UserPlus
                    : Activity;
                  const iconColor = item.type === "payment" ? "text-chart-2"
                    : item.type === "kyc" ? "text-chart-1"
                    : item.type === "customer" ? "text-chart-5"
                    : "text-muted-foreground";
                  return (
                    <div key={i} className="flex items-start gap-3" data-testid={`activity-item-${i}`}>
                      <div className="relative mt-0.5">
                        <div className={`flex h-7 w-7 items-center justify-center rounded-full bg-muted`}>
                          <ActivityIcon className={`h-3.5 w-3.5 ${iconColor}`} />
                        </div>
                        {i < (stats.recentActivity as any[]).length - 1 && (
                          <div className="absolute left-1/2 top-7 -translate-x-1/2 w-px h-3 bg-border" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground leading-snug">{item.message}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{item.time}</p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-muted-foreground text-center py-4">No recent activity</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-top-plans">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2 p-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Top 5 Selling Plans</h3>
              <p className="text-xs text-muted-foreground">By order volume</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
              <Smartphone className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            {(stats?.topSellingPlans || []).length > 0 ? (
              <div className="space-y-0">
                <div className="grid grid-cols-12 gap-2 pb-2 border-b">
                  <span className="col-span-4 text-xs font-medium text-muted-foreground">Plan</span>
                  <span className="col-span-3 text-xs font-medium text-muted-foreground text-right">Revenue</span>
                  <span className="col-span-2 text-xs font-medium text-muted-foreground text-right">Orders</span>
                  <span className="col-span-3 text-xs font-medium text-muted-foreground text-right">Performance</span>
                </div>
                {(stats.topSellingPlans as any[]).map((plan: any, i: number) => (
                  <div key={i} className="grid grid-cols-12 gap-2 py-2.5 border-b last:border-b-0 items-center" data-testid={`top-plan-${i}`}>
                    <div className="col-span-4 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{plan.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{plan.type}</p>
                    </div>
                    <span className="col-span-3 text-sm text-foreground text-right">{stats?.currencySymbol || "\u00a3"}{plan.revenue.toLocaleString()}</span>
                    <span className="col-span-2 text-sm font-semibold text-foreground text-right">{plan.orders}</span>
                    <div className="col-span-3 flex items-center justify-end gap-1.5">
                      <TrendingUp className="h-3 w-3 text-chart-2" />
                      <span className="text-sm font-medium text-chart-2">{plan.performance}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground text-center py-4">No plan data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2 p-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Revenue vs Cost</h3>
              <p className="text-xs text-muted-foreground">Monthly comparison</p>
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="revenue" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} name="Revenue" />
                  <Bar dataKey="cost" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} name="Cost" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2 p-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Daily Usage Trend</h3>
              <p className="text-xs text-muted-foreground">Last 7 days</p>
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyUsage}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                  <Area type="monotone" dataKey="data" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.1} name="Data (MB)" />
                  <Area type="monotone" dataKey="voice" stroke={CHART_COLORS[1]} fill={CHART_COLORS[1]} fillOpacity={0.1} name="Voice (min)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="p-5 pb-2">
            <h3 className="text-sm font-semibold text-foreground">Usage Breakdown</h3>
            <p className="text-xs text-muted-foreground">By category</p>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={usageBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    innerRadius={40}
                    paddingAngle={2}
                  >
                    {usageBreakdown.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-3 justify-center">
              {usageBreakdown.map((item: any, i: number) => (
                <div key={item.name} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                  <span className="text-xs text-muted-foreground">{item.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-5 pb-2">
            <h3 className="text-sm font-semibold text-foreground">Payment Status</h3>
            <p className="text-xs text-muted-foreground">Current breakdown</p>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="space-y-3 mt-2">
              {paymentStatusData.map((item: any, i: number) => (
                <div key={item.name} className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                  <span className="text-sm text-foreground flex-1">{item.name}</span>
                  <span className="text-sm font-semibold text-foreground">{item.count}</span>
                  <Badge variant="secondary" className="text-[10px]">{item.percentage}%</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-5 pb-2">
            <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
            <p className="text-xs text-muted-foreground">Latest events</p>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="space-y-3 mt-2">
              {(stats?.recentActivity || []).map((item: any, i: number) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {item.type === "payment" ? <CreditCard className="h-3.5 w-3.5 text-chart-2" /> :
                     item.type === "kyc" ? <CheckCircle2 className="h-3.5 w-3.5 text-chart-1" /> :
                     item.type === "alert" ? <AlertTriangle className="h-3.5 w-3.5 text-chart-4" /> :
                     <Clock className="h-3.5 w-3.5 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">{item.message}</p>
                    <p className="text-xs text-muted-foreground">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
