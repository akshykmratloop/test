import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { AlertTriangle, CheckCircle2, Search, RefreshCw, FileWarning } from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function ReconciliationPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [note, setNote] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: payments, isLoading } = useQuery<any[]>({
    queryKey: ["/api/payments/unreconciled"],
  });

  const reconcileMutation = useMutation({
    mutationFn: async ({ id, note }: { id: string; note: string }) => {
      await apiRequest("PATCH", `/api/payments/${id}/reconcile`, { discrepancyNote: note });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payments/unreconciled"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setDialogOpen(false);
      toast({ title: "Payment reconciled" });
    },
  });

  const filtered = (payments || []).filter((p: any) =>
    `${p.userName} ${p.transactionRef} ${p.description}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const unreconciledTotal = filtered.reduce((s: number, p: any) => s + Number(p.amount), 0);
  const discrepancyCount = filtered.filter((p: any) => p.discrepancyNote).length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-reconciliation-title">Payment Reconciliation</h1>
          <p className="text-sm text-muted-foreground">Match and verify payment transactions</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-chart-4" />
            <div>
              <p className="text-2xl font-bold text-foreground">{filtered.length}</p>
              <p className="text-xs text-muted-foreground">Unreconciled</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <FileWarning className="h-5 w-5 text-destructive" />
            <div>
              <p className="text-2xl font-bold text-foreground">{discrepancyCount}</p>
              <p className="text-xs text-muted-foreground">Discrepancies</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <RefreshCw className="h-5 w-5 text-chart-1" />
            <div>
              <p className="text-2xl font-bold text-foreground">{"\u00a3"}{unreconciledTotal.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Pending Amount</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="p-4 pb-0">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search transactions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-reconciliation"
            />
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {isLoading ? (
            <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="h-10 w-10 text-chart-2 mx-auto mb-3" />
              <p className="text-foreground font-medium">All payments reconciled</p>
              <p className="text-sm text-muted-foreground mt-1">No unmatched transactions</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Ref</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((payment: any) => (
                    <TableRow key={payment.id} data-testid={`row-reconcile-${payment.id}`}>
                      <TableCell className="text-sm font-medium">{payment.userName || "Unknown"}</TableCell>
                      <TableCell className="text-sm font-semibold">{"\u00a3"}{Number(payment.amount).toFixed(2)}</TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">{payment.transactionRef || "-"}</TableCell>
                      <TableCell className="text-sm">{payment.description || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={payment.status === "completed" ? "default" : "destructive"} className="text-[10px]">
                          {payment.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {payment.createdAt ? new Date(payment.createdAt).toLocaleDateString("en-GB") : "-"}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedPayment(payment);
                            setNote("");
                            setDialogOpen(true);
                          }}
                          data-testid={`button-reconcile-${payment.id}`}
                        >
                          Reconcile
                        </Button>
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
          <DialogHeader><DialogTitle>Reconcile Payment</DialogTitle></DialogHeader>
          {selectedPayment && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Customer:</span> <span className="font-medium ml-1">{selectedPayment.userName}</span></div>
                <div><span className="text-muted-foreground">Amount:</span> <span className="font-semibold ml-1">{"\u00a3"}{Number(selectedPayment.amount).toFixed(2)}</span></div>
                <div><span className="text-muted-foreground">Ref:</span> <span className="font-mono ml-1">{selectedPayment.transactionRef}</span></div>
                <div><span className="text-muted-foreground">Status:</span> <span className="ml-1">{selectedPayment.status}</span></div>
              </div>
              <div className="space-y-2">
                <Label>Notes / Discrepancy</Label>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add any notes or discrepancies..."
                  data-testid="input-reconcile-note"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={() => reconcileMutation.mutate({ id: selectedPayment.id, note })}
              disabled={reconcileMutation.isPending}
              data-testid="button-confirm-reconcile"
            >
              <CheckCircle2 className="h-4 w-4 mr-1" /> Confirm Reconciliation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
