import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Settings, Moon, Sun, Shield, Globe, Plus, Pencil, Trash2, GripVertical, Layers, GitBranch } from "lucide-react";
import { useState } from "react";

interface OrderSource {
  id: string;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
}

interface PipelineStage {
  id: string;
  name: string;
  code: string;
  description: string | null;
  color: string;
  isActive: boolean;
  sortOrder: number;
}

function OrderSourceManager() {
  const { toast } = useToast();
  const [editingSource, setEditingSource] = useState<OrderSource | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({ name: "", code: "", description: "" });

  const { data: sources = [] } = useQuery<OrderSource[]>({
    queryKey: ["/api/order-sources"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/order-sources", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/order-sources"] });
      setShowDialog(false);
      setFormData({ name: "", code: "", description: "" });
      toast({ title: "Order source created" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest("PATCH", `/api/order-sources/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/order-sources"] });
      setShowDialog(false);
      setEditingSource(null);
      toast({ title: "Order source updated" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/order-sources/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/order-sources"] });
      toast({ title: "Order source deleted" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiRequest("PATCH", `/api/order-sources/${id}`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/order-sources"] });
    },
  });

  const openCreate = () => {
    setEditingSource(null);
    setFormData({ name: "", code: "", description: "" });
    setShowDialog(true);
  };

  const openEdit = (source: OrderSource) => {
    setEditingSource(source);
    setFormData({ name: source.name, code: source.code, description: source.description || "" });
    setShowDialog(true);
  };

  const handleSubmit = () => {
    const payload = { ...formData, sortOrder: editingSource ? editingSource.sortOrder : sources.length + 1 };
    if (editingSource) {
      updateMutation.mutate({ id: editingSource.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <Card>
      <CardHeader className="p-5 pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Order Sources</h3>
          </div>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={openCreate} data-testid="button-add-source">
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Source
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingSource ? "Edit Order Source" : "Add Order Source"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label className="text-xs">Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Social Media"
                    data-testid="input-source-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Code</Label>
                  <Input
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
                    placeholder="e.g. social_media"
                    data-testid="input-source-code"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Description</Label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Optional description"
                    data-testid="input-source-description"
                  />
                </div>
                <Button
                  onClick={handleSubmit}
                  disabled={!formData.name || !formData.code || createMutation.isPending || updateMutation.isPending}
                  className="w-full"
                  data-testid="button-save-source"
                >
                  {editingSource ? "Update" : "Create"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <p className="text-xs text-muted-foreground">Define where orders originate from (web, in-store, affiliate, etc.)</p>
      </CardHeader>
      <CardContent className="p-5 pt-0">
        <div className="space-y-2">
          {sources.map((source) => (
            <div
              key={source.id}
              className="flex items-center gap-3 p-2.5 border rounded-md"
              data-testid={`source-item-${source.code}`}
            >
              <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-foreground">{source.name}</span>
                  <Badge variant="secondary" className="text-[10px]">{source.code}</Badge>
                </div>
                {source.description && (
                  <p className="text-xs text-muted-foreground mt-0.5">{source.description}</p>
                )}
              </div>
              <Switch
                checked={source.isActive}
                onCheckedChange={(checked) => toggleMutation.mutate({ id: source.id, isActive: checked })}
                data-testid={`switch-source-${source.code}`}
              />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => openEdit(source)}
                data-testid={`button-edit-source-${source.code}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => deleteMutation.mutate(source.id)}
                data-testid={`button-delete-source-${source.code}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          {sources.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">No order sources defined. Add one to get started.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function PipelineStageManager() {
  const { toast } = useToast();
  const [editingStage, setEditingStage] = useState<PipelineStage | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({ name: "", code: "", description: "", color: "#3b82f6" });

  const { data: stages = [] } = useQuery<PipelineStage[]>({
    queryKey: ["/api/pipeline-stages"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/pipeline-stages", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline-stages"] });
      setShowDialog(false);
      setFormData({ name: "", code: "", description: "", color: "#3b82f6" });
      toast({ title: "Pipeline stage created" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest("PATCH", `/api/pipeline-stages/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline-stages"] });
      setShowDialog(false);
      setEditingStage(null);
      toast({ title: "Pipeline stage updated" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/pipeline-stages/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline-stages"] });
      toast({ title: "Pipeline stage deleted" });
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiRequest("PATCH", `/api/pipeline-stages/${id}`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pipeline-stages"] });
    },
  });

  const openCreate = () => {
    setEditingStage(null);
    setFormData({ name: "", code: "", description: "", color: "#3b82f6" });
    setShowDialog(true);
  };

  const openEdit = (stage: PipelineStage) => {
    setEditingStage(stage);
    setFormData({ name: stage.name, code: stage.code, description: stage.description || "", color: stage.color });
    setShowDialog(true);
  };

  const handleSubmit = () => {
    const payload = { ...formData, sortOrder: editingStage ? editingStage.sortOrder : stages.length + 1 };
    if (editingStage) {
      updateMutation.mutate({ id: editingStage.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const colorPresets = ["#94a3b8", "#3b82f6", "#f59e0b", "#22c55e", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];

  return (
    <Card>
      <CardHeader className="p-5 pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Order Pipeline Stages</h3>
          </div>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={openCreate} data-testid="button-add-stage">
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Stage
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingStage ? "Edit Pipeline Stage" : "Add Pipeline Stage"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label className="text-xs">Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Qualified"
                    data-testid="input-stage-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Code</Label>
                  <Input
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
                    placeholder="e.g. qualified"
                    data-testid="input-stage-code"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Description</Label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Optional description"
                    data-testid="input-stage-description"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Color</Label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {colorPresets.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setFormData({ ...formData, color: c })}
                        className={`w-7 h-7 rounded-md border-2 transition-all ${formData.color === c ? "border-foreground scale-110" : "border-transparent"}`}
                        style={{ backgroundColor: c }}
                        data-testid={`color-preset-${c.replace("#", "")}`}
                      />
                    ))}
                    <Input
                      type="color"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-9 h-7 p-0 border-0"
                      data-testid="input-stage-color"
                    />
                  </div>
                </div>
                <Button
                  onClick={handleSubmit}
                  disabled={!formData.name || !formData.code || createMutation.isPending || updateMutation.isPending}
                  className="w-full"
                  data-testid="button-save-stage"
                >
                  {editingStage ? "Update" : "Create"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <p className="text-xs text-muted-foreground">Define the sales pipeline stages (lead, booked, conversion, payment, etc.)</p>
      </CardHeader>
      <CardContent className="p-5 pt-0">
        <div className="space-y-2">
          {stages.map((stage, index) => (
            <div
              key={stage.id}
              className="flex items-center gap-3 p-2.5 border rounded-md"
              data-testid={`stage-item-${stage.code}`}
            >
              <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div
                className="w-3 h-3 rounded-sm shrink-0"
                style={{ backgroundColor: stage.color }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-foreground">{stage.name}</span>
                  <Badge variant="secondary" className="text-[10px]">{stage.code}</Badge>
                  <Badge variant="outline" className="text-[10px]">Stage {index + 1}</Badge>
                </div>
                {stage.description && (
                  <p className="text-xs text-muted-foreground mt-0.5">{stage.description}</p>
                )}
              </div>
              <Switch
                checked={stage.isActive}
                onCheckedChange={(checked) => toggleMutation.mutate({ id: stage.id, isActive: checked })}
                data-testid={`switch-stage-${stage.code}`}
              />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => openEdit(stage)}
                data-testid={`button-edit-stage-${stage.code}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => deleteMutation.mutate(stage.id)}
                data-testid={`button-delete-stage-${stage.code}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          {stages.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">No pipeline stages defined. Add one to get started.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground" data-testid="text-settings-title">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="p-5 pb-3">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Profile</h3>
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs">First Name</Label>
                <Input value={user?.firstName || ""} readOnly className="bg-muted" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Last Name</Label>
                <Input value={user?.lastName || ""} readOnly className="bg-muted" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Email</Label>
              <Input value={user?.email || ""} readOnly className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Role</Label>
              <div>
                <Badge variant="secondary" className="capitalize">{user?.role}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-5 pb-3">
            <div className="flex items-center gap-2">
              {theme === "dark" ? <Moon className="h-4 w-4 text-muted-foreground" /> : <Sun className="h-4 w-4 text-muted-foreground" />}
              <h3 className="text-sm font-semibold text-foreground">Appearance</h3>
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Dark Mode</p>
                <p className="text-xs text-muted-foreground">Switch between light and dark theme</p>
              </div>
              <Switch
                checked={theme === "dark"}
                onCheckedChange={toggleTheme}
                data-testid="switch-dark-mode"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-5 pb-3">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Localization</h3>
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Country</p>
                <p className="text-xs text-muted-foreground">{user?.countryCode || "GB"}</p>
              </div>
              <Badge variant="secondary">{user?.currency || "GBP"}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-5 pb-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Security</h3>
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Two-Factor Authentication</p>
                <p className="text-xs text-muted-foreground">Add an extra layer of security</p>
              </div>
              <Badge variant="outline">Coming Soon</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">OTP via Mobile</p>
                <p className="text-xs text-muted-foreground">SMS verification</p>
              </div>
              <Badge variant="outline">Coming Soon</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {user?.role === "admin" && (
        <>
          <div className="pt-2">
            <h2 className="text-lg font-bold text-foreground" data-testid="text-order-config-title">Order Configuration</h2>
            <p className="text-sm text-muted-foreground">Configure order sources and pipeline stages used across the platform</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <OrderSourceManager />
            <PipelineStageManager />
          </div>
        </>
      )}
    </div>
  );
}
