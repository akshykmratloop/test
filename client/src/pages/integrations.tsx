import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Search, CreditCard, MessageSquare, MapPin, Zap, BarChart3,
  CheckCircle2, Plug
} from "lucide-react";
import { SiStripe, SiPaypal, SiZapier, SiGoogleanalytics } from "react-icons/si";

interface Integration {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: any;
  iconBg: string;
  iconColor: string;
  isActivated: boolean;
  useReactIcon?: boolean;
}

const integrations: Integration[] = [
  {
    id: "payfast",
    name: "PayFast",
    description: "PayFast payments subscriptions payments",
    category: "Payment Processor",
    icon: CreditCard,
    iconBg: "bg-emerald-900",
    iconColor: "text-white",
    isActivated: false,
  },
  {
    id: "stripe",
    name: "Stripe",
    description: "Connect Stripe as a payment provider to accept card payments from your customers subscriptions or recurring.",
    category: "Payment Processor",
    icon: SiStripe,
    iconBg: "bg-indigo-600",
    iconColor: "text-white",
    isActivated: true,
    useReactIcon: true,
  },
  {
    id: "paypal",
    name: "PayPal",
    description: "PayPal is a trusted global leader in online payments, accept payments using the PayPal account for any of your customers.",
    category: "Payment Processor",
    icon: SiPaypal,
    iconBg: "bg-blue-600",
    iconColor: "text-white",
    isActivated: false,
    useReactIcon: true,
  },
  {
    id: "sandbox",
    name: "Payment (Sandbox)",
    description: "A streamlined payment solution for mock purpose",
    category: "Payment Processor",
    icon: CreditCard,
    iconBg: "bg-foreground",
    iconColor: "text-background",
    isActivated: false,
  },
  {
    id: "commbox",
    name: "Commbox",
    description: "Commbox offers an omnichannel workspace that empowers your agents to seamlessly manage customer communications.",
    category: "Channel Communication",
    icon: MessageSquare,
    iconBg: "bg-blue-500",
    iconColor: "text-white",
    isActivated: true,
  },
  {
    id: "google-address",
    name: "Google Address Validation",
    description: "With Google Address Validation you can improve address predictability and reduce delivery failures.",
    category: "Address Validation",
    icon: MapPin,
    iconBg: "bg-white dark:bg-gray-100",
    iconColor: "text-red-500",
    isActivated: false,
  },
  {
    id: "zapier",
    name: "Zapier",
    description: "With Zapier you can unlock the power of automation and connect your MVNO platform to thousands of apps.",
    category: "Workflow Automation",
    icon: SiZapier,
    iconBg: "bg-orange-500",
    iconColor: "text-white",
    isActivated: true,
    useReactIcon: true,
  },
  {
    id: "google-analytics",
    name: "Google Analytics",
    description: "Web analytics service offered by Google that tracks and reports website traffic.",
    category: "Analytics",
    icon: SiGoogleanalytics,
    iconBg: "bg-orange-400",
    iconColor: "text-white",
    isActivated: false,
    useReactIcon: true,
  },
];

function IntegrationCard({ integration, onToggle }: { integration: Integration; onToggle: (id: string) => void }) {
  const Icon = integration.icon;
  return (
    <Card data-testid={`integration-card-${integration.id}`}>
      <CardContent className="p-5">
        <div className="flex flex-col gap-3">
          <div className={`flex h-12 w-12 items-center justify-center rounded-md ${integration.iconBg}`}>
            {integration.useReactIcon ? (
              <Icon className={`${integration.iconColor}`} size={24} />
            ) : (
              <Icon className={`h-6 w-6 ${integration.iconColor}`} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-foreground">{integration.name}</h3>
              {integration.isActivated && (
                <div className="flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-chart-2" />
                  <span className="text-xs font-medium text-chart-2">Activated</span>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">{integration.description}</p>
          </div>
          <div>
            <Button
              variant={integration.isActivated ? "default" : "outline"}
              size="sm"
              onClick={() => onToggle(integration.id)}
              data-testid={`button-toggle-${integration.id}`}
            >
              {integration.isActivated ? "Manage" : "Activate"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function IntegrationsPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [localIntegrations, setLocalIntegrations] = useState(integrations);

  const handleToggle = (id: string) => {
    setLocalIntegrations((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, isActivated: !i.isActivated } : i
      )
    );
    const integration = localIntegrations.find((i) => i.id === id);
    if (integration) {
      toast({
        title: integration.isActivated ? `${integration.name} deactivated` : `${integration.name} activated`,
        description: integration.isActivated
          ? `${integration.name} has been deactivated successfully.`
          : `${integration.name} has been activated successfully.`,
      });
    }
  };

  const filteredIntegrations = localIntegrations.filter(
    (i) =>
      i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const categories = Array.from(new Set(filteredIntegrations.map((i) => i.category)));

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <span>Settings</span>
            <span>/</span>
            <span className="text-foreground font-medium">Integrations</span>
          </div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-integrations-title">Integrations</h1>
        </div>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search-integrations"
          />
        </div>
      </div>

      {categories.map((category) => (
        <div key={category} className="space-y-3">
          <h2 className="text-base font-semibold text-foreground" data-testid={`category-${category.toLowerCase().replace(/\s+/g, '-')}`}>{category}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredIntegrations
              .filter((i) => i.category === category)
              .map((integration) => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                  onToggle={handleToggle}
                />
              ))}
          </div>
        </div>
      ))}

      {filteredIntegrations.length === 0 && (
        <div className="text-center py-12">
          <Plug className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No integrations found matching "{searchQuery}"</p>
        </div>
      )}
    </div>
  );
}
