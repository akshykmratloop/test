import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation, Link } from "wouter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  ArrowLeft, Users, CreditCard, Activity, TrendingUp, Smartphone,
  Building2, FileCheck, Settings, Globe, BarChart3, CheckCircle2, Power,
  Shield, Server, MapPin, Plane
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from "recharts";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const CHART_COLORS = [
  "hsl(217, 91%, 48%)",
  "hsl(142, 76%, 36%)",
  "hsl(262, 83%, 48%)",
  "hsl(32, 98%, 48%)",
  "hsl(340, 82%, 52%)",
];

function StatCard({ title, value, subtitle, icon: Icon }: {
  title: string; value: string; subtitle?: string; icon: any;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</span>
            <span className="text-xl font-bold text-foreground">{value}</span>
            {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
            <Icon className="h-4 w-4 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function CountryDashboardPage() {
  const [, params] = useRoute("/country/:code");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const countryCode = params?.code?.toUpperCase() || "";
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ taxEngine: "", taxRate: "", currency: "", currencySymbol: "", domain: "", brandColor: "", qrInitials: "", qrInitialsColor: "#ffffff" });

  const { data: stats, isLoading } = useQuery<any>({
    queryKey: ["/api/dashboard/stats", countryCode],
    enabled: !!countryCode,
  });

  const { data: countryData } = useQuery<any>({
    queryKey: ["/api/countries", countryCode],
    enabled: !!countryCode,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!countryData?.id) throw new Error("Country data not loaded");
      await apiRequest("PATCH", `/api/countries/${countryData.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/countries", countryCode] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats", countryCode] });
      queryClient.invalidateQueries({ queryKey: ["/api/countries/summary"] });
      setEditOpen(false);
      toast({ title: "Country settings updated" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (isActive: boolean) => {
      if (!countryData?.id) throw new Error("Country data not loaded");
      await apiRequest("PATCH", `/api/countries/${countryData.id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/countries", countryCode] });
      queryClient.invalidateQueries({ queryKey: ["/api/countries/summary"] });
      toast({ title: "Country status updated" });
    },
  });

  if (isLoading || !stats) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const country = stats.country;
  const cs = country.currencySymbol || "$";

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/countries")} data-testid="button-back-countries">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10" data-testid="icon-country">
            {countryCode === "GL" ? <Plane className="h-5 w-5 text-primary" /> : <Globe className="h-5 w-5 text-primary" />}
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground" data-testid="text-country-name">{country.name}</h1>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-[10px] font-mono">{countryCode}</Badge>
              <span className="text-xs text-muted-foreground">{country.currency} ({cs})</span>
              {countryData && (
                <Badge
                  variant={countryData.isActive ? "default" : "destructive"}
                  className="text-[10px]"
                  data-testid="badge-country-status"
                >
                  {countryData.isActive ? "Live" : "Inactive"}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {countryData && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => toggleMutation.mutate(!countryData.isActive)}
              disabled={toggleMutation.isPending}
              data-testid="button-toggle-status"
            >
              <Power className="h-3 w-3 mr-1" />
              {countryData.isActive ? "Deactivate" : "Launch"}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={!countryData}
            onClick={() => {
              if (countryData) {
                setEditForm({
                  taxEngine: countryData.taxEngine || "",
                  taxRate: String(countryData.taxRate || "0"),
                  currency: countryData.currency,
                  currencySymbol: countryData.currencySymbol,
                  domain: countryData.domain || "",
                  brandColor: countryData.brandColor || "",
                  qrInitials: countryData.qrInitials || "",
                  qrInitialsColor: countryData.qrInitialsColor || "#ffffff",
                });
              }
              setEditOpen(true);
            }}
            data-testid="button-edit-settings"
          >
            <Settings className="h-3 w-3 mr-1" />
            Settings
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Customers" value={String(stats.totalCustomers)} subtitle={`${stats.activeCustomers} active`} icon={Users} />
        <StatCard title="Revenue" value={`${cs}${stats.monthlyRevenue.toFixed(2)}`} subtitle={`ARPU ${cs}${stats.arpu.toFixed(2)}`} icon={CreditCard} />
        <StatCard title="Partners" value={String(stats.totalPartners)} icon={Building2} />
        <StatCard title="Plans" value={String(stats.totalPlans)} subtitle={`${stats.activeSims} active SIMs`} icon={Smartphone} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Usage Cost" value={`${cs}${stats.totalUsageCost.toFixed(2)}`} icon={Activity} />
        <StatCard title="Profit Margin" value={`${stats.profitMargin}%`} icon={TrendingUp} />
        <StatCard title="Pending KYC" value={String(stats.pendingKyc)} icon={FileCheck} />
        <StatCard title="Reconciliation" value={`${stats.reconciliationRate}%`} subtitle={`${stats.reconciledPayments}/${stats.totalPayments}`} icon={CheckCircle2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="p-4 pb-2">
            <h3 className="text-sm font-semibold text-foreground">Revenue vs Cost</h3>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.revenueChart}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                  <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Bar dataKey="revenue" fill={CHART_COLORS[0]} radius={[3, 3, 0, 0]} name="Revenue" />
                  <Bar dataKey="cost" fill={CHART_COLORS[1]} radius={[3, 3, 0, 0]} name="Cost" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <h3 className="text-sm font-semibold text-foreground">Daily Usage</h3>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.dailyUsage}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                  <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Area type="monotone" dataKey="data" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.15} name="Data (MB)" />
                  <Area type="monotone" dataKey="voice" stroke={CHART_COLORS[2]} fill={CHART_COLORS[2]} fillOpacity={0.15} name="Voice (min)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="p-4 pb-2">
          <h3 className="text-sm font-semibold text-foreground">Country Configuration</h3>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <span className="text-xs text-muted-foreground">Currency</span>
              <p className="text-sm font-medium text-foreground" data-testid="text-config-currency">{country.currency} ({cs})</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Tax Engine</span>
              <p className="text-sm font-medium text-foreground" data-testid="text-config-tax-engine">{country.taxEngine || "None"}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Tax Rate</span>
              <p className="text-sm font-medium text-foreground" data-testid="text-config-tax-rate">{country.taxRate}%</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Domain</span>
              <p className="text-sm font-medium text-foreground font-mono" data-testid="text-config-domain">{countryData?.domain || "Not set"}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">QR / Brand Color</span>
              <div className="flex items-center gap-2">
                {countryData?.brandColor && <div className="h-4 w-4 rounded-sm border" style={{ backgroundColor: countryData.brandColor }} />}
                <p className="text-sm font-medium text-foreground font-mono" data-testid="text-config-brand-color">{countryData?.brandColor || "Not set"}</p>
              </div>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">QR Initials</span>
              <div className="flex items-center gap-2">
                {countryData?.qrInitials && (
                  <span className="text-sm font-bold" style={{ color: countryData.qrInitialsColor || "#000" }} data-testid="text-config-qr-initials-preview">{countryData.qrInitials}</span>
                )}
                <p className="text-sm font-medium text-foreground font-mono" data-testid="text-config-qr-initials">{countryData?.qrInitials || "Not set"}</p>
              </div>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Status</span>
              <p className="text-sm font-medium text-foreground">{countryData?.isActive ? "Active" : "Inactive"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Data Residency & Compliance</h3>
          </div>
          <p className="text-xs text-muted-foreground">{countryCode === "GL" ? "Global Travel SIM data is distributed across regional data centers with roaming partner agreements" : `All customer data for ${country.name} is stored in-country per telecom regulations`}</p>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-start gap-3 p-3 border rounded-md">
              <Server className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <span className="text-xs text-muted-foreground">Data Center</span>
                <p className="text-sm font-medium text-foreground" data-testid="text-data-center">{countryData?.dataCenter || "Not configured"}</p>
                <p className="text-xs text-muted-foreground font-mono" data-testid="text-data-region">{countryData?.dataRegion || "N/A"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 border rounded-md">
              <Shield className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <span className="text-xs text-muted-foreground">Compliance Framework</span>
                <p className="text-sm font-medium text-foreground" data-testid="text-compliance">{countryData?.complianceFramework || "Not configured"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 border rounded-md">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <span className="text-xs text-muted-foreground">Data Sovereignty</span>
                <p className="text-sm font-medium text-foreground">{countryCode === "GL" ? "Multi-Region" : "In-Country"}</p>
                <p className="text-xs text-muted-foreground">{countryCode === "GL" ? "Usage data routed to nearest regional PoP, billing via primary hub" : "CDR, billing, KYC data stored locally"}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-4 pb-2">
          <h3 className="text-sm font-semibold text-foreground">Quick Links</h3>
          <p className="text-xs text-muted-foreground">Manage {country.name} resources</p>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Link href="/customers">
              <div className="flex items-center gap-3 p-3 border rounded-md hover-elevate cursor-pointer" data-testid="link-customers">
                <Users className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">Customers</p>
                  <p className="text-xs text-muted-foreground">{stats.totalCustomers} total</p>
                </div>
              </div>
            </Link>
            <Link href="/partners">
              <div className="flex items-center gap-3 p-3 border rounded-md hover-elevate cursor-pointer" data-testid="link-partners">
                <Building2 className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">Partners</p>
                  <p className="text-xs text-muted-foreground">{stats.totalPartners} total</p>
                </div>
              </div>
            </Link>
            <Link href="/plans">
              <div className="flex items-center gap-3 p-3 border rounded-md hover-elevate cursor-pointer" data-testid="link-plans">
                <Smartphone className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">Plans</p>
                  <p className="text-xs text-muted-foreground">{stats.totalPlans} active</p>
                </div>
              </div>
            </Link>
            <Link href="/reports">
              <div className="flex items-center gap-3 p-3 border rounded-md hover-elevate cursor-pointer" data-testid="link-reports">
                <BarChart3 className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">Reports</p>
                  <p className="text-xs text-muted-foreground">View analytics</p>
                </div>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Country Settings - {country.name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Currency</Label>
                <Input value={editForm.currency} onChange={(e) => setEditForm({ ...editForm, currency: e.target.value.toUpperCase() })} data-testid="input-edit-currency" />
              </div>
              <div className="space-y-2">
                <Label>Currency Symbol</Label>
                <Input value={editForm.currencySymbol} onChange={(e) => setEditForm({ ...editForm, currencySymbol: e.target.value })} data-testid="input-edit-symbol" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tax Rate (%)</Label>
                <Input type="number" value={editForm.taxRate} onChange={(e) => setEditForm({ ...editForm, taxRate: e.target.value })} data-testid="input-edit-tax-rate" />
              </div>
              <div className="space-y-2">
                <Label>Tax Engine</Label>
                <Select value={editForm.taxEngine} onValueChange={(v) => setEditForm({ ...editForm, taxEngine: v })}>
                  <SelectTrigger data-testid="select-edit-tax-engine"><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="ceratax">CeraTax</SelectItem>
                    <SelectItem value="xero">Xero</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Domain</Label>
              <Input value={editForm.domain} onChange={(e) => setEditForm({ ...editForm, domain: e.target.value })} placeholder="e.g. mvno.co.uk" data-testid="input-edit-domain" />
              <p className="text-xs text-muted-foreground">Country-specific domain used for affiliate and product links</p>
            </div>
            <div className="space-y-2">
              <Label>QR / Brand Color</Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={editForm.brandColor || "#3b82f6"}
                  onChange={(e) => setEditForm({ ...editForm, brandColor: e.target.value })}
                  className="h-9 w-12 rounded-md border cursor-pointer"
                  data-testid="input-edit-brand-color"
                />
                <Input value={editForm.brandColor} onChange={(e) => setEditForm({ ...editForm, brandColor: e.target.value })} placeholder="#3b82f6" className="flex-1 font-mono" data-testid="input-edit-brand-color-hex" />
              </div>
              <p className="text-xs text-muted-foreground">Universal color used for QR codes and partner branding in this market</p>
            </div>
            <div className="space-y-2">
              <Label>QR Initials</Label>
              <Input value={editForm.qrInitials} onChange={(e) => setEditForm({ ...editForm, qrInitials: e.target.value })} placeholder="e.g. UK, AU, USA, Travel" data-testid="input-edit-qr-initials" />
              <p className="text-xs text-muted-foreground">Text shown at the centre of QR codes for this country (e.g. UK, AU, USA, Travel)</p>
            </div>
            <div className="space-y-2">
              <Label>QR Initials Color</Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={editForm.qrInitialsColor || "#ffffff"}
                  onChange={(e) => setEditForm({ ...editForm, qrInitialsColor: e.target.value })}
                  className="h-9 w-12 rounded-md border cursor-pointer"
                  data-testid="input-edit-qr-initials-color"
                />
                <Input value={editForm.qrInitialsColor} onChange={(e) => setEditForm({ ...editForm, qrInitialsColor: e.target.value })} placeholder="#ffffff" className="flex-1 font-mono" data-testid="input-edit-qr-initials-color-hex" />
              </div>
              <p className="text-xs text-muted-foreground">Color of the initials text displayed at the centre of QR codes</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button
              onClick={() => updateMutation.mutate(editForm)}
              disabled={updateMutation.isPending || !countryData}
              data-testid="button-save-settings"
            >
              Save Settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
