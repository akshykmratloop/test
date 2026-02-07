import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { HandCoins, Users, TrendingUp, DollarSign } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function CommissionsPage() {
  const { user } = useAuth();
  const { data: commissions, isLoading } = useQuery<any>({
    queryKey: ["/api/commissions"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  const stats = commissions?.stats || {};
  const perUser = commissions?.perUser || [];
  const chartData = commissions?.chartData || [];
  const sym = "\u00a3";

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-commissions-title">Commission Tracking</h1>
          <p className="text-sm text-muted-foreground">
            {user?.role === "partner" ? "Your commission overview" : "Partner commission analytics & unit economics"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <HandCoins className="h-5 w-5 text-chart-4" />
            <div>
              <p className="text-2xl font-bold text-foreground">{sym}{Number(stats.totalCommissions || 0).toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Total Commissions</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <DollarSign className="h-5 w-5 text-chart-2" />
            <div>
              <p className="text-2xl font-bold text-foreground">{sym}{Number(stats.avgCommissionPerUser || 0).toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">Avg. per Customer</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <TrendingUp className="h-5 w-5 text-chart-1" />
            <div>
              <p className="text-2xl font-bold text-foreground">{sym}{Number(stats.avgRevenuePerUser || 0).toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">Avg. Revenue/User</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Users className="h-5 w-5 text-chart-3" />
            <div>
              <p className="text-2xl font-bold text-foreground">{sym}{Number(stats.avgProfitPerUser || 0).toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">Avg. Profit/User</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="p-5 pb-2">
            <h3 className="text-sm font-semibold text-foreground">Commission by Partner</h3>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="partner" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }} />
                  <Bar dataKey="commission" fill="hsl(217, 91%, 48%)" radius={[4, 4, 0, 0]} name="Commission" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-5 pb-2">
            <h3 className="text-sm font-semibold text-foreground">Unit Economics per Customer</h3>
            <p className="text-xs text-muted-foreground">Revenue, Cost, Commission, Profit breakdown</p>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            {perUser.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">No data available</div>
            ) : (
              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Cost</TableHead>
                      <TableHead>Commission</TableHead>
                      <TableHead>Profit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {perUser.map((row: any) => (
                      <TableRow key={row.userId} data-testid={`row-unit-econ-${row.userId}`}>
                        <TableCell className="text-sm font-medium">{row.userName}</TableCell>
                        <TableCell className="text-sm text-chart-2">{sym}{Number(row.revenue).toFixed(2)}</TableCell>
                        <TableCell className="text-sm text-destructive">{sym}{Number(row.cost).toFixed(2)}</TableCell>
                        <TableCell className="text-sm text-chart-4">{sym}{Number(row.commission).toFixed(2)}</TableCell>
                        <TableCell className={`text-sm font-semibold ${Number(row.profit) >= 0 ? "text-chart-2" : "text-destructive"}`}>
                          {sym}{Number(row.profit).toFixed(2)}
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
    </div>
  );
}
