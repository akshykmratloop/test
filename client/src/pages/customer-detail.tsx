import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  User,
  CreditCard,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Shield,
  Smartphone,
  Activity,
  MessageSquare,
  FileText,
  Globe,
  Signal,
  Hash,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronRight,
  Wallet,
  BarChart3,
} from "lucide-react";
import { useState } from "react";
import type { User as UserType, Subscription, UsageRecord, Payment, KycRecord } from "@shared/schema";

interface EnrichedSubscription extends Subscription {
  planName: string;
  monthlyPrice?: string;
  planType?: string;
  dataLimitMb?: number;
  voiceMinutesAllowed?: number;
  smsLimit?: number;
  validityDays?: number;
  currency?: string;
}

interface CustomerData {
  customer: UserType;
  kyc: KycRecord | null;
  subscriptions: EnrichedSubscription[];
  usageRecords: UsageRecord[];
  payments: Payment[];
  partnerName: string | null;
}

type TabValue = "summary" | "account" | "number" | "history" | "payments" | "comments";

const tabItems: { value: TabValue; label: string; icon: typeof User }[] = [
  { value: "summary", label: "Customer Summary", icon: User },
  { value: "account", label: "Account Details", icon: FileText },
  { value: "number", label: "Number Details", icon: Phone },
  { value: "history", label: "Account History", icon: Clock },
  { value: "payments", label: "Payment Details", icon: CreditCard },
  { value: "comments", label: "Agent Comments", icon: MessageSquare },
];

function kycStatusConfig(status: string) {
  switch (status) {
    case "verified": return { variant: "default" as const, icon: CheckCircle2, label: "Verified" };
    case "submitted": return { variant: "secondary" as const, icon: AlertCircle, label: "Submitted" };
    case "rejected": return { variant: "destructive" as const, icon: XCircle, label: "Rejected" };
    default: return { variant: "outline" as const, icon: AlertCircle, label: "Pending" };
  }
}

function paymentStatusConfig(status: string) {
  switch (status) {
    case "completed": return { variant: "default" as const, label: "Completed" };
    case "pending": return { variant: "secondary" as const, label: "Pending" };
    case "failed": return { variant: "destructive" as const, label: "Failed" };
    default: return { variant: "outline" as const, label: status };
  }
}

function InfoRow({ label, value, icon: Icon }: { label: string; value: string | null | undefined; icon?: typeof User }) {
  return (
    <div className="flex items-start gap-3 py-2">
      {Icon && <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />}
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate" data-testid={`text-info-${label.toLowerCase().replace(/\s+/g, "-")}`}>{value || "N/A"}</p>
      </div>
    </div>
  );
}

