import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  Smartphone, Wifi, Phone, MessageSquare, Globe2, Check, Plus, Pencil, Trash2,
  Zap, Clock, RefreshCw, Signal, Router, Shield, MapPin, AlertTriangle, DollarSign,
  Package, ArrowUpDown, Layers
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import type { Plan } from "@shared/schema";

function formatData(mb: number) {
  if (mb === 0) return "0";
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} GB` : `${mb} MB`;
}

const PLAN_TYPE_CONFIG = {
  base: { label: "Base Plan", icon: Smartphone, color: "text-chart-1", description: "Standard monthly plans" },
  topup: { label: "Top Up", icon: Zap, color: "text-chart-2", description: "Add-on data/minutes packs" },
  roaming: { label: "Roaming", icon: Globe2, color: "text-chart-4", description: "International roaming plans" },
};

const CURRENCY_OPTIONS = [
  { value: "GBP", label: "GBP (\u00a3)", symbol: "\u00a3" },
  { value: "USD", label: "USD ($)", symbol: "$" },
  { value: "AUD", label: "AUD (A$)", symbol: "A$" },
  { value: "INR", label: "INR (\u20b9)", symbol: "\u20b9" },
  { value: "EUR", label: "EUR (\u20ac)", symbol: "\u20ac" },
];

const COUNTRY_OPTIONS = [
  { value: "GB", label: "United Kingdom" },
  { value: "AU", label: "Australia" },
  { value: "US", label: "United States" },
  { value: "IN", label: "India" },
  { value: "GL", label: "Global Travel SIM" },
];

const NETWORK_OPTIONS = ["3G", "4G", "4G/5G", "5G", "5G Priority"];

const ROAMING_ZONE_OPTIONS = ["Europe", "North America", "South America", "Asia Pacific", "Middle East", "Africa", "Global"];

const FEATURE_OPTIONS = [
  "Voicemail", "Visual Voicemail", "WiFi Calling", "Call Waiting", "Call Forwarding",
  "HD Voice", "VoLTE", "5G Access", "Priority Support", "Hotspot Tethering",
  "Travel eSIM", "Stackable", "No Expiry Override", "Number Porting",
  "Multi-SIM Support", "Family Sharing", "Data Rollover", "Spam Filter",
];

function getCurrencySymbol(currency: string | null) {
  return CURRENCY_OPTIONS.find(c => c.value === currency)?.symbol || "\u00a3";
}

const emptyPlanForm = {
  name: "", description: "", planType: "base" as "base" | "topup" | "roaming",
  monthlyPrice: "", dataLimitMb: 0, voiceMinutes: 0, smsLimit: 0, intlMinutes: 0,
  dataRatePerMb: "0.01", voiceRatePerMin: "0.02", smsRate: "0.01", intlRatePerMin: "0.15",
  costPerUser: "5.00", validityDays: 30, autoRenew: true, setupFee: "0.00",
  throttleSpeedMbps: "", hotspotAllowed: true, carrierNetwork: "4G/5G",
  roamingZones: [] as string[], fupPolicy: "", features: [] as string[],
  countryCode: "GB", currency: "GBP", isActive: true,
};

export default function PlansPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdmin = user?.role === "admin";
  const [activeTab, setActiveTab] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyPlanForm);

  const { data: plans, isLoading: adminLoading } = useQuery<Plan[]>({
    queryKey: ["/api/plans/all"],
    enabled: isAdmin,
  });

  const { data: activePlans, isLoading: customerLoading } = useQuery<Plan[]>({
    queryKey: ["/api/plans"],
    enabled: !isAdmin,
  });

  const isLoading = isAdmin ? adminLoading : customerLoading;

  const { data: subscription } = useQuery<any>({
    queryKey: ["/api/subscriptions/my"],
    enabled: user?.role === "customer",
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/plans", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plans/all"] });
      queryClient.invalidateQueries({ queryKey: ["/api/plans"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "Plan created successfully" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/plans/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plans/all"] });
      queryClient.invalidateQueries({ queryKey: ["/api/plans"] });
      setDialogOpen(false);
      setEditingPlan(null);
      resetForm();
      toast({ title: "Plan updated successfully" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/plans/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plans/all"] });
      queryClient.invalidateQueries({ queryKey: ["/api/plans"] });
      setDeleteConfirmId(null);
      toast({ title: "Plan deactivated" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  function resetForm() {
    setForm({ ...emptyPlanForm });
  }

  function openCreateDialog(planType?: string) {
    setEditingPlan(null);
    resetForm();
    if (planType && planType !== "all") {
      setForm(prev => ({ ...prev, planType: planType as any }));
    }
    setDialogOpen(true);
  }

  function openEditDialog(plan: Plan) {
    setEditingPlan(plan);
    setForm({
      name: plan.name,
      description: plan.description || "",
      planType: plan.planType,
      monthlyPrice: plan.monthlyPrice,
      dataLimitMb: plan.dataLimitMb,
      voiceMinutes: plan.voiceMinutes,
      smsLimit: plan.smsLimit,
      intlMinutes: plan.intlMinutes,
      dataRatePerMb: plan.dataRatePerMb,
      voiceRatePerMin: plan.voiceRatePerMin,
      smsRate: plan.smsRate,
      intlRatePerMin: plan.intlRatePerMin,
      costPerUser: plan.costPerUser,
      validityDays: plan.validityDays,
      autoRenew: plan.autoRenew,
      setupFee: plan.setupFee,
      throttleSpeedMbps: plan.throttleSpeedMbps || "",
      hotspotAllowed: plan.hotspotAllowed,
      carrierNetwork: plan.carrierNetwork || "",
      roamingZones: plan.roamingZones || [],
      fupPolicy: plan.fupPolicy || "",
      features: plan.features || [],
      countryCode: plan.countryCode || "GB",
      currency: plan.currency || "GBP",
      isActive: plan.isActive,
    });
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (!form.name || !form.monthlyPrice) {
      toast({ title: "Name and price are required", variant: "destructive" });
      return;
    }
    const payload = {
      ...form,
      monthlyPrice: form.monthlyPrice,
      dataLimitMb: Number(form.dataLimitMb),
      voiceMinutes: Number(form.voiceMinutes),
      smsLimit: Number(form.smsLimit),
      intlMinutes: Number(form.intlMinutes),
      validityDays: Number(form.validityDays),
      throttleSpeedMbps: form.throttleSpeedMbps || null,
      carrierNetwork: form.carrierNetwork || null,
      roamingZones: form.roamingZones.length > 0 ? form.roamingZones : null,
      fupPolicy: form.fupPolicy || null,
      features: form.features.length > 0 ? form.features : null,
    };
    if (editingPlan) {
      updateMutation.mutate({ id: editingPlan.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function toggleFeature(feat: string) {
    setForm(prev => ({
      ...prev,
      features: prev.features.includes(feat) ? prev.features.filter(f => f !== feat) : [...prev.features, feat],
    }));
  }

  function toggleRoamingZone(zone: string) {
    setForm(prev => ({
      ...prev,
      roamingZones: prev.roamingZones.includes(zone) ? prev.roamingZones.filter(z => z !== zone) : [...prev.roamingZones, zone],
    }));
  }

  const displayPlans = isAdmin ? plans : activePlans;
  const filteredPlans = (displayPlans || []).filter(p => activeTab === "all" || p.planType === activeTab);

  const typeCounts = {
    all: (displayPlans || []).length,
    base: (displayPlans || []).filter(p => p.planType === "base").length,
    topup: (displayPlans || []).filter(p => p.planType === "topup").length,
    roaming: (displayPlans || []).filter(p => p.planType === "roaming").length,
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-80" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-plans-title">Plans</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin ? "Create and manage mobile plans, top-ups, and roaming packages" : "Browse available plans"}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => openCreateDialog(activeTab)} data-testid="button-create-plan">
            <Plus className="h-4 w-4 mr-2" />
            Create Plan
          </Button>
        )}
      </div>

      {subscription && (
        <Card className="border-primary/30">
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
                  <Smartphone className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Current Plan: {subscription.planName}</p>
                  <p className="text-xs text-muted-foreground">SIM: {subscription.simNumber || "Not assigned"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={subscription.simStatus === "active" ? "default" : "secondary"}>
                  {subscription.simStatus}
                </Badge>
                <span className="text-lg font-bold text-foreground">
                  {getCurrencySymbol(subscription.currency)}{subscription.monthlyPrice}/mo
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList data-testid="tabs-plan-type">
          <TabsTrigger value="all" data-testid="tab-all">All ({typeCounts.all})</TabsTrigger>
          <TabsTrigger value="base" data-testid="tab-base">
            <Smartphone className="h-3.5 w-3.5 mr-1.5" />Base Plans ({typeCounts.base})
          </TabsTrigger>
          <TabsTrigger value="topup" data-testid="tab-topup">
            <Zap className="h-3.5 w-3.5 mr-1.5" />Top Ups ({typeCounts.topup})
          </TabsTrigger>
          <TabsTrigger value="roaming" data-testid="tab-roaming">
            <Globe2 className="h-3.5 w-3.5 mr-1.5" />Roaming ({typeCounts.roaming})
          </TabsTrigger>
        </TabsList>

        {["all", "base", "topup", "roaming"].map(tab => (
          <TabsContent key={tab} value={tab}>
            {filteredPlans.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-sm text-muted-foreground">No {tab === "all" ? "" : PLAN_TYPE_CONFIG[tab as keyof typeof PLAN_TYPE_CONFIG]?.label.toLowerCase()} plans found</p>
                  {isAdmin && (
                    <Button className="mt-4" onClick={() => openCreateDialog(tab)} data-testid={`button-create-${tab}-plan`}>
                      <Plus className="h-4 w-4 mr-2" />Create {tab === "all" ? "a" : PLAN_TYPE_CONFIG[tab as keyof typeof PLAN_TYPE_CONFIG]?.label} Plan
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    isAdmin={isAdmin}
                    isCurrentPlan={subscription?.planId === plan.id}
                    onEdit={() => openEditDialog(plan)}
                    onDelete={() => setDeleteConfirmId(plan.id)}
                    isCustomer={user?.role === "customer"}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) { setDialogOpen(false); setEditingPlan(null); resetForm(); } }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPlan ? "Edit Plan" : "Create New Plan"}</DialogTitle>
            <DialogDescription>
              {editingPlan ? "Update plan details and configuration" : "Configure a new mobile plan with all options"}
            </DialogDescription>
          </DialogHeader>
          <PlanForm form={form} setForm={setForm} toggleFeature={toggleFeature} toggleRoamingZone={toggleRoamingZone} isEditing={!!editingPlan} />
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingPlan(null); resetForm(); }} data-testid="button-cancel-plan">
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-plan">
              {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : editingPlan ? "Update Plan" : "Create Plan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate Plan</DialogTitle>
            <DialogDescription>This will deactivate the plan. Existing subscribers will not be affected, but no new subscriptions can be made.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)} data-testid="button-cancel-delete">Cancel</Button>
            <Button variant="destructive" onClick={() => deleteConfirmId && deleteMutation.mutate(deleteConfirmId)} disabled={deleteMutation.isPending} data-testid="button-confirm-delete">
              {deleteMutation.isPending ? "Deactivating..." : "Deactivate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PlanCard({ plan, isAdmin, isCurrentPlan, onEdit, onDelete, isCustomer }: {
  plan: Plan; isAdmin: boolean; isCurrentPlan: boolean; onEdit: () => void; onDelete: () => void; isCustomer: boolean;
}) {
  const sym = getCurrencySymbol(plan.currency);
  const config = PLAN_TYPE_CONFIG[plan.planType];
  const TypeIcon = config.icon;

  return (
    <Card className={`${isCurrentPlan ? "border-primary/40" : ""} ${!plan.isActive ? "opacity-60" : ""}`} data-testid={`card-plan-${plan.id}`}>
      <CardHeader className="p-5 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
              {isCurrentPlan && <Badge>Current</Badge>}
              {!plan.isActive && <Badge variant="secondary">Inactive</Badge>}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <Badge variant="outline" className="text-xs">
                <TypeIcon className="h-3 w-3 mr-1" />{config.label}
              </Badge>
              {plan.autoRenew && (
                <Badge variant="outline" className="text-xs">
                  <RefreshCw className="h-3 w-3 mr-1" />Auto-renew
                </Badge>
              )}
              {plan.validityDays !== 30 && (
                <Badge variant="outline" className="text-xs">
                  <Clock className="h-3 w-3 mr-1" />{plan.validityDays}d
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{plan.description}</p>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-1">
              <Button size="icon" variant="ghost" onClick={onEdit} data-testid={`button-edit-plan-${plan.id}`}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={onDelete} data-testid={`button-delete-plan-${plan.id}`}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-5 pt-0">
        <div className="mb-4 flex items-baseline gap-1">
          <span className="text-3xl font-bold text-foreground">{sym}{plan.monthlyPrice}</span>
          <span className="text-sm text-muted-foreground">
            {plan.planType === "topup" ? "/once" : `/${plan.validityDays === 30 ? "month" : `${plan.validityDays}d`}`}
          </span>
          {plan.setupFee && Number(plan.setupFee) > 0 && (
            <span className="text-xs text-muted-foreground ml-2">+ {sym}{plan.setupFee} setup</span>
          )}
        </div>

        <div className="space-y-2.5">
          {plan.dataLimitMb > 0 && (
            <div className="flex items-center gap-3">
              <Wifi className="h-4 w-4 text-chart-1 shrink-0" />
              <span className="text-sm text-foreground">{formatData(plan.dataLimitMb)} Data</span>
            </div>
          )}
          {plan.voiceMinutes > 0 && (
            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-chart-2 shrink-0" />
              <span className="text-sm text-foreground">{plan.voiceMinutes} Voice Minutes</span>
            </div>
          )}
          {plan.smsLimit > 0 && (
            <div className="flex items-center gap-3">
              <MessageSquare className="h-4 w-4 text-chart-3 shrink-0" />
              <span className="text-sm text-foreground">{plan.smsLimit} SMS</span>
            </div>
          )}
          {plan.intlMinutes > 0 && (
            <div className="flex items-center gap-3">
              <Globe2 className="h-4 w-4 text-chart-4 shrink-0" />
              <span className="text-sm text-foreground">{plan.intlMinutes} Intl. Minutes</span>
            </div>
          )}
          {plan.carrierNetwork && (
            <div className="flex items-center gap-3">
              <Signal className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-sm text-muted-foreground">{plan.carrierNetwork}</span>
            </div>
          )}
          {plan.hotspotAllowed && (
            <div className="flex items-center gap-3">
              <Router className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-sm text-muted-foreground">Hotspot included</span>
            </div>
          )}
        </div>

        {(plan.roamingZones && plan.roamingZones.length > 0) && (
          <div className="mt-3 pt-3 border-t">
            <div className="flex items-center gap-2 mb-1.5">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Roaming Zones</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {plan.roamingZones.map(zone => (
                <Badge key={zone} variant="secondary" className="text-xs">{zone}</Badge>
              ))}
            </div>
          </div>
        )}

        {(plan.features && plan.features.length > 0) && (
          <div className="mt-3 pt-3 border-t">
            <div className="space-y-1.5">
              {plan.features.slice(0, 4).map(feat => (
                <div key={feat} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-chart-1 shrink-0" />
                  <span className="text-xs text-muted-foreground">{feat}</span>
                </div>
              ))}
              {plan.features.length > 4 && (
                <span className="text-xs text-muted-foreground">+{plan.features.length - 4} more</span>
              )}
            </div>
          </div>
        )}

        {plan.fupPolicy && (
          <div className="mt-3 pt-3 border-t">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <span className="text-xs text-muted-foreground">{plan.fupPolicy}</span>
            </div>
          </div>
        )}

        <div className="mt-3 pt-3 border-t">
          <div className="space-y-1.5 text-xs text-muted-foreground">
            {Number(plan.dataRatePerMb) > 0 && (
              <div className="flex justify-between"><span>Data overage</span><span>{sym}{plan.dataRatePerMb}/MB</span></div>
            )}
            {Number(plan.voiceRatePerMin) > 0 && (
              <div className="flex justify-between"><span>Voice overage</span><span>{sym}{plan.voiceRatePerMin}/min</span></div>
            )}
            {Number(plan.intlRatePerMin) > 0 && (
              <div className="flex justify-between"><span>Intl. call rate</span><span>{sym}{plan.intlRatePerMin}/min</span></div>
            )}
          </div>
        </div>

        {isAdmin && (
          <div className="mt-3 pt-3 border-t">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Cost per user</span><span>{sym}{plan.costPerUser}</span>
            </div>
          </div>
        )}

        {isCustomer && !isCurrentPlan && plan.isActive && (
          <Button className="w-full mt-4" data-testid={`button-select-plan-${plan.id}`}>
            Select Plan
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function PlanForm({ form, setForm, toggleFeature, toggleRoamingZone, isEditing }: {
  form: typeof emptyPlanForm;
  setForm: (fn: (prev: typeof emptyPlanForm) => typeof emptyPlanForm) => void;
  toggleFeature: (feat: string) => void;
  toggleRoamingZone: (zone: string) => void;
  isEditing: boolean;
}) {
  const updateField = (field: string, value: any) => setForm(prev => ({ ...prev, [field]: value }));

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Layers className="h-4 w-4" /> Basic Information
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="plan-name">Plan Name</Label>
            <Input id="plan-name" value={form.name} onChange={e => updateField("name", e.target.value)} placeholder="e.g. Premium Plus" data-testid="input-plan-name" />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="plan-desc">Description</Label>
            <Textarea id="plan-desc" value={form.description} onChange={e => updateField("description", e.target.value)} placeholder="Brief plan description" rows={2} data-testid="input-plan-description" />
          </div>
          <div className="space-y-1.5">
            <Label>Plan Type</Label>
            <Select value={form.planType} onValueChange={v => updateField("planType", v)} data-testid="select-plan-type">
              <SelectTrigger data-testid="trigger-plan-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="base" data-testid="option-base">Base Plan</SelectItem>
                <SelectItem value="topup" data-testid="option-topup">Top Up</SelectItem>
                <SelectItem value="roaming" data-testid="option-roaming">Roaming</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <div className="flex items-center gap-3 h-9">
              <Switch checked={form.isActive} onCheckedChange={v => updateField("isActive", v)} data-testid="switch-plan-active" />
              <span className="text-sm text-foreground">{form.isActive ? "Active" : "Inactive"}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <DollarSign className="h-4 w-4" /> Pricing & Billing
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="plan-price">Price</Label>
            <Input id="plan-price" type="number" step="0.01" value={form.monthlyPrice} onChange={e => updateField("monthlyPrice", e.target.value)} placeholder="0.00" data-testid="input-plan-price" />
          </div>
          <div className="space-y-1.5">
            <Label>Currency</Label>
            <Select value={form.currency} onValueChange={v => updateField("currency", v)}>
              <SelectTrigger data-testid="trigger-currency"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCY_OPTIONS.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-setup-fee">Setup Fee</Label>
            <Input id="plan-setup-fee" type="number" step="0.01" value={form.setupFee} onChange={e => updateField("setupFee", e.target.value)} placeholder="0.00" data-testid="input-setup-fee" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-cost-per-user">Cost Per User (internal)</Label>
            <Input id="plan-cost-per-user" type="number" step="0.01" value={form.costPerUser} onChange={e => updateField("costPerUser", e.target.value)} placeholder="0.00" data-testid="input-cost-per-user" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-validity">Validity (days)</Label>
            <Input id="plan-validity" type="number" value={form.validityDays} onChange={e => updateField("validityDays", parseInt(e.target.value) || 0)} data-testid="input-validity-days" />
          </div>
          <div className="space-y-1.5">
            <Label>Auto-Renew</Label>
            <div className="flex items-center gap-3 h-9">
              <Switch checked={form.autoRenew} onCheckedChange={v => updateField("autoRenew", v)} data-testid="switch-auto-renew" />
              <span className="text-sm text-foreground">{form.autoRenew ? "Yes" : "No"}</span>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Country</Label>
            <Select value={form.countryCode} onValueChange={v => updateField("countryCode", v)}>
              <SelectTrigger data-testid="trigger-country"><SelectValue /></SelectTrigger>
              <SelectContent>
                {COUNTRY_OPTIONS.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4" /> Allowances
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="plan-data">Data (MB)</Label>
            <Input id="plan-data" type="number" value={form.dataLimitMb} onChange={e => updateField("dataLimitMb", parseInt(e.target.value) || 0)} data-testid="input-data-limit" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-voice">Voice Minutes</Label>
            <Input id="plan-voice" type="number" value={form.voiceMinutes} onChange={e => updateField("voiceMinutes", parseInt(e.target.value) || 0)} data-testid="input-voice-minutes" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-sms">SMS Limit</Label>
            <Input id="plan-sms" type="number" value={form.smsLimit} onChange={e => updateField("smsLimit", parseInt(e.target.value) || 0)} data-testid="input-sms-limit" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-intl">Intl. Minutes</Label>
            <Input id="plan-intl" type="number" value={form.intlMinutes} onChange={e => updateField("intlMinutes", parseInt(e.target.value) || 0)} data-testid="input-intl-minutes" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <DollarSign className="h-4 w-4" /> Overage Rates
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="plan-data-rate">Data Rate (/MB)</Label>
            <Input id="plan-data-rate" type="number" step="0.001" value={form.dataRatePerMb} onChange={e => updateField("dataRatePerMb", e.target.value)} data-testid="input-data-rate" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-voice-rate">Voice Rate (/min)</Label>
            <Input id="plan-voice-rate" type="number" step="0.001" value={form.voiceRatePerMin} onChange={e => updateField("voiceRatePerMin", e.target.value)} data-testid="input-voice-rate" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-sms-rate">SMS Rate</Label>
            <Input id="plan-sms-rate" type="number" step="0.001" value={form.smsRate} onChange={e => updateField("smsRate", e.target.value)} data-testid="input-sms-rate" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-intl-rate">Intl. Rate (/min)</Label>
            <Input id="plan-intl-rate" type="number" step="0.001" value={form.intlRatePerMin} onChange={e => updateField("intlRatePerMin", e.target.value)} data-testid="input-intl-rate" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Signal className="h-4 w-4" /> Network & Policy
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Carrier Network</Label>
            <Select value={form.carrierNetwork || ""} onValueChange={v => updateField("carrierNetwork", v)}>
              <SelectTrigger data-testid="trigger-carrier"><SelectValue placeholder="Select network" /></SelectTrigger>
              <SelectContent>
                {NETWORK_OPTIONS.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-throttle">Throttle Speed (Mbps)</Label>
            <Input id="plan-throttle" type="number" step="0.5" value={form.throttleSpeedMbps} onChange={e => updateField("throttleSpeedMbps", e.target.value)} placeholder="After FUP limit" data-testid="input-throttle-speed" />
          </div>
          <div className="space-y-1.5">
            <Label>Hotspot Allowed</Label>
            <div className="flex items-center gap-3 h-9">
              <Switch checked={form.hotspotAllowed} onCheckedChange={v => updateField("hotspotAllowed", v)} data-testid="switch-hotspot" />
              <span className="text-sm text-foreground">{form.hotspotAllowed ? "Yes" : "No"}</span>
            </div>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="plan-fup">Fair Usage Policy</Label>
          <Textarea id="plan-fup" value={form.fupPolicy} onChange={e => updateField("fupPolicy", e.target.value)} placeholder="e.g. Speeds reduced to 2Mbps after 50GB" rows={2} data-testid="input-fup-policy" />
        </div>
      </div>

      {form.planType === "roaming" && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <MapPin className="h-4 w-4" /> Roaming Zones
          </h3>
          <div className="flex flex-wrap gap-2">
            {ROAMING_ZONE_OPTIONS.map(zone => (
              <Badge
                key={zone}
                variant={form.roamingZones.includes(zone) ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => toggleRoamingZone(zone)}
                data-testid={`badge-zone-${zone.toLowerCase().replace(/\s+/g, "-")}`}
              >
                {form.roamingZones.includes(zone) && <Check className="h-3 w-3 mr-1" />}
                {zone}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Shield className="h-4 w-4" /> Features
        </h3>
        <div className="flex flex-wrap gap-2">
          {FEATURE_OPTIONS.map(feat => (
            <Badge
              key={feat}
              variant={form.features.includes(feat) ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => toggleFeature(feat)}
              data-testid={`badge-feature-${feat.toLowerCase().replace(/\s+/g, "-")}`}
            >
              {form.features.includes(feat) && <Check className="h-3 w-3 mr-1" />}
              {feat}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
