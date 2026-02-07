import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Globe, Plus, Settings, Users, CreditCard, Smartphone, Building2, ArrowRight, Power, Rocket, Shield, Server, Plane } from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

interface CountrySummary {
  id: string;
  code: string;
  name: string;
  currency: string;
  currencySymbol: string;
  taxEngine: string | null;
  taxRate: string;
  dataRegion: string | null;
  dataCenter: string | null;
  complianceFramework: string | null;
  domain: string | null;
  brandColor: string | null;
  qrInitials: string | null;
  qrInitialsColor: string | null;
  isActive: boolean;
  customerCount: number;
  partnerCount: number;
  planCount: number;
  revenue: number;
}

export default function CountriesPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    code: "", name: "", currency: "GBP", currencySymbol: "£",
    taxEngine: "", taxRate: "0", domain: "", brandColor: "#3b82f6", qrInitials: "", qrInitialsColor: "#ffffff",
  });

  const { data: countries, isLoading } = useQuery<CountrySummary[]>({
    queryKey: ["/api/countries/summary"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/countries", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/countries/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/countries"] });
      setDialogOpen(false);
      setForm({ code: "", name: "", currency: "GBP", currencySymbol: "£", taxEngine: "", taxRate: "0", domain: "", brandColor: "#3b82f6", qrInitials: "", qrInitialsColor: "#ffffff" });
      toast({ title: "Country added successfully" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await apiRequest("PATCH", `/api/countries/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/countries/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/countries"] });
      toast({ title: "Country status updated" });
    },
  });

  const launched = (countries || []).filter((c) => c.isActive);
  const notLaunched = (countries || []).filter((c) => !c.isActive);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-countries-title">Country Launcher</h1>
          <p className="text-sm text-muted-foreground">Launch and manage your MVNO platform across countries</p>
        </div>
        <Button onClick={() => setDialogOpen(true)} data-testid="button-add-country">
          <Plus className="h-4 w-4 mr-2" /> Add Country
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-64 w-full" />)}
        </div>
      ) : (countries || []).length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Globe className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Countries Configured</h3>
            <p className="text-sm text-muted-foreground mb-4 text-center max-w-md">
              Add your first country to start deploying the MVNO platform. Each country gets its own dashboard, plans, and configuration.
            </p>
            <Button onClick={() => setDialogOpen(true)} data-testid="button-add-first-country">
              <Rocket className="h-4 w-4 mr-2" /> Launch First Country
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {launched.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide" data-testid="text-active-section">Active Markets</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {launched.map((country) => (
                  <CountryCard
                    key={country.id}
                    country={country}
                    onConfigure={() => setLocation(`/country/${country.code}`)}
                    onToggle={() => toggleMutation.mutate({ id: country.id, isActive: false })}
                  />
                ))}
              </div>
            </div>
          )}

          {notLaunched.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide" data-testid="text-inactive-section">Ready to Launch</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {notLaunched.map((country) => (
                  <CountryCard
                    key={country.id}
                    country={country}
                    onConfigure={() => setLocation(`/country/${country.code}`)}
                    onToggle={() => toggleMutation.mutate({ id: country.id, isActive: true })}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <Card>
        <CardHeader className="p-5 pb-2">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Data Residency Architecture</h3>
          </div>
          <p className="text-xs text-muted-foreground">Each country's data is stored on servers within that country's jurisdiction to comply with telecom regulations</p>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="space-y-3 mt-2">
            <div className="flex items-start gap-3 p-3 border rounded-md">
              <Server className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Federated Data Model</p>
                <p className="text-xs text-muted-foreground">Customer records, CDRs, billing data, and KYC documents are stored in regional data centers. The admin dashboard acts as an aggregation layer, querying each country's API independently and combining results for the global view. No raw customer data crosses geographic boundaries.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {(countries || []).filter(c => c.dataCenter).map((c) => (
                <div key={c.code} className="flex items-center gap-2 p-2.5 border rounded-md" data-testid={`residency-${c.code}`}>
                  <Server className="h-3 w-3 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{c.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{c.dataCenter}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">{c.dataRegion}</p>
                  </div>
                  <Badge variant={c.isActive ? "default" : "secondary"} className="text-[9px] shrink-0">
                    {c.isActive ? "Live" : "Standby"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-5 pb-2">
          <h3 className="text-sm font-semibold text-foreground">Tax Engine Integrations</h3>
          <p className="text-xs text-muted-foreground">Available tax calculation providers per country</p>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
            <div className="flex items-center gap-4 p-4 border rounded-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                <Settings className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">CeraTax</p>
                <p className="text-xs text-muted-foreground">Automated global tax compliance</p>
              </div>
              <Badge variant="outline">Ready</Badge>
            </div>
            <div className="flex items-center gap-4 p-4 border rounded-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                <Settings className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Xero</p>
                <p className="text-xs text-muted-foreground">UK & Australia accounting</p>
              </div>
              <Badge variant="outline">Ready</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add New Country</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Country Code</Label>
                <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="GB" maxLength={3} data-testid="input-country-code" />
              </div>
              <div className="space-y-2">
                <Label>Country Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="United Kingdom" data-testid="input-country-name" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Currency</Label>
                <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} placeholder="GBP" data-testid="input-country-currency" />
              </div>
              <div className="space-y-2">
                <Label>Currency Symbol</Label>
                <Input value={form.currencySymbol} onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })} placeholder="£" data-testid="input-country-symbol" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tax Rate (%)</Label>
                <Input type="number" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: e.target.value })} data-testid="input-country-tax" />
              </div>
              <div className="space-y-2">
                <Label>Tax Engine</Label>
                <Select value={form.taxEngine} onValueChange={(v) => setForm({ ...form, taxEngine: v })}>
                  <SelectTrigger data-testid="select-country-tax-engine"><SelectValue placeholder="None" /></SelectTrigger>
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
              <Input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="e.g. mvno.co.uk" data-testid="input-country-domain" />
            </div>
            <div className="space-y-2">
              <Label>QR / Brand Color</Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={form.brandColor || "#3b82f6"}
                  onChange={(e) => setForm({ ...form, brandColor: e.target.value })}
                  className="h-9 w-12 rounded-md border cursor-pointer"
                  data-testid="input-country-brand-color"
                />
                <Input value={form.brandColor} onChange={(e) => setForm({ ...form, brandColor: e.target.value })} placeholder="#3b82f6" className="flex-1 font-mono" data-testid="input-country-brand-color-hex" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>QR Initials</Label>
              <Input value={form.qrInitials} onChange={(e) => setForm({ ...form, qrInitials: e.target.value })} placeholder="e.g. UK, AU, USA, Travel" data-testid="input-country-qr-initials" />
            </div>
            <div className="space-y-2">
              <Label>QR Initials Color</Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={form.qrInitialsColor || "#ffffff"}
                  onChange={(e) => setForm({ ...form, qrInitialsColor: e.target.value })}
                  className="h-9 w-12 rounded-md border cursor-pointer"
                  data-testid="input-country-qr-initials-color"
                />
                <Input value={form.qrInitialsColor} onChange={(e) => setForm({ ...form, qrInitialsColor: e.target.value })} placeholder="#ffffff" className="flex-1 font-mono" data-testid="input-country-qr-initials-color-hex" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending} data-testid="button-save-country">
              Add Country
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CountryCard({ country, onConfigure, onToggle }: {
  country: CountrySummary;
  onConfigure: () => void;
  onToggle: () => void;
}) {
  return (
    <Card className="hover-elevate" data-testid={`card-country-${country.code}`}>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10" data-testid={`icon-country-${country.code}`}>
              {country.code === "GL" ? <Plane className="h-5 w-5 text-primary" /> : <Globe className="h-5 w-5 text-primary" />}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">{country.name}</h3>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-[10px] font-mono">{country.code === "GL" ? "Global" : country.code}</Badge>
                <span className="text-xs text-muted-foreground">{country.currency} ({country.currencySymbol})</span>
              </div>
            </div>
          </div>
          <Badge
            variant={country.isActive ? "default" : "secondary"}
            className="text-[10px]"
            data-testid={`badge-status-${country.code}`}
          >
            {country.isActive ? "Live" : "Inactive"}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Customers</span>
            <span className="text-xs font-semibold text-foreground ml-auto" data-testid={`text-customers-${country.code}`}>{country.customerCount}</span>
          </div>
          <div className="flex items-center gap-2">
            <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Revenue</span>
            <span className="text-xs font-semibold text-foreground ml-auto" data-testid={`text-revenue-${country.code}`}>{country.currencySymbol}{country.revenue.toFixed(2)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Smartphone className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Plans</span>
            <span className="text-xs font-semibold text-foreground ml-auto" data-testid={`text-plans-${country.code}`}>{country.planCount}</span>
          </div>
          <div className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Partners</span>
            <span className="text-xs font-semibold text-foreground ml-auto" data-testid={`text-partners-${country.code}`}>{country.partnerCount}</span>
          </div>
        </div>

        {country.taxEngine && (
          <div className="flex items-center gap-2">
            <Settings className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Tax: {country.taxEngine} ({country.taxRate}%)</span>
          </div>
        )}

        {country.domain && (
          <div className="flex items-center gap-2">
            <Globe className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground font-mono" data-testid={`text-domain-${country.code}`}>{country.domain}</span>
            {country.brandColor && <div className="h-3 w-3 rounded-sm border ml-auto" style={{ backgroundColor: country.brandColor }} />}
          </div>
        )}

        {country.dataCenter && (
          <div className="flex items-center gap-2">
            <Server className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground" data-testid={`text-datacenter-${country.code}`}>{country.dataCenter}</span>
            <Badge variant="secondary" className="text-[9px] ml-auto">
              <Shield className="h-2.5 w-2.5 mr-1" />
              {country.code === "GL" ? "Multi-Region" : "In-Country"}
            </Badge>
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={onToggle}
            data-testid={`button-toggle-${country.code}`}
          >
            <Power className="h-3 w-3 mr-1" />
            {country.isActive ? "Deactivate" : "Launch"}
          </Button>
          <Button
            size="sm"
            className="flex-1"
            onClick={onConfigure}
            data-testid={`button-configure-${country.code}`}
          >
            <ArrowRight className="h-3 w-3 mr-1" />
            Configure
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