function SummaryTab({ data }: { data: CustomerData }) {
  const { customer, kyc, subscriptions } = data;
  const kycConfig = kycStatusConfig(kyc?.status || "pending");
  const activeSub = subscriptions.find((s) => s.isActive);

  return (
    <div className="space-y-6" data-testid="tab-content-summary">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <User className="h-4 w-4" /> Customer Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <InfoRow label="Customer Ref" value={customer.id.slice(0, 8).toUpperCase()} icon={Hash} />
            <InfoRow label="Customer Name" value={`${customer.firstName} ${customer.lastName}`} icon={User} />
            <InfoRow label="Username" value={`@${customer.username}`} />
            <InfoRow label="Email" value={customer.email} icon={Mail} />
            <InfoRow label="Phone" value={customer.phone} icon={Phone} />
            <InfoRow label="Date of Birth" value={kyc?.dateOfBirth || "Not provided"} icon={Calendar} />
            <InfoRow label="Country" value={customer.countryCode} icon={Globe} />
            <InfoRow label="Currency" value={customer.currency} icon={Wallet} />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Wallet className="h-4 w-4" /> Billing Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <InfoRow label="Active Plan" value={activeSub?.planName || "No active plan"} />
              <InfoRow label="Monthly Price" value={activeSub ? `${activeSub.currency || "GBP"} ${activeSub.monthlyPrice || "0.00"}` : "N/A"} />
              <InfoRow label="Billing Cycle" value={activeSub?.validityDays ? `${activeSub.validityDays} days` : "N/A"} />
              <InfoRow label="Partner" value={data.partnerName || "Direct"} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Shield className="h-4 w-4" /> KYC Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 mb-3">
                <Badge variant={kycConfig.variant} data-testid="badge-kyc-status">
                  <kycConfig.icon className="h-3 w-3 mr-1" />
                  {kycConfig.label}
                </Badge>
                {kyc?.verifiedAt && (
                  <span className="text-xs text-muted-foreground">
                    Verified {new Date(kyc.verifiedAt).toLocaleDateString("en-GB")}
                  </span>
                )}
              </div>
              {kyc && (
                <div className="space-y-1">
                  <InfoRow label="Document Type" value={kyc.documentType} icon={FileText} />
                  <InfoRow label="Document Number" value={kyc.documentNumber} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <BarChart3 className="h-4 w-4" /> Other Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 rounded-md bg-muted/50">
              <p className="text-2xl font-bold" data-testid="text-total-subscriptions">{subscriptions.length}</p>
              <p className="text-xs text-muted-foreground">Subscriptions</p>
            </div>
            <div className="text-center p-3 rounded-md bg-muted/50">
              <p className="text-2xl font-bold" data-testid="text-total-usage-records">{data.usageRecords.length}</p>
              <p className="text-xs text-muted-foreground">Usage Records</p>
            </div>
            <div className="text-center p-3 rounded-md bg-muted/50">
              <p className="text-2xl font-bold" data-testid="text-total-payments">{data.payments.length}</p>
              <p className="text-xs text-muted-foreground">Payments</p>
            </div>
            <div className="text-center p-3 rounded-md bg-muted/50">
              <p className="text-2xl font-bold" data-testid="text-account-status">
                {customer.isActive ? "Active" : "Inactive"}
              </p>
              <p className="text-xs text-muted-foreground">Account Status</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AccountTab({ data }: { data: CustomerData }) {
  const { customer, kyc } = data;

  return (
    <div className="space-y-4" data-testid="tab-content-account">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <User className="h-4 w-4" /> Customer Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <InfoRow label="Account Number" value={customer.id.slice(0, 8).toUpperCase()} />
            <InfoRow label="First Name" value={customer.firstName} />
            <InfoRow label="Last Name" value={customer.lastName} />
            <InfoRow label="Username" value={customer.username} />
            <InfoRow label="Email Address" value={customer.email} icon={Mail} />
            <InfoRow label="Contact Number" value={customer.phone} icon={Phone} />
            <InfoRow label="Date of Birth" value={kyc?.dateOfBirth} icon={Calendar} />
            <InfoRow label="Account Created" value={customer.createdAt ? new Date(customer.createdAt).toLocaleDateString("en-GB") : undefined} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <MapPin className="h-4 w-4" /> Address
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <InfoRow label="Address Line 1" value={kyc?.addressLine1} />
            <InfoRow label="Address Line 2" value={kyc?.addressLine2} />
            <InfoRow label="City / Town" value={kyc?.city} />
            <InfoRow label="County / State" value={kyc?.state} />
            <InfoRow label="Postcode" value={kyc?.postalCode} />
            <InfoRow label="Country" value={kyc?.country || customer.countryCode} icon={Globe} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Shield className="h-4 w-4" /> KYC Documents
          </CardTitle>
        </CardHeader>
        <CardContent>
          {kyc ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <InfoRow label="Document Type" value={kyc.documentType} icon={FileText} />
              <InfoRow label="Document Number" value={kyc.documentNumber} />
              <InfoRow label="Status" value={kyc.status} icon={Shield} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No KYC documents on file</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function NumberTab({ data }: { data: CustomerData }) {
  const { subscriptions, usageRecords } = data;

  const getUsageSummary = (subId: string) => {
    const records = usageRecords.filter((r) => r.subscriptionId === subId);
    return {
      totalDataMb: records.reduce((sum, r) => sum + parseFloat(String(r.dataMb || "0")), 0),
      totalVoice: records.reduce((sum, r) => sum + parseFloat(String(r.voiceMinutes || "0")), 0),
      totalSms: records.reduce((sum, r) => sum + r.smsCount, 0),
      totalIntl: records.reduce((sum, r) => sum + parseFloat(String(r.intlMinutes || "0")), 0),
      totalCost: records.reduce((sum, r) => sum + parseFloat(String(r.totalCost || "0")), 0),
    };
  };

  if (subscriptions.length === 0) {
    return (
      <div className="text-center py-12" data-testid="tab-content-number">
        <Smartphone className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <p className="text-muted-foreground">No active subscriptions</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="tab-content-number">
      {subscriptions.map((sub) => {
        const usage = getUsageSummary(sub.id);
        const dataLimitMb = sub.dataLimitMb || 0;
        const voiceLimit = sub.voiceMinutesAllowed || 0;
        const smsLimitVal = sub.smsLimit || 0;
        const dataPercent = dataLimitMb > 0 ? Math.min((usage.totalDataMb / dataLimitMb) * 100, 100) : 0;
        const voicePercent = voiceLimit > 0 ? Math.min((usage.totalVoice / voiceLimit) * 100, 100) : 0;
        const smsPercent = smsLimitVal > 0 ? Math.min((usage.totalSms / smsLimitVal) * 100, 100) : 0;

        return (
          <Card key={sub.id} data-testid={`card-subscription-${sub.id}`}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Smartphone className="h-4 w-4" />
                  {sub.simNumber || "No SIM"} [{sub.planType || "Mobile"}]
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant={sub.isActive ? "default" : "destructive"} className="text-[10px]">
                    {sub.simStatus}
                  </Badge>
                  <Badge variant="secondary" className="text-[10px]">
                    {sub.orderStatus}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Details</h4>
                  <InfoRow label="SIM Number" value={sub.simNumber} icon={Hash} />
                  <InfoRow label="Plan" value={sub.planName} icon={Signal} />
                  <InfoRow label="Plan Type" value={sub.planType || "base"} />
                  <InfoRow label="Monthly Price" value={`${sub.currency || "GBP"} ${sub.monthlyPrice || "0.00"}`} />
                  <InfoRow label="Validity" value={sub.validityDays ? `${sub.validityDays} days` : "Monthly"} />
                  <InfoRow label="Port Type" value={sub.portType === "port_in" ? "Port In" : sub.portType === "port_out" ? "Port Out" : "New Line"} />
                  <InfoRow label="Start Date" value={sub.startDate ? new Date(sub.startDate).toLocaleDateString("en-GB") : undefined} icon={Calendar} />
                  <InfoRow label="End Date" value={sub.endDate ? new Date(sub.endDate).toLocaleDateString("en-GB") : "Ongoing"} />
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Bundle Usage</h4>

                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-muted-foreground">Data</span>
                        <span className="text-xs font-medium" data-testid="text-data-usage">
                          {usage.totalDataMb.toFixed(1)} MB / {dataLimitMb > 0 ? `${dataLimitMb.toFixed(0)} MB` : "Unlimited"}
                        </span>
                      </div>
                      <Progress value={dataLimitMb > 0 ? dataPercent : 0} className="h-2" data-testid="progress-data" />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-muted-foreground">Voice</span>
                        <span className="text-xs font-medium" data-testid="text-voice-usage">
                          {usage.totalVoice.toFixed(0)} min / {voiceLimit > 0 ? `${voiceLimit} min` : "Unlimited"}
                        </span>
                      </div>
                      <Progress value={voiceLimit > 0 ? voicePercent : 0} className="h-2" data-testid="progress-voice" />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-muted-foreground">SMS</span>
                        <span className="text-xs font-medium" data-testid="text-sms-usage">
                          {usage.totalSms} / {smsLimitVal > 0 ? smsLimitVal : "Unlimited"}
                        </span>
                      </div>
                      <Progress value={smsLimitVal > 0 ? smsPercent : 0} className="h-2" data-testid="progress-sms" />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-muted-foreground">International</span>
                        <span className="text-xs font-medium" data-testid="text-intl-usage">
                          {usage.totalIntl.toFixed(0)} min
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Total Usage Cost</span>
                      <span className="text-sm font-bold" data-testid="text-total-cost">
                        {sub.currency || "GBP"} {usage.totalCost.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Services</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {["Mobile Data", "Voice Calls", "SMS", "International Calls"].map((service) => (
                    <div key={service} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-chart-2" />
                      <span className="text-xs">{service}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function HistoryTab({ data }: { data: CustomerData }) {
  const { subscriptions, payments, usageRecords } = data;

  const events: { date: Date; type: string; description: string; detail?: string }[] = [];

  subscriptions.forEach((sub) => {
    events.push({
      date: new Date(sub.createdAt),
      type: "subscription",
      description: `Subscribed to ${sub.planName}`,
      detail: `SIM: ${sub.simNumber || "N/A"} | Status: ${sub.orderStatus}`,
    });
    if (sub.startDate && String(sub.startDate) !== String(sub.createdAt)) {
      events.push({
        date: new Date(sub.startDate),
        type: "activation",
        description: `Service activated - ${sub.planName}`,
        detail: `Port Type: ${sub.portType === "port_in" ? "Port In" : sub.portType === "port_out" ? "Port Out" : "New Line"}`,
      });
    }
  });

  payments.forEach((p) => {
    events.push({
      date: new Date(p.createdAt),
      type: "payment",
      description: `Payment ${p.status}: ${p.currency} ${p.amount}`,
      detail: p.description || `Ref: ${p.transactionRef || "N/A"}`,
    });
  });

  const recentUsageDates = new Set<string>();
  usageRecords.forEach((u) => {
    const dateKey = new Date(u.date).toLocaleDateString("en-GB");
    if (!recentUsageDates.has(dateKey)) {
      recentUsageDates.add(dateKey);
      events.push({
        date: new Date(u.date),
        type: "usage",
        description: `Usage recorded`,
        detail: `Data: ${parseFloat(String(u.dataMb)).toFixed(1)} MB | Voice: ${parseFloat(String(u.voiceMinutes)).toFixed(0)} min | SMS: ${u.smsCount}`,
      });
    }
  });

  events.sort((a, b) => b.date.getTime() - a.date.getTime());

  const typeConfig: Record<string, { icon: typeof Activity; color: string }> = {
    subscription: { icon: Smartphone, color: "text-chart-1" },
    activation: { icon: Signal, color: "text-chart-2" },
    payment: { icon: CreditCard, color: "text-chart-3" },
    usage: { icon: Activity, color: "text-chart-4" },
  };

  return (
    <div data-testid="tab-content-history">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4" /> Account History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No account history available</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40px]"></TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.slice(0, 50).map((event, i) => {
                    const config = typeConfig[event.type] || { icon: Activity, color: "text-muted-foreground" };
                    const EventIcon = config.icon;
                    return (
                      <TableRow key={i} data-testid={`row-history-${i}`}>
                        <TableCell>
                          <EventIcon className={`h-4 w-4 ${config.color}`} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {event.date.toLocaleDateString("en-GB")} {event.date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                        </TableCell>
                        <TableCell className="text-sm font-medium">{event.description}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{event.detail}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function PaymentsTab({ data }: { data: CustomerData }) {
  const { payments } = data;

  const totalPaid = payments
    .filter((p) => p.status === "completed")
    .reduce((sum, p) => sum + parseFloat(String(p.amount)), 0);
  const totalPending = payments
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + parseFloat(String(p.amount)), 0);

  return (
    <div className="space-y-4" data-testid="tab-content-payments">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-2xl font-bold text-chart-2" data-testid="text-total-paid">{data.customer.currency} {totalPaid.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground">Total Paid</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-2xl font-bold text-chart-3" data-testid="text-total-pending">{data.customer.currency} {totalPending.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-2xl font-bold" data-testid="text-payment-count">{payments.length}</p>
            <p className="text-xs text-muted-foreground">Total Transactions</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <CreditCard className="h-4 w-4" /> Payment History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No payment records</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Method</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Ref</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p) => {
                    const config = paymentStatusConfig(p.status);
                    return (
                      <TableRow key={p.id} data-testid={`row-payment-${p.id}`}>
                        <TableCell className="text-sm">{p.paymentMethod || "N/A"}</TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(p.createdAt).toLocaleDateString("en-GB")}
                        </TableCell>
                        <TableCell className="text-sm">{p.description || "-"}</TableCell>
                        <TableCell className="text-sm font-medium">{p.currency} {parseFloat(String(p.amount)).toFixed(2)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{p.transactionRef || "-"}</TableCell>
                        <TableCell>
                          <Badge variant={config.variant} className="text-[10px]">{config.label}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CommentsTab({ data }: { data: CustomerData }) {
  const [comment, setComment] = useState("");

  return (
    <div className="space-y-4" data-testid="tab-content-comments">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <MessageSquare className="h-4 w-4" /> Agent Comments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground mb-4">
            <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No comments yet</p>
            <p className="text-xs mt-1">Add a comment below to start tracking customer interactions</p>
          </div>

          <div className="space-y-3 border-t pt-4">
            <Textarea
              placeholder="Add a comment about this customer..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="resize-none"
              rows={3}
              data-testid="input-agent-comment"
            />
            <div className="flex justify-end">
              <Button size="sm" disabled={!comment.trim()} data-testid="button-add-comment">
                Add Comment
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CustomerDetailPage() {
  const [, params] = useRoute("/customers/:id");
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<TabValue>("summary");
  const customerId = params?.id;

  const { data, isLoading, error } = useQuery<CustomerData>({
    queryKey: ["/api/customers", customerId],
    enabled: !!customerId,
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-3">
            <Skeleton className="h-96 w-full" />
          </div>
          <div className="col-span-9">
            <Skeleton className="h-96 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <Button variant="ghost" onClick={() => setLocation("/customers")} className="mb-4" data-testid="button-back-customers">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Customers
        </Button>
        <Card>
          <CardContent className="py-12 text-center">
            <XCircle className="h-12 w-12 mx-auto text-destructive mb-4" />
            <p className="text-lg font-semibold">Customer Not Found</p>
            <p className="text-sm text-muted-foreground mt-1">The customer you're looking for doesn't exist or you don't have access.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { customer, kyc } = data;
  const initials = `${(customer.firstName || "?")[0]}${(customer.lastName || "")[0] || ""}`.toUpperCase();
  const kycConfig = kycStatusConfig(kyc?.status || "pending");

  return (
    <div className="p-6 space-y-4" data-testid="page-customer-detail">
      <Button variant="ghost" onClick={() => setLocation("/customers")} data-testid="button-back-customers">
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Customers
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-3">
          <Card className="sticky top-20">
            <CardContent className="pt-6">
              <div className="text-center mb-4">
                <Avatar className="h-16 w-16 mx-auto mb-3">
                  <AvatarFallback className="text-lg">{initials}</AvatarFallback>
                </Avatar>
                <h2 className="text-base font-bold" data-testid="text-customer-name">{customer.firstName} {customer.lastName}</h2>
                <p className="text-xs text-muted-foreground" data-testid="text-customer-ref">{customer.id.slice(0, 8).toUpperCase()}</p>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <Badge variant={customer.isActive ? "default" : "destructive"} className="text-[10px]">
                    {customer.isActive ? "Active" : "Inactive"}
                  </Badge>
                  <Badge variant={kycConfig.variant} className="text-[10px]">
                    {kycConfig.label}
                  </Badge>
                </div>
              </div>

              <nav className="space-y-0.5">
                {tabItems.map((tab) => {
                  const TabIcon = tab.icon;
                  const isActive = activeTab === tab.value;
                  return (
                    <button
                      key={tab.value}
                      onClick={() => setActiveTab(tab.value)}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors text-left ${
                        isActive
                          ? "bg-primary text-primary-foreground font-medium"
                          : "text-muted-foreground hover-elevate"
                      }`}
                      data-testid={`tab-${tab.value}`}
                    >
                      <TabIcon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                      {isActive && <ChevronRight className="h-3 w-3 ml-auto shrink-0" />}
                    </button>
                  );
                })}
              </nav>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-9">
          <div className="mb-4">
            <h1 className="text-lg font-bold" data-testid="text-tab-title">
              {tabItems.find((t) => t.value === activeTab)?.label}
            </h1>
          </div>

          {activeTab === "summary" && <SummaryTab data={data} />}
          {activeTab === "account" && <AccountTab data={data} />}
          {activeTab === "number" && <NumberTab data={data} />}
          {activeTab === "history" && <HistoryTab data={data} />}
          {activeTab === "payments" && <PaymentsTab data={data} />}
          {activeTab === "comments" && <CommentsTab data={data} />}
        </div>
      </div>
    </div>
  );
}
