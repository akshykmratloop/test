import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { ThemeProvider } from "@/lib/theme";
import { AuthProvider, useAuth } from "@/lib/auth";
import { Skeleton } from "@/components/ui/skeleton";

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
import UserManagementPage from "@/pages/user-management";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={DashboardPage} />
      <Route path="/customers" component={CustomersPage} />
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
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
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
