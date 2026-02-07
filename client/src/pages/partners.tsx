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
  UserPlus, Shield, Eye, Link, CreditCard, LogIn
} from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function PartnersPage() {
  const { toast } = useToast();
  const { refetchUser } = useAuth();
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
    apiEnabled: false, webhookUrl: "",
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
      await apiRequest("PATCH", `/api/partners/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners"] });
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

  const impersonateMutation = useMutation({
    mutationFn: async (partnerId: string) => {
      const res = await apiRequest("POST", `/api/admin/impersonate/${partnerId}`);
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: `Switched to partner mode: ${data.partnerName}` });
      refetchUser();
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
        <Button onClick={() => { setForm({ companyName: "", contactEmail: "", contactPhone: "", commissionRate: "10", commissionType: "percentage", tier: "silver", apiEnabled: false, webhookUrl: "" }); setCreateDialogOpen(true); }} data-testid="button-add-partner">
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
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs bg-primary/10 text-primary">
                              {partner.companyName?.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium">{partner.companyName}</span>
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

          <Tabs defaultValue="api-keys" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="api-keys" data-testid="tab-api-keys"><Key className="h-3 w-3 mr-1" />API Keys</TabsTrigger>
              <TabsTrigger value="sub-users" data-testid="tab-sub-users"><Users className="h-3 w-3 mr-1" />Sub-Users</TabsTrigger>
              <TabsTrigger value="payment-links" data-testid="tab-payment-links"><Link className="h-3 w-3 mr-1" />Payment Links</TabsTrigger>
              <TabsTrigger value="pay-on-behalf" data-testid="tab-pay-on-behalf"><CreditCard className="h-3 w-3 mr-1" />Pay on Behalf</TabsTrigger>
            </TabsList>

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
