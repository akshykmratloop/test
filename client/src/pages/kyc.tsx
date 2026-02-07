import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { FileCheck, CheckCircle2, XCircle, Eye, Clock, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function KycPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedKyc, setSelectedKyc] = useState<any>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const { data: kycRecords, isLoading } = useQuery<any[]>({
    queryKey: ["/api/kyc"],
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: string; reason?: string }) => {
      await apiRequest("PATCH", `/api/kyc/${id}`, { status, rejectionReason: reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kyc"] });
      setReviewOpen(false);
      toast({ title: "KYC record updated" });
    },
  });

  const statusColor = (status: string) => {
    switch (status) {
      case "verified": return "default";
      case "submitted": return "secondary";
      case "rejected": return "destructive";
      default: return "outline";
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "verified": return <CheckCircle2 className="h-3.5 w-3.5" />;
      case "submitted": return <Clock className="h-3.5 w-3.5" />;
      case "rejected": return <XCircle className="h-3.5 w-3.5" />;
      default: return <FileCheck className="h-3.5 w-3.5" />;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-kyc-title">KYC Verification</h1>
          <p className="text-sm text-muted-foreground">Manage customer identity verification</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "Pending", count: (kycRecords || []).filter((k: any) => k.status === "pending").length, icon: Clock, color: "text-muted-foreground" },
          { label: "Submitted", count: (kycRecords || []).filter((k: any) => k.status === "submitted").length, icon: FileCheck, color: "text-chart-4" },
          { label: "Verified", count: (kycRecords || []).filter((k: any) => k.status === "verified").length, icon: ShieldCheck, color: "text-chart-2" },
          { label: "Rejected", count: (kycRecords || []).filter((k: any) => k.status === "rejected").length, icon: XCircle, color: "text-destructive" },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
              <div>
                <p className="text-2xl font-bold text-foreground">{stat.count}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : (kycRecords || []).length === 0 ? (
            <div className="text-center py-12">
              <FileCheck className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No KYC records found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Document Type</TableHead>
                    <TableHead>Document No.</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(kycRecords || []).map((kyc: any) => (
                    <TableRow key={kyc.id} data-testid={`row-kyc-${kyc.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">
                              {(kyc.userName || "??").substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium">{kyc.userName || "Unknown"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{kyc.documentType || "-"}</TableCell>
                      <TableCell className="text-sm font-mono">{kyc.documentNumber || "-"}</TableCell>
                      <TableCell><Badge variant="secondary" className="text-[10px]">{kyc.country || "-"}</Badge></TableCell>
                      <TableCell>
                        <Badge variant={statusColor(kyc.status)} className="text-[10px] gap-1">
                          {statusIcon(kyc.status)}
                          {kyc.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {kyc.createdAt ? new Date(kyc.createdAt).toLocaleDateString("en-GB") : "-"}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => { setSelectedKyc(kyc); setReviewOpen(true); }}
                          data-testid={`button-review-kyc-${kyc.id}`}
                        >
                          <Eye className="h-4 w-4" />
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

      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>KYC Review</DialogTitle>
          </DialogHeader>
          {selectedKyc && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">Name:</span> <span className="font-medium ml-1">{selectedKyc.userName}</span></div>
                <div><span className="text-muted-foreground">Document:</span> <span className="font-medium ml-1">{selectedKyc.documentType}</span></div>
                <div><span className="text-muted-foreground">Doc Number:</span> <span className="font-mono ml-1">{selectedKyc.documentNumber}</span></div>
                <div><span className="text-muted-foreground">DOB:</span> <span className="ml-1">{selectedKyc.dateOfBirth}</span></div>
                <div className="col-span-2"><span className="text-muted-foreground">Address:</span> <span className="ml-1">{selectedKyc.addressLine1}, {selectedKyc.city}, {selectedKyc.postalCode}</span></div>
              </div>
              {user?.role === "admin" && selectedKyc.status !== "verified" && (
                <div className="space-y-2">
                  <Label>Rejection Reason (if rejecting)</Label>
                  <Textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Enter reason for rejection..."
                    data-testid="input-kyc-reject-reason"
                  />
                </div>
              )}
            </div>
          )}
          {user?.role === "admin" && selectedKyc?.status !== "verified" && (
            <DialogFooter className="gap-2">
              <Button
                variant="destructive"
                onClick={() => updateMutation.mutate({ id: selectedKyc.id, status: "rejected", reason: rejectReason })}
                disabled={updateMutation.isPending}
                data-testid="button-reject-kyc"
              >
                <XCircle className="h-4 w-4 mr-1" /> Reject
              </Button>
              <Button
                onClick={() => updateMutation.mutate({ id: selectedKyc.id, status: "verified" })}
                disabled={updateMutation.isPending}
                data-testid="button-approve-kyc"
              >
                <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
