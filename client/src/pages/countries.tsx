import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Globe, Plus, Settings } from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function CountriesPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    code: "", name: "", currency: "GBP", currencySymbol: "\u00a3",
    taxEngine: "", taxRate: "0",
  });

  const { data: countries, isLoading } = useQuery<any[]>({
    queryKey: ["/api/countries"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/countries", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/countries"] });
      setDialogOpen(false);
      setForm({ code: "", name: "", currency: "GBP", currencySymbol: "\u00a3", taxEngine: "", taxRate: "0" });
      toast({ title: "Country added" });
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-countries-title">Country Configuration</h1>
          <p className="text-sm text-muted-foreground">Configure countries, currencies, and tax settings</p>
        </div>
        <Button onClick={() => setDialogOpen(true)} data-testid="button-add-country">
          <Plus className="h-4 w-4 mr-2" /> Add Country
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          {isLoading ? (
            <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : (countries || []).length === 0 ? (
            <div className="text-center py-12">
              <Globe className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No countries configured</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Currency</TableHead>
                    <TableHead>Symbol</TableHead>
                    <TableHead>Tax Rate</TableHead>
                    <TableHead>Tax Engine</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(countries || []).map((country: any) => (
                    <TableRow key={country.id} data-testid={`row-country-${country.id}`}>
                      <TableCell><Badge variant="secondary" className="text-[10px] font-mono">{country.code}</Badge></TableCell>
                      <TableCell className="text-sm font-medium">{country.name}</TableCell>
                      <TableCell className="text-sm">{country.currency}</TableCell>
                      <TableCell className="text-sm">{country.currencySymbol}</TableCell>
                      <TableCell className="text-sm">{country.taxRate}%</TableCell>
                      <TableCell>
                        {country.taxEngine ? (
                          <Badge variant="outline" className="text-[10px]">
                            <Settings className="h-3 w-3 mr-1" /> {country.taxEngine}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">None</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={country.isActive ? "default" : "destructive"} className="text-[10px]">
                          {country.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-5 pb-2">
          <h3 className="text-sm font-semibold text-foreground">Tax Engine Integrations</h3>
          <p className="text-xs text-muted-foreground">Available tax calculation providers</p>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
            <div className="flex items-center gap-4 p-4 border rounded-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                <Settings className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">CeraTax</p>
                <p className="text-xs text-muted-foreground">Automated tax compliance across jurisdictions</p>
              </div>
              <Badge variant="outline">Ready</Badge>
            </div>
            <div className="flex items-center gap-4 p-4 border rounded-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                <Settings className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Xero</p>
                <p className="text-xs text-muted-foreground">UK & Australia accounting integration</p>
              </div>
              <Badge variant="outline">Ready</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Country</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Country Code</Label>
                <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="GB" maxLength={3} data-testid="input-country-code" />
              </div>
              <div className="space-y-2">
                <Label>Country Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="United Kingdom" data-testid="input-country-name" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Currency</Label>
                <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} placeholder="GBP" data-testid="input-country-currency" />
              </div>
              <div className="space-y-2">
                <Label>Currency Symbol</Label>
                <Input value={form.currencySymbol} onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })} placeholder="\u00a3" data-testid="input-country-symbol" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tax Rate (%)</Label>
                <Input type="number" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: e.target.value })} data-testid="input-country-tax" />
              </div>
              <div className="space-y-2">
                <Label>Tax Engine</Label>
                <Select value={form.taxEngine} onValueChange={(v) => setForm({ ...form, taxEngine: v })}>
                  <SelectTrigger data-testid="select-country-tax-engine"><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="ceratax">CeraTax</SelectItem>
                    <SelectItem value="xero">Xero</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending} data-testid="button-save-country">
              Add Country
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
