import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Code, Key, Shield, Webhook, FileText, Globe } from "lucide-react";

const endpoints = [
  {
    method: "GET",
    path: "/api/v1/partner/me",
    description: "Get authenticated partner info",
    auth: "x-api-key",
    response: '{ "id": "...", "companyName": "...", "tier": "gold", "isActive": true }',
  },
  {
    method: "GET",
    path: "/api/v1/partner/customers",
    description: "List all customers associated with your partner account",
    auth: "x-api-key",
    response: '[{ "id": "...", "firstName": "...", "lastName": "...", "email": "...", "isActive": true }]',
  },
  {
    method: "GET",
    path: "/api/v1/partner/plans",
    description: "List all available plans for your region",
    auth: "x-api-key",
    response: '[{ "id": "...", "name": "...", "monthlyPrice": "29.99", "dataLimitMb": 10000 }]',
  },
];

const methodColors: Record<string, string> = {
  GET: "default",
  POST: "secondary",
  PATCH: "outline",
  DELETE: "destructive",
};

export default function PartnerApiPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground" data-testid="text-api-docs-title">Partner REST API</h1>
        <p className="text-sm text-muted-foreground">Documentation for external partner integrations</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Key className="h-5 w-5 text-chart-1" />
            <div>
              <p className="text-sm font-semibold text-foreground">API Key Auth</p>
              <p className="text-xs text-muted-foreground">x-api-key header</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Shield className="h-5 w-5 text-chart-2" />
            <div>
              <p className="text-sm font-semibold text-foreground">Scoped Access</p>
              <p className="text-xs text-muted-foreground">Partner-level isolation</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Globe className="h-5 w-5 text-chart-4" />
            <div>
              <p className="text-sm font-semibold text-foreground">HTTPS Only</p>
              <p className="text-xs text-muted-foreground">TLS encrypted</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Code className="h-4 w-4" /> Authentication
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Include your API key in the <code className="bg-muted px-1 rounded text-xs">x-api-key</code> header with every request.
          </p>
          <div className="bg-muted rounded-md p-3">
            <code className="text-xs text-foreground">
              curl -H "x-api-key: mvno_YOUR_API_KEY_HERE" \<br />
              &nbsp;&nbsp;https://your-domain.com/api/v1/partner/me
            </code>
          </div>
          <p className="text-xs text-muted-foreground">
            API keys can be generated and managed from the Partner Management page. Keys are hashed and stored securely.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4" /> Endpoints
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {endpoints.map((ep) => (
            <div key={ep.path} className="border rounded-md p-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={methodColors[ep.method] as any} className="text-[10px] font-mono">
                  {ep.method}
                </Badge>
                <code className="text-sm font-mono text-foreground">{ep.path}</code>
              </div>
              <p className="text-sm text-muted-foreground">{ep.description}</p>
              <Separator />
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Response:</p>
                <pre className="bg-muted rounded-md p-2 text-xs overflow-x-auto">{ep.response}</pre>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Webhook className="h-4 w-4" /> Webhooks
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Configure a webhook URL in partner settings to receive real-time notifications for events
            such as new customer registrations, payment completions, and SIM activations.
          </p>
          <div className="bg-muted rounded-md p-3">
            <code className="text-xs text-foreground">
              POST https://your-webhook-url.com/events<br />
              Content-Type: application/json<br /><br />
              {"{"}<br />
              &nbsp;&nbsp;"event": "payment.completed",<br />
              &nbsp;&nbsp;"data": {"{"} "paymentId": "...", "amount": "29.99" {"}"}<br />
              {"}"}
            </code>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
