import { useLocation, Link } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  LayoutDashboard, Users, UserPlus, CreditCard, FileCheck, BarChart3,
  Settings, Globe, LogOut, Smartphone, Activity, AlertTriangle,
  Building2, HandCoins, Bell, UserCog, Code, Link2, Plug, FileText
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarHeader, SidebarFooter
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const adminMenuItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Customers", url: "/customers", icon: Users },
  { title: "Onboarding", url: "/onboarding", icon: UserPlus },
  { title: "KYC Verification", url: "/kyc", icon: FileCheck },
  { title: "Plans", url: "/plans", icon: Smartphone },
  { title: "Usage Tracking", url: "/usage", icon: Activity },
  { title: "Partners", url: "/partners", icon: Building2 },
  { title: "Commissions", url: "/commissions", icon: HandCoins },
  { title: "Payments", url: "/payments", icon: CreditCard },
  { title: "Reconciliation", url: "/reconciliation", icon: AlertTriangle },
  { title: "Reminders", url: "/reminders", icon: Bell },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "Country Launcher", url: "/countries", icon: Globe },
  { title: "User Management", url: "/user-management", icon: UserCog },
  { title: "Affiliates", url: "/affiliates", icon: Link2 },
  { title: "Partner API", url: "/partner-api", icon: Code },
  { title: "Integrations", url: "/integrations", icon: Plug },
  { title: "CMS", url: "/cms", icon: FileText },
  { title: "Settings", url: "/settings", icon: Settings },
];

const partnerMenuItems = [
  { title: "My Profile", url: "/", icon: Building2 },
  { title: "My Customers", url: "/customers", icon: Users },
  { title: "Commissions", url: "/commissions", icon: HandCoins },
  { title: "Reports", url: "/reports", icon: BarChart3 },
];

const customerMenuItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "My Usage", url: "/usage", icon: Activity },
  { title: "My Plan", url: "/plans", icon: Smartphone },
  { title: "Payments", url: "/payments", icon: CreditCard },
  { title: "KYC", url: "/kyc", icon: FileCheck },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const isImpersonating = !!(user as any)?.impersonatedPartnerId;

  const menuItems = isImpersonating
    ? partnerMenuItems
    : user?.role === "admin"
    ? adminMenuItems
    : user?.role === "partner"
    ? partnerMenuItems
    : customerMenuItems;

  const initials = user
    ? `${(user.firstName || "U")[0]}${(user.lastName || "")[0] || ""}`.toUpperCase()
    : "U";

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className={`flex h-9 w-9 items-center justify-center rounded-md ${isImpersonating ? "bg-chart-1" : "bg-primary"}`}>
            {isImpersonating ? <Building2 className="h-5 w-5 text-white" /> : <Smartphone className="h-5 w-5 text-primary-foreground" />}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-sidebar-foreground">
              {isImpersonating ? (user as any).impersonatedPartnerName : "MVNO Platform"}
            </span>
            <span className="text-xs text-muted-foreground">
              {isImpersonating ? "Partner Mode" : "Telecom Management"}
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const isActive = location === item.url || (item.url !== "/" && location.startsWith(item.url)) || (item.url === "/countries" && location.startsWith("/country/"));
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      data-active={isActive}
                      className={isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : ""}
                    >
                      <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs bg-primary text-primary-foreground">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col flex-1 min-w-0">
            <span className="text-sm font-medium truncate text-sidebar-foreground">
              {user?.firstName} {user?.lastName}
            </span>
            <Badge variant="secondary" className="w-fit text-[10px]">{user?.role}</Badge>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={logout}
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
