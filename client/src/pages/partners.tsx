import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Building2, Plus, Users, HandCoins, TrendingUp, Eye } from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function PartnersPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    companyName: "", contactEmail: "", contactPhone: "",
    commissionRate: "10", commissionType: "percentage", tier: "silver",
  });

  const { data: partners, isLoading } = useQuery<any[]>({ queryKey: ["/api/partners"] });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/partners", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partners"] });
      setDialogOpen(false);
      toast({ title: "Partner created successfully" });
    },
  });

  const tierColor = (tier: string) => {
    switch (tier) {
      case "gold": return "default";
      case "platinum": return "secondary";
      default: return "outline";
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-partners-title">Partner Management</h1>
          <p className="text-sm text-muted-foreground">Manage partner accounts and commissions</p>
        </div>
        <Button onClick={() => setDialogOpen(true)} data-testid="button-add-partner">
          <Plus className="h-4 w-4 mr-2" /> Add Partner
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Building2 className="h-5 w-5 text-chart-1" />
            <div>
              <p className="text-2xl font-bold text-foreground">{(partners || []).length}</p>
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
                    <TableHead>Status</TableHead>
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
                        <Badge variant={partner.isActive ? "default" : "destructive"} className="text-[10px]">
                          {partner.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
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
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={() => createMutation.mutate(form)}
              disabled={createMutation.isPending}
              data-testid="button-save-partner"
            >
              Create Partner
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
