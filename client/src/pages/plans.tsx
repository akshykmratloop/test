import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Smartphone, Wifi, Phone, MessageSquare, Globe2, Check } from "lucide-react";
import type { Plan } from "@shared/schema";
import { useAuth } from "@/lib/auth";

function formatData(mb: number) {
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} GB` : `${mb} MB`;
}

export default function PlansPage() {
  const { user } = useAuth();
  const { data: plans, isLoading } = useQuery<Plan[]>({
    queryKey: ["/api/plans"],
  });

  const { data: subscription } = useQuery<any>({
    queryKey: ["/api/subscriptions/my"],
    enabled: user?.role === "customer",
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-80" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-plans-title">Plans & SIM</h1>
          <p className="text-sm text-muted-foreground">
            {user?.role === "customer" ? "Manage your plan and SIM" : "Manage mobile plans"}
          </p>
        </div>
      </div>

      {subscription && (
        <Card className="border-primary/30">
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
                  <Smartphone className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Current Plan: {subscription.planName}</p>
                  <p className="text-xs text-muted-foreground">SIM: {subscription.simNumber || "Not assigned"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={subscription.simStatus === "active" ? "default" : "secondary"}>
                  {subscription.simStatus}
                </Badge>
                <span className="text-lg font-bold text-foreground">
                  {subscription.currency === "GBP" ? "\u00a3" : subscription.currency === "USD" ? "$" : subscription.currency === "AUD" ? "A$" : "\u20b9"}
                  {subscription.monthlyPrice}/mo
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(plans || []).map((plan, i) => {
          const isCurrentPlan = subscription?.planId === plan.id;
          const sym = plan.currency === "GBP" ? "\u00a3" : plan.currency === "USD" ? "$" : plan.currency === "AUD" ? "A$" : "\u20b9";
          return (
            <Card key={plan.id} className={isCurrentPlan ? "border-primary/40" : ""} data-testid={`card-plan-${plan.id}`}>
              <CardHeader className="p-5 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                  {isCurrentPlan && <Badge>Current</Badge>}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{plan.description}</p>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="mb-4">
                  <span className="text-3xl font-bold text-foreground">{sym}{plan.monthlyPrice}</span>
                  <span className="text-sm text-muted-foreground">/month</span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Wifi className="h-4 w-4 text-chart-1" />
                    <span className="text-sm text-foreground">{formatData(plan.dataLimitMb)} Data</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-chart-2" />
                    <span className="text-sm text-foreground">{plan.voiceMinutes} Voice Minutes</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-4 w-4 text-chart-3" />
                    <span className="text-sm text-foreground">{plan.smsLimit} SMS</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Globe2 className="h-4 w-4 text-chart-4" />
                    <span className="text-sm text-foreground">{plan.intlMinutes} Intl. Minutes</span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t">
                  <div className="space-y-1.5 text-xs text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Data overage</span>
                      <span>{sym}{plan.dataRatePerMb}/MB</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Voice overage</span>
                      <span>{sym}{plan.voiceRatePerMin}/min</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Intl. call rate</span>
                      <span>{sym}{plan.intlRatePerMin}/min</span>
                    </div>
                  </div>
                </div>

                {user?.role === "customer" && !isCurrentPlan && (
                  <Button className="w-full mt-4" data-testid={`button-select-plan-${plan.id}`}>
                    Select Plan
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
