import { Switch, Route } from "wouter";
import { queryClient, apiRequest } from "./lib/queryClient";
import { QueryClientProvider, useMutation } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { ThemeProvider } from "@/lib/theme";
import { AuthProvider, useAuth } from "@/lib/auth";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LogOut, Eye } from "lucide-react";
import { useLocation } from "wouter";

import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import CustomersPage from "@/pages/customers";
import KycPage from "@/pages/kyc";
import PlansPage from "@/pages/plans";
import UsagePage from "@/pages/usage";
import PartnersPage from "@/pages/partners";
import CommissionsPage from "@/pages/commissions";
import PaymentsPage from "@/pages/payments";
import ReconciliationPage from "@/pages/reconciliation";
import RemindersPage from "@/pages/reminders";
import ReportsPage from "@/pages/reports";
import CountriesPage from "@/pages/countries";
import CountryDashboardPage from "@/pages/country-dashboard";
import OnboardingPage from "@/pages/onboarding";
import SettingsPage from "@/pages/settings";
import CustomerDetailPage from "@/pages/customer-detail";
import UserManagementPage from "@/pages/user-management";
import PartnerApiPage from "@/pages/partner-api";
import AffiliatesPage from "@/pages/affiliates";
import PartnerProfilePage from "@/pages/partner-profile";
import ReferralPage from "@/pages/referral";
import IntegrationsPage from "@/pages/integrations";
import CmsPage from "@/pages/cms";
import NotFound from "@/pages/not-found";

function PartnerAwareDashboard() {
  const { user } = useAuth();
  const isPartner = user?.role === "partner";
  const isImpersonating = !!(user as any)?.impersonatedPartnerId;
  if (isPartner || isImpersonating) return <PartnerProfilePage />;
  return <DashboardPage />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={PartnerAwareDashboard} />
      <Route path="/partner-profile" component={PartnerProfilePage} />
      <Route path="/customers" component={CustomersPage} />
      <Route path="/customers/:id" component={CustomerDetailPage} />
      <Route path="/onboarding" component={OnboardingPage} />
      <Route path="/kyc" component={KycPage} />
      <Route path="/plans" component={PlansPage} />
      <Route path="/usage" component={UsagePage} />
      <Route path="/partners" component={PartnersPage} />
      <Route path="/commissions" component={CommissionsPage} />
      <Route path="/payments" component={PaymentsPage} />
      <Route path="/reconciliation" component={ReconciliationPage} />
      <Route path="/reminders" component={RemindersPage} />
      <Route path="/reports" component={ReportsPage} />
      <Route path="/countries" component={CountriesPage} />
      <Route path="/country/:code" component={CountryDashboardPage} />
      <Route path="/user-management" component={UserManagementPage} />
      <Route path="/partner-api" component={PartnerApiPage} />
      <Route path="/affiliates" component={AffiliatesPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/integrations" component={IntegrationsPage} />
      <Route path="/cms" component={CmsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function ImpersonationBanner() {
  const { user, refetchUser } = useAuth();
  const [, setLocation] = useLocation();

  const exitMutation = useMutation({
    mutationFn: async () => { await apiRequest("POST", "/api/admin/exit-impersonation"); },
    onSuccess: () => {
      queryClient.invalidateQueries();
      refetchUser();
      setLocation("/");
    },
  });

  if (!user?.impersonatedPartnerId) return null;

  return (
    <div className="bg-chart-1 text-white px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-sm" data-testid="banner-impersonation">
      <div className="flex items-center gap-2">
        <Eye className="h-4 w-4" />
        <span>Viewing as partner: <strong>{user.impersonatedPartnerName}</strong></span>
        <Badge variant="outline" className="text-[10px] border-white/50 text-white no-default-hover-elevate no-default-active-elevate">Partner Mode</Badge>
      </div>
      <Button size="sm" variant="outline" className="border-white/50 text-white" onClick={() => exitMutation.mutate()} data-testid="button-exit-impersonation">
        <LogOut className="h-3 w-3 mr-1" /> Exit Partner Mode
      </Button>
    </div>
  );
}

function AuthenticatedApp() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <ImpersonationBanner />
          <header className="flex items-center justify-between gap-2 p-2 border-b bg-background sticky top-0 z-50">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto">
            <Router />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();

  if (location.startsWith("/refer/")) {
    return <ReferralPage />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="space-y-4 w-64">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return <AuthenticatedApp />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
