import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Bell, Send, Clock, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function RemindersPage() {
  const { toast } = useToast();
  const { data: reminders, isLoading } = useQuery<any[]>({
    queryKey: ["/api/reminders"],
  });

  const sendMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/reminders/${id}/send`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reminders"] });
      toast({ title: "Reminder sent" });
    },
  });

  const statusColor = (status: string) => {
    switch (status) {
      case "sent": return "default";
      case "scheduled": return "secondary";
      case "failed": return "destructive";
      default: return "outline";
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "sent": return <CheckCircle2 className="h-3.5 w-3.5" />;
      case "scheduled": return <Clock className="h-3.5 w-3.5" />;
      case "failed": return <XCircle className="h-3.5 w-3.5" />;
      default: return <Bell className="h-3.5 w-3.5" />;
    }
  };

  const escalationLabel = (level: number) => {
    switch (level) {
      case 1: return "Day 3 - Gentle";
      case 2: return "Day 7 - Standard";
      case 3: return "Day 14 - Urgent";
      default: return `Level ${level}`;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-reminders-title">Payment Reminders</h1>
          <p className="text-sm text-muted-foreground">Automated payment reminder workflow</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "Scheduled", count: (reminders || []).filter((r: any) => r.status === "scheduled").length, icon: Clock, color: "text-chart-4" },
          { label: "Sent", count: (reminders || []).filter((r: any) => r.status === "sent").length, icon: Send, color: "text-chart-2" },
          { label: "Failed", count: (reminders || []).filter((r: any) => r.status === "failed").length, icon: XCircle, color: "text-destructive" },
          { label: "Cancelled", count: (reminders || []).filter((r: any) => r.status === "cancelled").length, icon: AlertTriangle, color: "text-muted-foreground" },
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
            <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : (reminders || []).length === 0 ? (
            <div className="text-center py-12">
              <Bell className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No reminders configured</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Escalation</TableHead>
                    <TableHead>Scheduled</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Sent</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(reminders || []).map((reminder: any) => (
                    <TableRow key={reminder.id} data-testid={`row-reminder-${reminder.id}`}>
                      <TableCell className="text-sm font-medium">{reminder.userName || "Unknown"}</TableCell>
                      <TableCell className="text-sm">{"\u00a3"}{Number(reminder.paymentAmount || 0).toFixed(2)}</TableCell>
                      <TableCell><Badge variant="secondary" className="text-[10px] capitalize">{reminder.reminderType}</Badge></TableCell>
                      <TableCell className="text-xs">{escalationLabel(reminder.escalationLevel)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {reminder.scheduledDate ? new Date(reminder.scheduledDate).toLocaleDateString("en-GB") : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusColor(reminder.status)} className="text-[10px] gap-1">
                          {statusIcon(reminder.status)}
                          {reminder.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {reminder.sentAt ? new Date(reminder.sentAt).toLocaleDateString("en-GB") : "-"}
                      </TableCell>
                      <TableCell>
                        {reminder.status === "scheduled" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => sendMutation.mutate(reminder.id)}
                            disabled={sendMutation.isPending}
                            data-testid={`button-send-reminder-${reminder.id}`}
                          >
                            <Send className="h-3 w-3 mr-1" /> Send
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
