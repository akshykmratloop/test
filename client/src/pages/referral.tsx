import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, User, Mail, Phone, FileText, Calendar, MapPin, CheckCircle } from "lucide-react";
import { useRoute } from "wouter";

interface ReferralPartner {
  partnerName: string;
  affiliateCode: string;
  logoUrl: string | null;
  colorTheme: string | null;
}

export default function ReferralPage() {
  const { toast } = useToast();
  const [, params] = useRoute("/refer/:code");
  const code = params?.code || "";
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    documentType: "passport",
    documentNumber: "",
    addressLine1: "",
    city: "",
    postalCode: "",
    country: "",
  });

  const { data: partner, isLoading, error } = useQuery<ReferralPartner>({
    queryKey: ["/api/refer", code],
    queryFn: async () => {
      const res = await fetch(`/api/refer/${code}`);
      if (!res.ok) throw new Error("Invalid referral link");
      return res.json();
    },
    enabled: !!code,
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/refer/${code}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Submission failed");
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg p-8">
          <Skeleton className="h-16 w-16 rounded-full mx-auto mb-4" />
          <Skeleton className="h-6 w-48 mx-auto mb-6" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </Card>
      </div>
    );
  }

  if (error || !partner) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8 text-center">
          <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-xl font-bold mb-2">Invalid Referral Link</h1>
          <p className="text-sm text-muted-foreground">This referral link is not valid or has expired.</p>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8 text-center">
          <CheckCircle className="h-16 w-16 mx-auto mb-4" style={{ color: partner.colorTheme || "#22c55e" }} />
          <h1 className="text-xl font-bold mb-2">Application Submitted</h1>
          <p className="text-sm text-muted-foreground mb-1">
            Thank you for your application through {partner.partnerName}.
          </p>
          <p className="text-sm text-muted-foreground">
            We will review your details and get back to you shortly.
          </p>
        </Card>
      </div>
    );
  }

  const initials = partner.partnerName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const themeColor = partner.colorTheme || "#3b82f6";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-lg" data-testid="card-referral-form">
        <div className="p-6 text-center border-b" style={{ backgroundColor: `${themeColor}10` }}>
          <Avatar className="h-16 w-16 mx-auto mb-3">
            {partner.logoUrl ? <AvatarImage src={partner.logoUrl} alt={partner.partnerName} /> : null}
            <AvatarFallback className="text-lg" style={{ backgroundColor: themeColor, color: "white" }}>
              {initials}
            </AvatarFallback>
          </Avatar>
          <h1 className="text-xl font-bold" data-testid="text-referral-partner">{partner.partnerName}</h1>
          <p className="text-sm text-muted-foreground mt-1">Customer Registration Form</p>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs flex items-center gap-1"><User className="h-3 w-3" /> First Name</Label>
              <Input value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} data-testid="input-ref-first-name" />
            </div>
            <div>
              <Label className="text-xs flex items-center gap-1"><User className="h-3 w-3" /> Last Name</Label>
              <Input value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} data-testid="input-ref-last-name" />
            </div>
          </div>
          <div>
            <Label className="text-xs flex items-center gap-1"><Mail className="h-3 w-3" /> Email</Label>
            <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} data-testid="input-ref-email" />
          </div>
          <div>
            <Label className="text-xs flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</Label>
            <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} data-testid="input-ref-phone" />
          </div>
          <div>
            <Label className="text-xs flex items-center gap-1"><Calendar className="h-3 w-3" /> Date of Birth</Label>
            <Input type="date" value={form.dateOfBirth} onChange={e => setForm({ ...form, dateOfBirth: e.target.value })} data-testid="input-ref-dob" />
          </div>

          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-1">
              <FileText className="h-4 w-4" /> Identity Document
            </h3>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Document Type</Label>
                <Select value={form.documentType} onValueChange={v => setForm({ ...form, documentType: v })}>
                  <SelectTrigger data-testid="select-doc-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="passport">Passport</SelectItem>
                    <SelectItem value="driving_license">Driving License</SelectItem>
                    <SelectItem value="national_id">National ID</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Document Number</Label>
                <Input value={form.documentNumber} onChange={e => setForm({ ...form, documentNumber: e.target.value })} data-testid="input-ref-doc-number" />
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-1">
              <MapPin className="h-4 w-4" /> Address
            </h3>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Address</Label>
                <Input value={form.addressLine1} onChange={e => setForm({ ...form, addressLine1: e.target.value })} data-testid="input-ref-address" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs">City</Label>
                  <Input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} data-testid="input-ref-city" />
                </div>
                <div>
                  <Label className="text-xs">Postal Code</Label>
                  <Input value={form.postalCode} onChange={e => setForm({ ...form, postalCode: e.target.value })} data-testid="input-ref-postal" />
                </div>
                <div>
                  <Label className="text-xs">Country</Label>
                  <Input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} data-testid="input-ref-country" />
                </div>
              </div>
            </div>
          </div>

          <Button
            className="w-full mt-4"
            style={{ backgroundColor: themeColor }}
            onClick={() => submitMutation.mutate()}
            disabled={!form.firstName || !form.lastName || !form.email || submitMutation.isPending}
            data-testid="button-submit-referral"
          >
            Submit Application
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            By submitting, you agree to the processing of your personal data for KYC verification.
          </p>
        </div>
      </Card>
    </div>
  );
}
