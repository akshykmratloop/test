import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BarChart3, Download, Calendar, Users, Building2, Globe2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { useState } from "react";
import { useAuth } from "@/lib/auth";

export default function ReportsPage() {
  const { user } = useAuth();
  const [reportLevel, setReportLevel] = useState("enterprise");
  const [period, setPeriod] = useState("monthly");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const queryParams = new URLSearchParams({
    level: reportLevel,
    period,
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  }).toString();

  const { data: report, isLoading } = useQuery<any>({
    queryKey: [`/api/reports?${queryParams}`],
  });

  const sym = "\u00a3";

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-reports-title">Reports</h1>
          <p className="text-sm text-muted-foreground">Multi-level analytics and financial reporting</p>
        </div>
        <Button variant="outline" data-testid="button-export-report">
          <Download className="h-4 w-4 mr-2" /> Export
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            {user?.role === "admin" && (
              <div className="space-y-2">
                <Label className="text-xs">Report Level</Label>
                <Select value={reportLevel} onValueChange={setReportLevel}>
                  <SelectTrigger className="w-40" data-testid="select-report-level">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">User Level</SelectItem>
                    <SelectItem value="partner">Partner Level</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label className="text-xs">Period</Label>
              <Select value={period} onValueChange={setPeriod}>
                <SelectTrigger className="w-36" data-testid="select-report-period">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="lifetime">Lifetime</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {period === "custom" && (
              <>
                <div className="space-y-2">
                  <Label className="text-xs">Start Date</Label>
                  <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} data-testid="input-report-start" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">End Date</Label>
                  <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} data-testid="input-report-end" />
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
          </div>
          <Skeleton className="h-72" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Revenue</p>
                <p className="text-2xl font-bold text-foreground mt-1">{sym}{Number(report?.totalRevenue || 0).toLocaleString()}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Cost</p>
                <p className="text-2xl font-bold text-foreground mt-1">{sym}{Number(report?.totalCost || 0).toLocaleString()}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Net Profit</p>
                <p className={`text-2xl font-bold mt-1 ${Number(report?.netProfit || 0) >= 0 ? "text-chart-2" : "text-destructive"}`}>
                  {sym}{Number(report?.netProfit || 0).toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Margin</p>
                <p className="text-2xl font-bold text-foreground mt-1">{report?.margin || 0}%</p>
              </CardContent>
            </Card>
          </div>

          {report?.chartData && report.chartData.length > 0 && (
            <Card>
              <CardHeader className="p-5 pb-2">
                <h3 className="text-sm font-semibold text-foreground">Revenue vs Cost Trend</h3>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }} />
                      <Bar dataKey="revenue" fill="hsl(217, 91%, 48%)" radius={[4, 4, 0, 0]} name="Revenue" />
                      <Bar dataKey="cost" fill="hsl(142, 76%, 36%)" radius={[4, 4, 0, 0]} name="Cost" />
                      <Bar dataKey="commission" fill="hsl(32, 98%, 48%)" radius={[4, 4, 0, 0]} name="Commission" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {report?.details && report.details.length > 0 && (
            <Card>
              <CardHeader className="p-5 pb-2">
                <h3 className="text-sm font-semibold text-foreground">
                  {reportLevel === "user" ? "User Details" : reportLevel === "partner" ? "Partner Details" : "Summary Details"}
                </h3>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{reportLevel === "partner" ? "Partner" : "Name"}</TableHead>
                        {reportLevel === "partner" && <TableHead>Customers</TableHead>}
                        <TableHead>Revenue</TableHead>
                        <TableHead>Cost</TableHead>
                        <TableHead>Commission</TableHead>
                        <TableHead>Profit</TableHead>
                        <TableHead>Margin</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.details.map((row: any, i: number) => (
                        <TableRow key={i}>
                          <TableCell className="text-sm font-medium">{row.name}</TableCell>
                          {reportLevel === "partner" && <TableCell className="text-sm">{row.customerCount}</TableCell>}
                          <TableCell className="text-sm">{sym}{Number(row.revenue).toFixed(2)}</TableCell>
                          <TableCell className="text-sm">{sym}{Number(row.cost).toFixed(2)}</TableCell>
                          <TableCell className="text-sm">{sym}{Number(row.commission).toFixed(2)}</TableCell>
                          <TableCell className={`text-sm font-semibold ${Number(row.profit) >= 0 ? "text-chart-2" : "text-destructive"}`}>
                            {sym}{Number(row.profit).toFixed(2)}
                          </TableCell>
                          <TableCell className="text-sm">{row.margin}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
