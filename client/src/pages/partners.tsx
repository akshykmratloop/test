import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Building2, Plus, Users, HandCoins, Pencil, Key, Copy, Trash2,
  UserPlus, Shield, Eye, Link, CreditCard, LogIn, Upload, Palette, Image
} from "lucide-react";
import { useState } from "react";
import { useUpload } from "@/hooks/use-upload";
import { ObjectUploader } from "@/components/ObjectUploader";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useLocation } from "wouter";

export default function PartnersPage() {
  const { toast } = useToast();
  const { refetchUser } = useAuth();
  const [, setLocation] = useLocation();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<any>(null);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [subUserForm, setSubUserForm] = useState({ email: "", firstName: "", lastName: "", subRole: "viewer" });
  const [paymentLinkForm, setPaymentLinkForm] = useState({ customerEmail: "", amount: "", description: "", expiresInDays: "7" });
  const [payOnBehalfForm, setPayOnBehalfForm] = useState({ customerId: "", amount: "", description: "" });
  const [form, setForm] = useState({
    companyName: "", contactEmail: "", contactPhone: "",
    commissionRate: "10", commissionType: "percentage", tier: "silver",
    apiEnabled: false, webhookUrl: "", colorTheme: "#3b82f6",
  });

  const { data: partners, isLoading } = useQuery<any[]>({ queryKey: ["/api/partners"] });
  const { data: customers } = useQuery<any[]>({ queryKey: ["/api/customers"] });

  const apiKeysQuery = useQuery<any[]>({
    queryKey: ["/api/partners", selectedPartner?.id, "api-keys"],
    queryFn: async () => {
      if (!selectedPartner) return [];
      const res = await fetch(`/api/partners/${selectedPartner.id}/api-keys`);
      return res.json();
    },
    enabled: !!selectedPartner,
  });

  const subUsersQuery = useQuery<any[]>({
    queryKey: ["/api/partners", selectedPartner?.id, "sub-users"],
    queryFn: async () => {
      if (!selectedPartner) return [];
      const res = await fetch(`/api/partners/${selectedPartner.id}/sub-users`);
      return res.json();
    },
    enabled: !!selectedPartner,
  });

  const paymentLinksQuery = useQuery<any[]>({
    queryKey: ["/api/partners", selectedPartner?.id, "payment-links"],
    queryFn: async () => {
      if (!selectedPartner) return [];
      const res = await fetch(`/api/partners/${selectedPartner.id}/payment-links`);
      return res.json();
    },
    enabled: !!selectedPartner,
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => { await apiRequest("POST", "/api/partners", data); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners"] });
      setCreateDialogOpen(false);
      toast({ title: "Partner created successfully" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/partners/${id}`, data);
      return res.json();
    },
    onSuccess: (updatedPartner) => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners"] });
      if (selectedPartner?.id === updatedPartner.id) {
        setSelectedPartner(updatedPartner);
      }
      setEditDialogOpen(false);
      toast({ title: "Partner updated successfully" });
    },
  });

  const generateKeyMutation = useMutation({
    mutationFn: async ({ partnerId, label }: { partnerId: string; label: string }) => {
      const res = await apiRequest("POST", `/api/partners/${partnerId}/api-keys`, { label });
      return res.json();
    },
    onSuccess: (data) => {
      setGeneratedKey(data.key);
      queryClient.invalidateQueries({ queryKey: ["/api/partners", selectedPartner?.id, "api-keys"] });
      toast({ title: "API key generated" });
    },
  });

  const deleteKeyMutation = useMutation({
    mutationFn: async (keyId: string) => { await apiRequest("DELETE", `/api/partner-api-keys/${keyId}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners", selectedPartner?.id, "api-keys"] });
      toast({ title: "API key deleted" });
    },
  });

  const toggleKeyMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await apiRequest("PATCH", `/api/partner-api-keys/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners", selectedPartner?.id, "api-keys"] });
    },
  });

  const addSubUserMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", `/api/partners/${selectedPartner?.id}/sub-users`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners", selectedPartner?.id, "sub-users"] });
      setSubUserForm({ email: "", firstName: "", lastName: "", subRole: "viewer" });
      toast({ title: "Sub-user added" });
    },
  });

  const deleteSubUserMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/partner-sub-users/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners", selectedPartner?.id, "sub-users"] });
      toast({ title: "Sub-user removed" });
    },
  });

  const createPaymentLinkMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", `/api/partners/${selectedPartner?.id}/payment-links`, data);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners", selectedPartner?.id, "payment-links"] });
      toast({ title: "Payment link created", description: `Token: ${data.token?.substring(0, 12)}...` });
      setPaymentLinkForm({ customerEmail: "", amount: "", description: "", expiresInDays: "7" });
    },
  });

  const payOnBehalfMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", `/api/partners/${selectedPartner?.id}/pay-on-behalf`, data);
    },
    onSuccess: () => {
      toast({ title: "Payment processed on behalf of customer" });
      setPayOnBehalfForm({ customerId: "", amount: "", description: "" });
    },
  });

  const { getUploadParameters } = useUpload();

  const logoUploadMutation = useMutation({
    mutationFn: async ({ partnerId, objectPath }: { partnerId: string; objectPath: string }) => {
      const res = await apiRequest("POST", `/api/partners/${partnerId}/logo`, { objectPath });
      return res.json();
    },
    onSuccess: (updatedPartner) => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners"] });
      if (selectedPartner?.id === updatedPartner.id) {
        setSelectedPartner(updatedPartner);
      }
      toast({ title: "Logo uploaded successfully" });
    },
  });

  const impersonateMutation = useMutation({
    mutationFn: async (partnerId: string) => {
      const res = await apiRequest("POST", `/api/admin/impersonate/${partnerId}`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries();
      refetchUser();
      toast({ title: `Switched to partner mode: ${data.partnerName}` });
      setLocation("/");
    },
  });

  const tierColor = (tier: string) => {
    switch (tier) {
      case "gold": return "default" as const;
      case "platinum": return "secondary" as const;
      default: return "outline" as const;
    }
  };

  function openEditDialog(partner: any) {
    setForm({
      companyName: partner.companyName || "",
      contactEmail: partner.contactEmail || "",
      contactPhone: partner.contactPhone || "",
      commissionRate: partner.commissionRate || "10",
      commissionType: partner.commissionType || "percentage",
      tier: partner.tier || "silver",
      apiEnabled: partner.apiEnabled || false,
      webhookUrl: partner.webhookUrl || "",
      colorTheme: partner.colorTheme || "#3b82f6",
    });
    setSelectedPartner(partner);
    setEditDialogOpen(true);
  }

  function openDetailDialog(partner: any) {
    setSelectedPartner(partner);
    setGeneratedKey(null);
    setDetailDialogOpen(true);
  }

  const partnerCustomers = selectedPartner
    ? (customers || []).filter((c: any) => c.partnerId === selectedPartner.id)
    : [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-partners-title">Partner Management</h1>
          <p className="text-sm text-muted-foreground">Manage partner accounts, API access, sub-users, and payments</p>
        </div>
        <Button onClick={() => { setForm({ companyName: "", contactEmail: "", contactPhone: "", commissionRate: "10", commissionType: "percentage", tier: "silver", apiEnabled: false, webhookUrl: "", colorTheme: "#3b82f6" }); setCreateDialogOpen(true); }} data-testid="button-add-partner">
          <Plus className="h-4 w-4 mr-2" /> Add Partner
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Building2 className="h-5 w-5 text-chart-1" />
            <div>
              <p className="text-2xl font-bold text-foreground" data-testid="text-total-partners">{(partners || []).length}</p>
              <p className="text-xs text-muted-foreground">Total Partners</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Users className="h-5 w-5 text-chart-2" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {(partners || []).reduce((sum: number, p: any) => sum + (p.customerCount || 0), 0)}
              </p>
              <p className="text-xs text-muted-foreground">Total Partner Customers</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <HandCoins className="h-5 w-5 text-chart-4" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {"\u00a3"}{(partners || []).reduce((sum: number, p: any) => sum + Number(p.totalEarnings || 0), 0).toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">Total Commissions Paid</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-4">
          {isLoading ? (
            <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : (partners || []).length === 0 ? (
            <div className="text-center py-12">
              <Building2 className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No partners yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Tier</TableHead>
                    <TableHead>Commission</TableHead>
                    <TableHead>Customers</TableHead>
                    <TableHead>Earnings</TableHead>
                    <TableHead>API</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(partners || []).map((partner: any) => (
                    <TableRow key={partner.id} data-testid={`row-partner-${partner.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {partner.logoUrl ? (
                            <div className="h-8 w-8 rounded-md border overflow-hidden flex items-center justify-center bg-muted">
                              <img src={partner.logoUrl} alt="" className="h-full w-full object-contain" />
                            </div>
                          ) : (
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs" style={{ backgroundColor: `${partner.colorTheme || '#3b82f6'}20`, color: partner.colorTheme || '#3b82f6' }}>
                                {partner.companyName?.substring(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                          )}
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{partner.companyName}</span>
                            {partner.colorTheme && (
                              <div className="h-3 w-3 rounded-full border" style={{ backgroundColor: partner.colorTheme }} />
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{partner.contactEmail}</TableCell>
                      <TableCell>
                        <Badge variant={tierColor(partner.tier)} className="text-[10px] capitalize">{partner.tier}</Badge>
                      </TableCell>
                      <TableCell className="text-sm font-mono">{partner.commissionRate}%</TableCell>
                      <TableCell className="text-sm font-semibold">{partner.customerCount || 0}</TableCell>
                      <TableCell className="text-sm font-semibold">{"\u00a3"}{Number(partner.totalEarnings || 0).toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={partner.apiEnabled ? "default" : "outline"} className="text-[10px]">
                          {partner.apiEnabled ? "Enabled" : "Off"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={partner.isActive ? "default" : "destructive"} className="text-[10px]">
                          {partner.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button size="icon" variant="ghost" onClick={() => openDetailDialog(partner)} data-testid={`button-view-partner-${partner.id}`}>
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>View Details</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button size="icon" variant="ghost" onClick={() => openEditDialog(partner)} data-testid={`button-edit-partner-${partner.id}`}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit Partner</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button size="icon" variant="ghost" onClick={() => impersonateMutation.mutate(partner.id)} data-testid={`button-impersonate-partner-${partner.id}`}>
                                <LogIn className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Switch to Partner Mode</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add New Partner</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Company Name</Label>
              <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} data-testid="input-partner-company" />
            </div>
            <div className="space-y-2">
              <Label>Contact Email</Label>
              <Input value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} data-testid="input-partner-email" />
            </div>
            <div className="space-y-2">
              <Label>Contact Phone</Label>
              <Input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} data-testid="input-partner-phone" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Commission Rate (%)</Label>
                <Input type="number" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: e.target.value })} data-testid="input-partner-commission" />
              </div>
              <div className="space-y-2">
                <Label>Tier</Label>
                <Select value={form.tier} onValueChange={(v) => setForm({ ...form, tier: v })}>
                  <SelectTrigger data-testid="select-partner-tier"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="silver">Silver</SelectItem>
                    <SelectItem value="gold">Gold</SelectItem>
                    <SelectItem value="platinum">Platinum</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending} data-testid="button-save-partner">Create Partner</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Edit Partner: {selectedPartner?.companyName}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Company Name</Label>
              <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} data-testid="input-edit-company" />
            </div>
            <div className="space-y-2">
              <Label>Contact Email</Label>
              <Input value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} data-testid="input-edit-email" />
            </div>
            <div className="space-y-2">
              <Label>Contact Phone</Label>
              <Input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} data-testid="input-edit-phone" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Commission Rate (%)</Label>
                <Input type="number" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: e.target.value })} data-testid="input-edit-commission" />
              </div>
              <div className="space-y-2">
                <Label>Tier</Label>
                <Select value={form.tier} onValueChange={(v) => setForm({ ...form, tier: v })}>
                  <SelectTrigger data-testid="select-edit-tier"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="silver">Silver</SelectItem>
                    <SelectItem value="gold">Gold</SelectItem>
                    <SelectItem value="platinum">Platinum</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>API Access</Label>
                <p className="text-xs text-muted-foreground">Enable REST API for this partner</p>
              </div>
              <Switch checked={form.apiEnabled} onCheckedChange={(v) => setForm({ ...form, apiEnabled: v })} data-testid="switch-api-enabled" />
            </div>
            {form.apiEnabled && (
              <div className="space-y-2">
                <Label>Webhook URL</Label>
                <Input value={form.webhookUrl} onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })} placeholder="https://..." data-testid="input-webhook-url" />
              </div>
            )}
            <Separator />
            <div className="space-y-3">
              <Label className="flex items-center gap-2"><Palette className="h-4 w-4" /> Branding</Label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Logo</Label>
                  <div className="flex items-center gap-3">
                    {selectedPartner?.logoUrl ? (
                      <div className="h-10 w-10 rounded-md border overflow-hidden flex items-center justify-center bg-muted">
                        <img src={selectedPartner.logoUrl} alt="Logo" className="h-full w-full object-contain" />
                      </div>
                    ) : (
                      <div className="h-10 w-10 rounded-md border flex items-center justify-center bg-muted">
                        <Image className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <ObjectUploader
                      maxNumberOfFiles={1}
                      maxFileSize={2097152}
                      onGetUploadParameters={getUploadParameters}
                      onComplete={(result) => {
                        const file = result.successful?.[0];
                        if (file && selectedPartner) {
                          const objectPath = (file.response?.body as any)?.objectPath || (file as any).uploadURL;
                          logoUploadMutation.mutate({ partnerId: selectedPartner.id, objectPath });
                        }
                      }}
                      buttonClassName=""
                    >
                      <Upload className="h-3 w-3 mr-1" /> Upload Logo
                    </ObjectUploader>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Brand Color</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.colorTheme}
                      onChange={(e) => setForm({ ...form, colorTheme: e.target.value })}
                      className="h-9 w-12 rounded-md border cursor-pointer"
                      data-testid="input-color-theme"
                    />
                    <Input
                      value={form.colorTheme}
                      onChange={(e) => setForm({ ...form, colorTheme: e.target.value })}
                      placeholder="#3b82f6"
                      className="flex-1 font-mono text-sm"
                      data-testid="input-color-hex"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16"].map((c) => (
                      <button
                        key={c}
                        className="h-6 w-6 rounded-md border cursor-pointer"
                        style={{ backgroundColor: c }}
                        onClick={() => setForm({ ...form, colorTheme: c })}
                        data-testid={`button-preset-color-${c.replace('#', '')}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => updateMutation.mutate({ id: selectedPartner?.id, data: form })} disabled={updateMutation.isPending} data-testid="button-update-partner">Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={detailDialogOpen} onOpenChange={(v) => { setDetailDialogOpen(v); if (!v) setGeneratedKey(null); }}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {selectedPartner?.companyName}
              <Badge variant={tierColor(selectedPartner?.tier)} className="text-[10px] capitalize ml-2">{selectedPartner?.tier}</Badge>
            </DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="branding" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="branding" data-testid="tab-branding"><Palette className="h-3 w-3 mr-1" />Branding</TabsTrigger>
              <TabsTrigger value="api-keys" data-testid="tab-api-keys"><Key className="h-3 w-3 mr-1" />API Keys</TabsTrigger>
              <TabsTrigger value="sub-users" data-testid="tab-sub-users"><Users className="h-3 w-3 mr-1" />Sub-Users</TabsTrigger>
              <TabsTrigger value="payment-links" data-testid="tab-payment-links"><Link className="h-3 w-3 mr-1" />Payment Links</TabsTrigger>
              <TabsTrigger value="pay-on-behalf" data-testid="tab-pay-on-behalf"><CreditCard className="h-3 w-3 mr-1" />Pay on Behalf</TabsTrigger>
            </TabsList>

            <TabsContent value="branding" className="space-y-4 mt-4">
              <Card>
                <CardContent className="p-6 space-y-5">
                  <div className="space-y-3">
                    <Label className="text-sm font-medium">Partner Logo</Label>
                    <div className="flex items-center gap-4">
                      {selectedPartner?.logoUrl ? (
                        <div className="h-16 w-16 rounded-md border overflow-hidden flex items-center justify-center bg-muted">
                          <img src={selectedPartner.logoUrl} alt="Partner logo" className="h-full w-full object-contain" data-testid="img-partner-logo" />
                        </div>
                      ) : (
                        <div className="h-16 w-16 rounded-md border flex items-center justify-center bg-muted">
                          <Image className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                      <div className="space-y-1">
                        <ObjectUploader
                          maxNumberOfFiles={1}
                          maxFileSize={2097152}
                          onGetUploadParameters={getUploadParameters}
                          onComplete={(result) => {
                            const file = result.successful?.[0];
                            if (file && selectedPartner) {
                              const objectPath = (file.response?.body as any)?.objectPath || (file as any).uploadURL;
                              logoUploadMutation.mutate({ partnerId: selectedPartner.id, objectPath });
                            }
                          }}
                          buttonClassName=""
                        >
                          <Upload className="h-3 w-3 mr-1" /> Upload Logo
                        </ObjectUploader>
                        <p className="text-xs text-muted-foreground">Max 2MB. PNG, JPG, or SVG recommended.</p>
                      </div>
                    </div>
                  </div>
                  <Separator />
                  <div className="space-y-3">
                    <Label className="text-sm font-medium">Brand Color</Label>
                    <p className="text-xs text-muted-foreground">Choose a color theme for the partner portal and white-label experience</p>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={selectedPartner?.colorTheme || "#3b82f6"}
                        onChange={(e) => {
                          if (selectedPartner) {
                            setSelectedPartner({ ...selectedPartner, colorTheme: e.target.value });
                          }
                        }}
                        className="h-9 w-12 rounded-md border cursor-pointer"
                        data-testid="input-detail-color-theme"
                      />
                      <Input
                        value={selectedPartner?.colorTheme || "#3b82f6"}
                        onChange={(e) => {
                          if (selectedPartner) {
                            setSelectedPartner({ ...selectedPartner, colorTheme: e.target.value });
                          }
                        }}
                        className="w-32 font-mono text-sm"
                        data-testid="input-detail-color-hex"
                      />
                      <Button
                        size="sm"
                        onClick={() => {
                          if (selectedPartner) {
                            updateMutation.mutate({ id: selectedPartner.id, data: { colorTheme: selectedPartner.colorTheme } });
                          }
                        }}
                        disabled={updateMutation.isPending}
                        data-testid="button-save-color"
                      >
                        Save Color
                      </Button>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16"].map((c) => (
                        <button
                          key={c}
                          className="h-7 w-7 rounded-md border cursor-pointer"
                          style={{ backgroundColor: c }}
                          onClick={() => {
                            if (selectedPartner) {
                              setSelectedPartner({ ...selectedPartner, colorTheme: c });
                            }
                          }}
                          data-testid={`button-detail-preset-${c.replace('#', '')}`}
                        />
                      ))}
                    </div>
                    <div className="mt-3 p-3 rounded-md border" style={{ borderColor: selectedPartner?.colorTheme || "#3b82f6" }}>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="h-6 w-6 rounded-md" style={{ backgroundColor: selectedPartner?.colorTheme || "#3b82f6" }} />
                        <span className="text-sm font-medium">Preview</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-2 rounded-full flex-1" style={{ backgroundColor: selectedPartner?.colorTheme || "#3b82f6", opacity: 0.7 }} />
                        <div className="h-2 rounded-full w-1/3" style={{ backgroundColor: selectedPartner?.colorTheme || "#3b82f6", opacity: 0.4 }} />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="api-keys" className="space-y-4 mt-4">
              {!selectedPartner?.apiEnabled ? (
                <Card>
                  <CardContent className="p-6 text-center">
                    <Key className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground mb-2">API access is disabled for this partner</p>
                    <Button variant="outline" onClick={() => {
                      openEditDialog(selectedPartner);
                      setDetailDialogOpen(false);
                    }} data-testid="button-enable-api">Enable API Access</Button>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-muted-foreground">Manage API keys for external integrations</p>
                    <Button size="sm" onClick={() => generateKeyMutation.mutate({ partnerId: selectedPartner.id, label: "Default" })}
                      disabled={generateKeyMutation.isPending} data-testid="button-generate-key">
                      <Plus className="h-3 w-3 mr-1" /> Generate Key
                    </Button>
                  </div>

                  {generatedKey && (
                    <Card className="border-chart-1">
                      <CardContent className="p-4 space-y-2">
                        <p className="text-sm font-medium text-chart-1">New API Key Generated</p>
                        <p className="text-xs text-muted-foreground">Copy this key now. It will not be shown again.</p>
                        <div className="flex items-center gap-2">
                          <code className="flex-1 text-xs bg-muted p-2 rounded-md break-all" data-testid="text-generated-key">{generatedKey}</code>
                          <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(generatedKey); toast({ title: "Copied to clipboard" }); }}>
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Prefix</TableHead>
                        <TableHead>Label</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Used</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(apiKeysQuery.data || []).map((k: any) => (
                        <TableRow key={k.id}>
                          <TableCell className="font-mono text-xs">{k.keyPrefix}...</TableCell>
                          <TableCell className="text-sm">{k.label}</TableCell>
                          <TableCell>
                            <Switch checked={k.isActive} onCheckedChange={(v) => toggleKeyMutation.mutate({ id: k.id, isActive: v })} />
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleDateString() : "Never"}
                          </TableCell>
                          <TableCell>
                            <Button size="icon" variant="ghost" onClick={() => deleteKeyMutation.mutate(k.id)} data-testid={`button-delete-key-${k.id}`}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {(apiKeysQuery.data || []).length === 0 && (
                        <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">No API keys yet</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </>
              )}
            </TabsContent>

            <TabsContent value="sub-users" className="space-y-4 mt-4">
              <Card>
                <CardContent className="p-4 space-y-3">
                  <p className="text-sm font-medium">Add Sub-User</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Email</Label>
                      <Input value={subUserForm.email} onChange={(e) => setSubUserForm({ ...subUserForm, email: e.target.value })} placeholder="user@example.com" data-testid="input-sub-email" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Role</Label>
                      <Select value={subUserForm.subRole} onValueChange={(v) => setSubUserForm({ ...subUserForm, subRole: v })}>
                        <SelectTrigger data-testid="select-sub-role"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="billing">Billing</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input value={subUserForm.firstName} onChange={(e) => setSubUserForm({ ...subUserForm, firstName: e.target.value })} placeholder="First name" data-testid="input-sub-firstname" />
                    <Input value={subUserForm.lastName} onChange={(e) => setSubUserForm({ ...subUserForm, lastName: e.target.value })} placeholder="Last name" data-testid="input-sub-lastname" />
                  </div>
                  <Button size="sm" onClick={() => addSubUserMutation.mutate(subUserForm)} disabled={addSubUserMutation.isPending || !subUserForm.email} data-testid="button-add-sub-user">
                    <UserPlus className="h-3 w-3 mr-1" /> Add Sub-User
                  </Button>
                </CardContent>
              </Card>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(subUsersQuery.data || []).map((s: any) => (
                    <TableRow key={s.id}>
                      <TableCell className="text-sm">{s.userName}</TableCell>
                      <TableCell className="text-sm">{s.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {s.subRole === "admin" && <Shield className="h-3 w-3 mr-1 inline" />}
                          {s.subRole}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={s.isActive ? "default" : "destructive"} className="text-[10px]">
                          {s.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button size="icon" variant="ghost" onClick={() => deleteSubUserMutation.mutate(s.id)} data-testid={`button-delete-sub-${s.id}`}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(subUsersQuery.data || []).length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">No sub-users yet</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="payment-links" className="space-y-4 mt-4">
              <Card>
                <CardContent className="p-4 space-y-3">
                  <p className="text-sm font-medium">Create Payment Link</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Customer Email</Label>
                      <Input value={paymentLinkForm.customerEmail} onChange={(e) => setPaymentLinkForm({ ...paymentLinkForm, customerEmail: e.target.value })} placeholder="customer@email.com" data-testid="input-link-email" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Amount</Label>
                      <Input type="number" value={paymentLinkForm.amount} onChange={(e) => setPaymentLinkForm({ ...paymentLinkForm, amount: e.target.value })} placeholder="0.00" data-testid="input-link-amount" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Description</Label>
                      <Input value={paymentLinkForm.description} onChange={(e) => setPaymentLinkForm({ ...paymentLinkForm, description: e.target.value })} placeholder="Monthly subscription" data-testid="input-link-description" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Expires In (days)</Label>
                      <Input type="number" value={paymentLinkForm.expiresInDays} onChange={(e) => setPaymentLinkForm({ ...paymentLinkForm, expiresInDays: e.target.value })} data-testid="input-link-expires" />
                    </div>
                  </div>
                  <Button size="sm" onClick={() => createPaymentLinkMutation.mutate(paymentLinkForm)} disabled={createPaymentLinkMutation.isPending || !paymentLinkForm.amount} data-testid="button-create-link">
                    <Link className="h-3 w-3 mr-1" /> Create Link
                  </Button>
                </CardContent>
              </Card>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Token</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(paymentLinksQuery.data || []).map((l: any) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-mono text-xs">{l.token?.substring(0, 12)}...</TableCell>
                      <TableCell className="text-sm">{l.customerEmail || l.customerId || "-"}</TableCell>
                      <TableCell className="text-sm font-semibold">{l.currency} {Number(l.amount).toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={l.status === "paid" ? "default" : l.status === "active" ? "outline" : "destructive"} className="text-[10px] capitalize">
                          {l.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {l.expiresAt ? new Date(l.expiresAt).toLocaleDateString() : "-"}
                      </TableCell>
                      <TableCell>
                        <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/pay/${l.token}`); toast({ title: "Payment link copied" }); }}>
                          <Copy className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(paymentLinksQuery.data || []).length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">No payment links yet</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="pay-on-behalf" className="space-y-4 mt-4">
              <Card>
                <CardContent className="p-4 space-y-3">
                  <p className="text-sm font-medium">Pay on Behalf of Customer</p>
                  <p className="text-xs text-muted-foreground">Make a payment for a customer associated with this partner</p>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Customer</Label>
                      <Select value={payOnBehalfForm.customerId} onValueChange={(v) => setPayOnBehalfForm({ ...payOnBehalfForm, customerId: v })}>
                        <SelectTrigger data-testid="select-pay-customer"><SelectValue placeholder="Select customer" /></SelectTrigger>
                        <SelectContent>
                          {partnerCustomers.map((c: any) => (
                            <SelectItem key={c.id} value={c.id}>{c.firstName} {c.lastName} ({c.email})</SelectItem>
                          ))}
                          {partnerCustomers.length === 0 && <SelectItem value="none" disabled>No customers</SelectItem>}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Amount</Label>
                        <Input type="number" value={payOnBehalfForm.amount} onChange={(e) => setPayOnBehalfForm({ ...payOnBehalfForm, amount: e.target.value })} placeholder="0.00" data-testid="input-pay-amount" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Description</Label>
                        <Input value={payOnBehalfForm.description} onChange={(e) => setPayOnBehalfForm({ ...payOnBehalfForm, description: e.target.value })} placeholder="Payment description" data-testid="input-pay-description" />
                      </div>
                    </div>
                    <Button size="sm" onClick={() => payOnBehalfMutation.mutate(payOnBehalfForm)}
                      disabled={payOnBehalfMutation.isPending || !payOnBehalfForm.customerId || !payOnBehalfForm.amount}
                      data-testid="button-pay-on-behalf">
                      <CreditCard className="h-3 w-3 mr-1" /> Process Payment
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
