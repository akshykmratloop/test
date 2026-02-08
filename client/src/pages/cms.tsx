import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Globe, Smartphone, FileText, ChevronLeft, Rocket, TestTube, Eye,
  Clock, History, RotateCcw, Plus, Trash2, Search, Edit3, Save,
  CheckCircle2, AlertCircle, Layout, Shield, HelpCircle, Scale,
  Bell, Navigation, User, ShoppingBag
} from "lucide-react";
import type { CmsPage, CmsVersion } from "@shared/schema";

const categoryIcons: Record<string, any> = {
  landing: Layout,
  commercial: ShoppingBag,
  support: HelpCircle,
  legal: Scale,
  onboarding: Navigation,
  navigation: Navigation,
  account: User,
  notifications: Bell,
  page: FileText,
};

function formatTimeAgo(date: string | Date) {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

export default function CmsPage() {
  const { toast } = useToast();
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [editingContent, setEditingContent] = useState<any>(null);
  const [previewEnv, setPreviewEnv] = useState<"draft" | "test" | "production">("draft");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showVersionDialog, setShowVersionDialog] = useState(false);
  const [deployNote, setDeployNote] = useState("");
  const [newPage, setNewPage] = useState({ name: "", slug: "", channel: "website" as const, category: "page" });

  const { data: pages = [], isLoading: pagesLoading } = useQuery<CmsPage[]>({
    queryKey: ["/api/cms/pages"],
  });

  const { data: selectedPage } = useQuery<CmsPage>({
    queryKey: ["/api/cms/pages", selectedPageId],
    enabled: !!selectedPageId,
  });

  const { data: versions = [] } = useQuery<CmsVersion[]>({
    queryKey: [`/api/cms/pages/${selectedPageId}/versions`],
    enabled: !!selectedPageId,
  });

  const seedMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/cms/seed"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/pages"] });
      toast({ title: "CMS pages seeded with default content" });
    },
  });

  const createPageMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/cms/pages", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/pages"] });
      setShowCreateDialog(false);
      setNewPage({ name: "", slug: "", channel: "website", category: "page" });
      toast({ title: "Page created successfully" });
    },
  });

  const saveDraftMutation = useMutation({
    mutationFn: (data: { id: string; content: any }) =>
      apiRequest("PATCH", `/api/cms/pages/${data.id}`, { draftContent: data.content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/pages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/pages", selectedPageId] });
      toast({ title: "Draft saved" });
    },
  });

  const deployMutation = useMutation({
    mutationFn: (data: { id: string; env: string; note: string }) =>
      apiRequest("POST", `/api/cms/pages/${data.id}/deploy/${data.env}`, { note: data.note }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/pages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/pages", selectedPageId] });
      queryClient.invalidateQueries({ queryKey: [`/api/cms/pages/${selectedPageId}/versions`] });
      setDeployNote("");
      toast({ title: `Deployed to ${vars.env} successfully` });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (data: { pageId: string; versionId: string }) =>
      apiRequest("POST", `/api/cms/pages/${data.pageId}/restore/${data.versionId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/pages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/pages", selectedPageId] });
      queryClient.invalidateQueries({ queryKey: [`/api/cms/pages/${selectedPageId}/versions`] });
      setShowVersionDialog(false);
      toast({ title: "Version restored to draft" });
    },
  });

  const deletePageMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/cms/pages/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/pages"] });
      setSelectedPageId(null);
      setEditingContent(null);
      toast({ title: "Page deleted" });
    },
  });

  const filteredPages = pages.filter((p) => {
    if (channelFilter !== "all" && p.channel !== channelFilter) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.slug.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const websitePages = filteredPages.filter((p) => p.channel === "website");
  const appPages = filteredPages.filter((p) => p.channel === "app");

  const getEnvContent = (page: CmsPage, env: string) => {
    if (env === "draft") return page.draftContent;
    if (env === "test") return page.testContent;
    return page.productionContent;
  };

  const getStatusBadges = (page: CmsPage) => {
    const badges = [];
    badges.push(<Badge key="draft" variant="outline" className="text-xs">Draft</Badge>);
    if (page.testContent) badges.push(<Badge key="test" variant="secondary" className="text-xs"><TestTube className="w-3 h-3 mr-1" />Test v{page.testVersion}</Badge>);
    if (page.productionContent) badges.push(<Badge key="prod" className="text-xs bg-green-600 text-white"><Rocket className="w-3 h-3 mr-1" />Live v{page.productionVersion}</Badge>);
    return badges;
  };

  const handleSelectPage = (page: CmsPage) => {
    setSelectedPageId(page.id);
    setEditingContent(typeof page.draftContent === "object" ? JSON.stringify(page.draftContent, null, 2) : String(page.draftContent || "{}"));
    setPreviewEnv("draft");
  };

  const testVersions = versions.filter((v) => v.environment === "test");
  const prodVersions = versions.filter((v) => v.environment === "production");

  if (selectedPage && selectedPageId) {
    const previewContent = getEnvContent(selectedPage, previewEnv);

    return (
      <div className="p-4 lg:p-6 space-y-4 max-w-[1400px] mx-auto" data-testid="cms-editor">
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="ghost" size="icon" onClick={() => { setSelectedPageId(null); setEditingContent(null); }} data-testid="button-back-cms">
            <ChevronLeft />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-semibold truncate">{selectedPage.name}</h1>
              {selectedPage.channel === "website" ? <Globe className="w-4 h-4 text-muted-foreground" /> : <Smartphone className="w-4 h-4 text-muted-foreground" />}
              <Badge variant="outline" className="text-xs capitalize">{selectedPage.category}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">/{selectedPage.slug}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {getStatusBadges(selectedPage)}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <CardTitle className="text-base">Content Editor</CardTitle>
                <Button
                  size="sm"
                  onClick={() => {
                    try {
                      const parsed = JSON.parse(editingContent);
                      saveDraftMutation.mutate({ id: selectedPage.id, content: parsed });
                    } catch {
                      toast({ title: "Invalid JSON content", variant: "destructive" });
                    }
                  }}
                  disabled={saveDraftMutation.isPending}
                  data-testid="button-save-draft"
                >
                  <Save className="w-4 h-4 mr-1" />
                  Save Draft
                </Button>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={editingContent || ""}
                  onChange={(e) => setEditingContent(e.target.value)}
                  className="font-mono text-sm min-h-[400px] resize-y"
                  data-testid="textarea-content-editor"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Deploy</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-sm text-muted-foreground mb-1 block">Deploy Note (optional)</Label>
                  <Input
                    value={deployNote}
                    onChange={(e) => setDeployNote(e.target.value)}
                    placeholder="e.g., Updated hero section copy"
                    data-testid="input-deploy-note"
                  />
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    onClick={() => deployMutation.mutate({ id: selectedPage.id, env: "test", note: deployNote })}
                    disabled={deployMutation.isPending}
                    data-testid="button-deploy-test"
                  >
                    <TestTube className="w-4 h-4 mr-1" />
                    Deploy to Test
                  </Button>
                  <Button
                    onClick={() => deployMutation.mutate({ id: selectedPage.id, env: "production", note: deployNote })}
                    disabled={deployMutation.isPending || !selectedPage.testContent}
                    data-testid="button-deploy-production"
                  >
                    <Rocket className="w-4 h-4 mr-1" />
                    Deploy to Production
                  </Button>
                </div>
                {!selectedPage.testContent && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    Deploy to Test first before promoting to Production
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <History className="w-4 h-4" />
                  Version History
                </CardTitle>
                <Button variant="outline" size="sm" onClick={() => setShowVersionDialog(true)} data-testid="button-view-versions">
                  View All ({versions.length})
                </Button>
              </CardHeader>
              <CardContent>
                {versions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No deployments yet. Deploy to Test or Production to create version history.</p>
                ) : (
                  <div className="space-y-2">
                    {versions.slice(0, 3).map((v) => (
                      <div key={v.id} className="flex items-center justify-between gap-2 p-2 rounded-md border text-sm">
                        <div className="flex items-center gap-2 min-w-0">
                          <Badge variant={v.environment === "production" ? "default" : "secondary"} className="text-xs capitalize shrink-0">
                            {v.environment === "production" ? "Prod" : "Test"} v{v.versionNumber}
                          </Badge>
                          <span className="truncate text-muted-foreground">{v.note}</span>
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">{formatTimeAgo(v.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    Preview
                  </CardTitle>
                  <Tabs value={previewEnv} onValueChange={(v) => setPreviewEnv(v as any)}>
                    <TabsList>
                      <TabsTrigger value="draft" data-testid="tab-preview-draft">
                        <Edit3 className="w-3 h-3 mr-1" />Draft
                      </TabsTrigger>
                      <TabsTrigger value="test" disabled={!selectedPage.testContent} data-testid="tab-preview-test">
                        <TestTube className="w-3 h-3 mr-1" />Test
                      </TabsTrigger>
                      <TabsTrigger value="production" disabled={!selectedPage.productionContent} data-testid="tab-preview-production">
                        <Rocket className="w-3 h-3 mr-1" />Live
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
              </CardHeader>
              <CardContent>
                <div className="border rounded-md p-4 bg-muted/30 min-h-[400px]" data-testid="preview-panel">
                  {previewEnv !== "draft" && (
                    <div className={`mb-3 p-2 rounded text-xs flex items-center gap-1 ${previewEnv === "test" ? "bg-amber-500/10 text-amber-700 dark:text-amber-400" : "bg-green-500/10 text-green-700 dark:text-green-400"}`}>
                      {previewEnv === "test" ? <TestTube className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                      {previewEnv === "test" ? "Test Environment Preview" : "Production (Live) Content"}
                      {previewEnv === "test" && selectedPage.testDeployedAt && <span className="ml-auto">{formatTimeAgo(selectedPage.testDeployedAt)}</span>}
                      {previewEnv === "production" && selectedPage.productionDeployedAt && <span className="ml-auto">{formatTimeAgo(selectedPage.productionDeployedAt)}</span>}
                    </div>
                  )}
                  <ContentPreview content={previewContent} page={selectedPage} />
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                className="text-destructive"
                onClick={() => {
                  if (confirm("Are you sure you want to delete this page? All versions will be lost.")) {
                    deletePageMutation.mutate(selectedPage.id);
                  }
                }}
                data-testid="button-delete-page"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Delete Page
              </Button>
            </div>
          </div>
        </div>

        <Dialog open={showVersionDialog} onOpenChange={setShowVersionDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Version History — {selectedPage.name}</DialogTitle>
            </DialogHeader>
            <Tabs defaultValue="test">
              <TabsList className="mb-3">
                <TabsTrigger value="test">Test ({testVersions.length}/5)</TabsTrigger>
                <TabsTrigger value="production">Production ({prodVersions.length}/5)</TabsTrigger>
              </TabsList>
              <TabsContent value="test">
                {testVersions.length === 0 ? (
                  <p className="text-sm text-muted-foreground p-4 text-center">No test versions yet</p>
                ) : (
                  <div className="space-y-2">
                    {testVersions.map((v) => (
                      <VersionRow key={v.id} version={v} onRestore={() => restoreMutation.mutate({ pageId: selectedPage.id, versionId: v.id })} isRestoring={restoreMutation.isPending} />
                    ))}
                  </div>
                )}
              </TabsContent>
              <TabsContent value="production">
                {prodVersions.length === 0 ? (
                  <p className="text-sm text-muted-foreground p-4 text-center">No production versions yet</p>
                ) : (
                  <div className="space-y-2">
                    {prodVersions.map((v) => (
                      <VersionRow key={v.id} version={v} onRestore={() => restoreMutation.mutate({ pageId: selectedPage.id, versionId: v.id })} isRestoring={restoreMutation.isPending} />
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-cms-title">Content Management</h1>
          <p className="text-sm text-muted-foreground">Manage website and app content with version-controlled deployments</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {pages.length === 0 && (
            <Button variant="outline" onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending} data-testid="button-seed-cms">
              <FileText className="w-4 h-4 mr-1" />
              Load Default Pages
            </Button>
          )}
          <Button onClick={() => setShowCreateDialog(true)} data-testid="button-create-page">
            <Plus className="w-4 h-4 mr-1" />
            New Page
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pages..."
            className="pl-9"
            data-testid="input-search-cms"
          />
        </div>
        <Tabs value={channelFilter} onValueChange={setChannelFilter}>
          <TabsList>
            <TabsTrigger value="all" data-testid="tab-channel-all">All</TabsTrigger>
            <TabsTrigger value="website" data-testid="tab-channel-website">
              <Globe className="w-3 h-3 mr-1" />Website
            </TabsTrigger>
            <TabsTrigger value="app" data-testid="tab-channel-app">
              <Smartphone className="w-3 h-3 mr-1" />App
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {pagesLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-5 bg-muted rounded w-3/4 mb-3" />
                <div className="h-4 bg-muted rounded w-1/2 mb-4" />
                <div className="flex gap-2">
                  <div className="h-5 bg-muted rounded w-16" />
                  <div className="h-5 bg-muted rounded w-16" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredPages.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">No CMS Pages</h3>
            <p className="text-muted-foreground mb-4">
              {pages.length === 0 ? "Get started by loading default pages or creating your first page." : "No pages match your current filters."}
            </p>
            {pages.length === 0 && (
              <Button onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending}>
                <FileText className="w-4 h-4 mr-1" />
                Load Default Pages
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {(channelFilter === "all" || channelFilter === "website") && websitePages.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                <Globe className="w-4 h-4" />
                Website Pages ({websitePages.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {websitePages.map((page) => (
                  <PageCard key={page.id} page={page} onClick={() => handleSelectPage(page)} />
                ))}
              </div>
            </div>
          )}
          {(channelFilter === "all" || channelFilter === "app") && appPages.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                App Screens ({appPages.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {appPages.map((page) => (
                  <PageCard key={page.id} page={page} onClick={() => handleSelectPage(page)} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Page</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Page Name</Label>
              <Input value={newPage.name} onChange={(e) => setNewPage({ ...newPage, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") })} placeholder="e.g., About Us" data-testid="input-page-name" />
            </div>
            <div>
              <Label>Slug</Label>
              <Input value={newPage.slug} onChange={(e) => setNewPage({ ...newPage, slug: e.target.value })} placeholder="e.g., about-us" data-testid="input-page-slug" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Channel</Label>
                <Select value={newPage.channel} onValueChange={(v) => setNewPage({ ...newPage, channel: v as any })}>
                  <SelectTrigger data-testid="select-channel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="website">Website</SelectItem>
                    <SelectItem value="app">App</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Category</Label>
                <Select value={newPage.category} onValueChange={(v) => setNewPage({ ...newPage, category: v })}>
                  <SelectTrigger data-testid="select-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="landing">Landing</SelectItem>
                    <SelectItem value="commercial">Commercial</SelectItem>
                    <SelectItem value="support">Support</SelectItem>
                    <SelectItem value="legal">Legal</SelectItem>
                    <SelectItem value="onboarding">Onboarding</SelectItem>
                    <SelectItem value="navigation">Navigation</SelectItem>
                    <SelectItem value="account">Account</SelectItem>
                    <SelectItem value="notifications">Notifications</SelectItem>
                    <SelectItem value="page">General</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
            <Button
              onClick={() => createPageMutation.mutate({ ...newPage, draftContent: {} })}
              disabled={!newPage.name || !newPage.slug || createPageMutation.isPending}
              data-testid="button-confirm-create"
            >
              Create Page
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PageCard({ page, onClick }: { page: CmsPage; onClick: () => void }) {
  const Icon = categoryIcons[page.category] || FileText;
  return (
    <Card className="hover-elevate cursor-pointer" onClick={onClick} data-testid={`cms-page-${page.slug}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-md bg-muted shrink-0">
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-medium text-sm truncate">{page.name}</h3>
            <p className="text-xs text-muted-foreground">/{page.slug}</p>
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              <Badge variant="outline" className="text-xs">Draft</Badge>
              {page.testContent != null && (
                <Badge variant="secondary" className="text-xs">
                  <TestTube className="w-3 h-3 mr-0.5" />Test v{page.testVersion as number}
                </Badge>
              )}
              {page.productionContent != null && (
                <Badge className="text-xs bg-green-600 text-white">
                  <Rocket className="w-3 h-3 mr-0.5" />Live v{page.productionVersion as number}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between mt-3 pt-2 border-t text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatTimeAgo(page.updatedAt)}
          </span>
          <Badge variant="outline" className="text-xs capitalize">{page.category}</Badge>
        </div>
      </CardContent>
    </Card>
  );
}

function VersionRow({ version, onRestore, isRestoring }: { version: CmsVersion; onRestore: () => void; isRestoring: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 border rounded-md" data-testid={`version-${version.id}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={version.environment === "production" ? "default" : "secondary"} className="text-xs capitalize shrink-0">
            v{version.versionNumber}
          </Badge>
          <span className="text-sm truncate">{version.note}</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">{new Date(version.createdAt).toLocaleString()}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRestore} disabled={isRestoring} data-testid={`button-restore-${version.id}`}>
        <RotateCcw className="w-3 h-3 mr-1" />
        Restore
      </Button>
    </div>
  );
}

function ContentPreview({ content, page }: { content: any; page: CmsPage }) {
  if (!content) {
    return (
      <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground">
        <AlertCircle className="w-8 h-8 mb-2" />
        <p className="text-sm">No content deployed to this environment yet</p>
      </div>
    );
  }

  let data: any;
  try {
    data = typeof content === "string" ? JSON.parse(content) : content;
  } catch {
    return (
      <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground">
        <AlertCircle className="w-8 h-8 mb-2" />
        <p className="text-sm">Invalid content format</p>
      </div>
    );
  }
  if (!data || typeof data !== "object") {
    return (
      <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground">
        <FileText className="w-8 h-8 mb-2" />
        <p className="text-sm">Empty content</p>
      </div>
    );
  }

  if (page.channel === "app" && page.category === "onboarding" && data.screens) {
    return (
      <div className="space-y-4">
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">App Onboarding Screens</div>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {data.screens.map((screen: any, i: number) => (
            <div key={i} className="min-w-[140px] border rounded-lg p-3 bg-background text-center shrink-0">
              <div className="w-10 h-10 bg-muted rounded-full mx-auto mb-2" />
              <p className="text-sm font-medium">{screen.title}</p>
              <p className="text-xs text-muted-foreground">{screen.subtitle}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page.channel === "app" && data.quickActions) {
    return (
      <div className="space-y-4">
        {data.heroTitle && <h3 className="text-lg font-semibold">{data.heroTitle}</h3>}
        {data.showUsageWidget && (
          <div className="border rounded-md p-3 bg-background">
            <p className="text-xs text-muted-foreground mb-1">Data Usage</p>
            <div className="h-2 bg-muted rounded-full"><div className="h-2 bg-primary rounded-full w-2/3" /></div>
          </div>
        )}
        {data.quickActions && (
          <div className="grid grid-cols-2 gap-2">
            {data.quickActions.map((action: string, i: number) => (
              <div key={i} className="border rounded-md p-2 text-center text-sm bg-background">{action}</div>
            ))}
          </div>
        )}
        {data.promotionBanner && (
          <div className="border rounded-md p-3 bg-primary/5">
            <p className="text-sm font-medium">{data.promotionBanner.title}</p>
            <p className="text-xs text-muted-foreground">{data.promotionBanner.subtitle}</p>
          </div>
        )}
      </div>
    );
  }

  if (data.templates) {
    return (
      <div className="space-y-3">
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Notification Templates</div>
        {data.templates.map((t: any, i: number) => (
          <div key={i} className="border rounded-md p-3 bg-background">
            <div className="flex items-center gap-2 mb-1">
              <Bell className="w-3 h-3" />
              <span className="text-sm font-medium">{t.title}</span>
            </div>
            <p className="text-xs text-muted-foreground">{t.body}</p>
            <Badge variant="outline" className="text-xs mt-2">{t.trigger}</Badge>
          </div>
        ))}
      </div>
    );
  }

  if (data.items && data.items[0]?.q) {
    return (
      <div className="space-y-3">
        {data.title && <h3 className="text-lg font-semibold">{data.title}</h3>}
        {data.subtitle && <p className="text-sm text-muted-foreground">{data.subtitle}</p>}
        {data.items.map((item: any, i: number) => (
          <div key={i} className="border rounded-md p-3 bg-background">
            <p className="text-sm font-medium mb-1">{item.q}</p>
            <p className="text-xs text-muted-foreground">{item.a}</p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.title && <h3 className="text-lg font-semibold">{data.title}</h3>}
      {data.subtitle && <p className="text-sm text-muted-foreground">{data.subtitle}</p>}
      {data.body && <p className="text-sm">{data.body}</p>}
      {data.ctaText && (
        <Button size="sm" variant="outline">{data.ctaText}</Button>
      )}
      {data.sections && data.sections.map((section: any, i: number) => (
        <div key={i} className="border rounded-md p-3 bg-background">
          <p className="text-sm font-medium mb-2">{section.title || section.type}</p>
          {section.items && (
            <div className={section.type === "stats" ? "flex gap-4 flex-wrap" : "space-y-1"}>
              {section.items.map((item: any, j: number) => (
                <div key={j} className={section.type === "stats" ? "text-center" : ""}>
                  {typeof item === "string" ? (
                    <p className="text-xs text-muted-foreground flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-green-500" />{item}</p>
                  ) : (
                    <>
                      <p className="text-lg font-semibold">{item.value}</p>
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
      {data.email && (
        <div className="border rounded-md p-3 bg-background space-y-1">
          <p className="text-xs text-muted-foreground">Contact Info</p>
          <p className="text-sm">{data.email}</p>
          {data.phone && <p className="text-sm">{data.phone}</p>}
          {data.address && <p className="text-sm">{data.address}</p>}
        </div>
      )}
      {data.showPlansGrid && (
        <div className="border rounded-md p-3 bg-background text-center">
          <p className="text-sm text-muted-foreground">Dynamic Plans Grid</p>
          <p className="text-xs text-muted-foreground">(Populated from plans database)</p>
        </div>
      )}
      {data.showContactForm && (
        <div className="border rounded-md p-3 bg-background">
          <p className="text-sm text-muted-foreground mb-2">Contact Form</p>
          <div className="space-y-2">
            <div className="h-8 bg-muted rounded" />
            <div className="h-8 bg-muted rounded" />
            <div className="h-16 bg-muted rounded" />
          </div>
        </div>
      )}
      {data.lastUpdated && <p className="text-xs text-muted-foreground">Last updated: {data.lastUpdated}</p>}
      {data.footnote && <p className="text-xs text-muted-foreground italic">{data.footnote}</p>}
    </div>
  );
}
