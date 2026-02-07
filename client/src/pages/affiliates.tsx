import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Link2, Users, TrendingUp, DollarSign, MousePointerClick, Copy, RefreshCw, Eye, UserPlus, ArrowUpRight, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function AffiliatesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPartner, setSelectedPartner] = useState<any>(null);
  const [referralDialogOpen, setReferralDialogOpen] = useState(false);

  const { data, isLoading } = useQuery<any>({
    queryKey: ["/api/affiliates/summary"],
  });

  const { data: referrals, isLoading: referralsLoading } = useQuery<any[]>({
    queryKey: ["/api/affiliates", selectedPartner?.partnerId, "referrals"],
    queryFn: async () => {
      const res = await fetch(`/api/affiliates/${selectedPartner.partnerId}/referrals`, { credentials: "include" });
      return res.json();
    },
    enabled: !!selectedPartner,
  });

  const generateCodeMutation = useMutation({
    mutationFn: async (partnerId: string) => {
      const res = await apiRequest("POST", `/api/affiliates/generate-code/${partnerId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/affiliates/summary"] });
      toast({ title: "Affiliate code generated successfully" });
    },
  });

  const baseUrl = window.location.origin;

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard" });
  }

  const summary = data?.summary || {};
  const partners = (data?.partners || []).filter((p: any) =>
    p.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.affiliateCode || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-affiliates-title">Affiliate Program</h1>
          <p className="text-sm text-muted-foreground">Manage partner affiliate links and track referral performance</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Users className="h-5 w-5 text-chart-1" />
            <div>
              <p className="text-2xl font-bold text-foreground" data-testid="text-affiliate-partners">{summary.totalPartners || 0}</p>
              <p className="text-xs text-muted-foreground">Active Affiliates</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <MousePointerClick className="h-5 w-5 text-chart-2" />
            <div>
              <p className="text-2xl font-bold text-foreground" data-testid="text-affiliate-clicks">{summary.totalClicks || 0}</p>
              <p className="text-xs text-muted-foreground">Total Clicks</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <TrendingUp className="h-5 w-5 text-chart-3" />
            <div>
              <p className="text-2xl font-bold text-foreground" data-testid="text-affiliate-conversions">{summary.totalConversions || 0}</p>
              <p className="text-xs text-muted-foreground">Conversions ({summary.conversionRate || "0.0"}%)</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <DollarSign className="h-5 w-5 text-chart-4" />
            <div>
              <p className="text-2xl font-bold text-foreground" data-testid="text-affiliate-revenue">{"\u00a3"}{Number(summary.totalRevenue || 0).toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Attributed Revenue</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-2">
          <CardTitle className="text-base font-semibold">Partner Affiliate Links</CardTitle>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search partners..."
              className="pl-8 w-60"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              data-testid="input-affiliate-search"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Partner</TableHead>
                <TableHead>Affiliate Code</TableHead>
                <TableHead>Affiliate Link</TableHead>
                <TableHead className="text-center">Clicks</TableHead>
                <TableHead className="text-center">Signups</TableHead>
                <TableHead className="text-center">Conversions</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Commissions</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {partners.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                    No affiliate partners found. Generate affiliate codes for partners to get started.
                  </TableCell>
                </TableRow>
              )}
              {partners.map((p: any) => (
                <TableRow key={p.partnerId} data-testid={`row-affiliate-${p.partnerId}`}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {p.logoUrl ? (
                        <img src={p.logoUrl} alt="" className="h-7 w-7 rounded-full object-cover" />
                      ) : (
                        <div
                          className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
                          style={{ backgroundColor: p.colorTheme || "#3b82f6" }}
                        >
                          {p.companyName.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-sm text-foreground">{p.companyName}</p>
                        <Badge variant="outline" className="text-[10px]">{p.tier}</Badge>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {p.affiliateCode ? (
                      <code className="bg-muted px-2 py-0.5 rounded text-xs font-mono" data-testid={`text-code-${p.partnerId}`}>{p.affiliateCode}</code>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not generated</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {p.affiliateCode ? (
                      <div className="flex items-center gap-1">
                        <code className="bg-muted px-2 py-0.5 rounded text-[10px] font-mono max-w-40 truncate" data-testid={`text-link-${p.partnerId}`}>
                          {baseUrl}/refer/{p.affiliateCode}
                        </code>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button size="icon" variant="ghost" onClick={() => copyToClipboard(`${baseUrl}/refer/${p.affiliateCode}`)} data-testid={`button-copy-link-${p.partnerId}`}>
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Copy affiliate link</TooltipContent>
                        </Tooltip>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center font-medium">{p.clicks}</TableCell>
                  <TableCell className="text-center font-medium">{p.signups}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={p.conversions > 0 ? "default" : "secondary"}>{p.conversions}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">{"\u00a3"}{Number(p.revenue).toLocaleString()}</TableCell>
                  <TableCell className="text-right font-medium">{"\u00a3"}{Number(p.commissions).toLocaleString()}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      {!p.affiliateCode ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => generateCodeMutation.mutate(p.partnerId)}
                              disabled={generateCodeMutation.isPending}
                              data-testid={`button-generate-code-${p.partnerId}`}
                            >
                              <Link2 className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Generate affiliate code</TooltipContent>
                        </Tooltip>
                      ) : (
                        <>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => generateCodeMutation.mutate(p.partnerId)}
                                disabled={generateCodeMutation.isPending}
                                data-testid={`button-regenerate-code-${p.partnerId}`}
                              >
                                <RefreshCw className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Regenerate code</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => { setSelectedPartner(p); setReferralDialogOpen(true); }}
                                data-testid={`button-view-referrals-${p.partnerId}`}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>View referrals</TooltipContent>
                          </Tooltip>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">How Affiliate Tracking Works</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="h-7 w-7 rounded-full bg-chart-1/10 flex items-center justify-center shrink-0">
                <Link2 className="h-3.5 w-3.5 text-chart-1" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Generate Affiliate Link</p>
                <p className="text-xs text-muted-foreground">Each partner gets a unique referral code and shareable link</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-7 w-7 rounded-full bg-chart-2/10 flex items-center justify-center shrink-0">
                <MousePointerClick className="h-3.5 w-3.5 text-chart-2" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Track Clicks</p>
                <p className="text-xs text-muted-foreground">When prospects click the link, clicks are automatically tracked</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-7 w-7 rounded-full bg-chart-3/10 flex items-center justify-center shrink-0">
                <UserPlus className="h-3.5 w-3.5 text-chart-3" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Convert & Earn</p>
                <p className="text-xs text-muted-foreground">Signups are attributed to the partner and commissions are calculated automatically</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-7 w-7 rounded-full bg-chart-4/10 flex items-center justify-center shrink-0">
                <ArrowUpRight className="h-3.5 w-3.5 text-chart-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Revenue Attribution</p>
                <p className="text-xs text-muted-foreground">All revenue from referred customers is tracked for ROI analysis</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Program Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Active Affiliates</span>
              <span className="text-sm font-medium text-foreground">{summary.totalPartners || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Clicks</span>
              <span className="text-sm font-medium text-foreground">{summary.totalClicks || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Signups</span>
              <span className="text-sm font-medium text-foreground">{summary.totalSignups || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Conversions</span>
              <span className="text-sm font-medium text-foreground">{summary.totalConversions || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Conversion Rate</span>
              <span className="text-sm font-medium text-foreground">{summary.conversionRate || "0.0"}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Revenue</span>
              <span className="text-sm font-bold text-foreground">{"\u00a3"}{Number(summary.totalRevenue || 0).toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Commissions Paid</span>
              <span className="text-sm font-bold text-foreground">{"\u00a3"}{Number(summary.totalCommissions || 0).toLocaleString()}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={referralDialogOpen} onOpenChange={setReferralDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Referrals - {selectedPartner?.companyName}</DialogTitle>
          </DialogHeader>
          {selectedPartner && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Affiliate Code:</span>
                  <code className="bg-muted px-2 py-0.5 rounded font-mono text-xs">{selectedPartner.affiliateCode}</code>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Link:</span>
                  <code className="bg-muted px-2 py-0.5 rounded font-mono text-xs">{baseUrl}/refer/{selectedPartner.affiliateCode}</code>
                  <Button size="icon" variant="ghost" onClick={() => copyToClipboard(`${baseUrl}/refer/${selectedPartner.affiliateCode}`)} data-testid="button-copy-dialog-link">
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-lg font-bold text-foreground">{selectedPartner.clicks}</p>
                    <p className="text-xs text-muted-foreground">Clicks</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-lg font-bold text-foreground">{selectedPartner.signups}</p>
                    <p className="text-xs text-muted-foreground">Signups</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-lg font-bold text-foreground">{selectedPartner.conversions}</p>
                    <p className="text-xs text-muted-foreground">Conversions</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-lg font-bold text-foreground">{"\u00a3"}{Number(selectedPartner.revenue).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Revenue</p>
                  </CardContent>
                </Card>
              </div>
              {referralsLoading ? (
                <Skeleton className="h-32" />
              ) : referrals && referrals.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="text-right">Commission</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {referrals.map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-sm">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge variant={r.status === "converted" ? "default" : r.status === "signed_up" ? "secondary" : "outline"}>
                            {r.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{r.referredEmail || "-"}</TableCell>
                        <TableCell className="text-right text-sm">{"\u00a3"}{Number(r.attributedRevenue || 0).toLocaleString()}</TableCell>
                        <TableCell className="text-right text-sm">{"\u00a3"}{Number(r.commissionEarned || 0).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  No referrals yet for this partner. Share the affiliate link to start tracking.
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
