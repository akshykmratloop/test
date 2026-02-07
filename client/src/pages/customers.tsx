import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Filter, Download, Eye } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import type { User } from "@shared/schema";

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [, setLocation] = useLocation();
  const { data: customers, isLoading } = useQuery<User[]>({
    queryKey: ["/api/customers"],
  });

  const filtered = (customers || []).filter((c) =>
    `${c.firstName} ${c.lastName} ${c.email} ${c.username}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const kycStatusColor = (status: string) => {
    switch (status) {
      case "verified": return "default";
      case "submitted": return "secondary";
      case "rejected": return "destructive";
      default: return "outline";
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground" data-testid="text-customers-title">Customers</h1>
          <p className="text-sm text-muted-foreground">{filtered.length} total customers</p>
        </div>
        <Button variant="outline" data-testid="button-export-customers">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>

      <Card>
        <CardHeader className="p-4 pb-0">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search customers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-customers"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No customers found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>KYC</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((customer) => {
                    const initials = `${(customer.firstName || "?")[0]}${(customer.lastName || "")[0] || ""}`.toUpperCase();
                    return (
                      <TableRow key={customer.id} data-testid={`row-customer-${customer.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">{customer.firstName} {customer.lastName}</p>
                              <p className="text-xs text-muted-foreground">@{customer.username}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{customer.email}</TableCell>
                        <TableCell className="text-sm">{customer.phone || "-"}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-[10px]">{customer.countryCode}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={kycStatusColor((customer as any).kycStatus || "pending")} className="text-[10px]">
                            {(customer as any).kycStatus || "pending"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={customer.isActive ? "default" : "destructive"} className="text-[10px]">
                            {customer.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString("en-GB") : "-"}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setLocation(`/customers/${customer.id}`)}
                            data-testid={`button-view-customer-${customer.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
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
