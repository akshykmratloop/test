import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Partner, PartnerDocument } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Building2, Mail, Phone, MapPin, FileText, Landmark, ScrollText,
  Copy, QrCode, ExternalLink, Upload, Calendar, Check, Download,
  Globe, Plane
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { format } from "date-fns";

function PartnerInfoPanel({ partner }: { partner: Partner }) {
  const initials = partner.companyName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <Card className="p-6">
      <div className="flex flex-col items-center text-center gap-4">
        <Avatar className="h-20 w-20">
          {partner.logoUrl ? (
            <AvatarImage src={partner.logoUrl} alt={partner.companyName} />
          ) : null}
          <AvatarFallback className="text-xl" style={{ backgroundColor: partner.colorTheme || "#3b82f6", color: "white" }}>
            {initials}
          </AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-lg font-semibold" data-testid="text-partner-name">{partner.companyName}</h2>
          <Badge variant="secondary" className="mt-1">{partner.tier}</Badge>
        </div>
        <div className="w-full space-y-3 text-sm text-left">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="truncate" data-testid="text-partner-email">{partner.contactEmail}</span>
          </div>
          {partner.contactPhone && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
              <span data-testid="text-partner-phone">{partner.contactPhone}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
            <span>Commission: {partner.commissionRate}% ({partner.commissionType})</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

function CountryAffiliateCard({ country, affiliateCode }: { country: any; affiliateCode: string }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const referralUrl = country.domain
    ? `https://${country.domain}/refer/${affiliateCode}`
    : `${window.location.origin}/refer/${affiliateCode}?country=${country.code}`;
  const qrColor = country.brandColor || "#3b82f6";

  const copyLink = () => {
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    toast({ title: "Link copied", description: `${country.name} affiliate link copied` });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="p-4" data-testid={`affiliate-card-${country.code}`}>
      <div className="flex items-center gap-2 mb-3">
        {country.code === "GL" ? (
          <Plane className="h-4 w-4 text-muted-foreground" />
        ) : (
          <Globe className="h-4 w-4 text-muted-foreground" />
        )}
        <span className="text-sm font-semibold">{country.name}</span>
        <Badge variant="secondary" className="text-[10px] font-mono">{country.code}</Badge>
      </div>
      <div className="flex flex-col items-center gap-3">
        <div className="bg-white p-3 rounded-md relative" data-testid={`qr-${country.code}`}>
          <QRCodeSVG
            value={referralUrl}
            size={140}
            level="H"
            includeMargin={false}
            fgColor={qrColor}
          />
          {country.qrInitials && (
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              data-testid={`qr-initials-${country.code}`}
            >
              <span
                className="font-bold leading-none px-1"
                style={{
                  color: country.qrInitialsColor || "#000000",
                  fontSize: country.qrInitials.length > 3 ? "11px" : "14px",
                  backgroundColor: "white",
                  borderRadius: "2px",
                }}
              >
                {country.qrInitials}
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-sm border" style={{ backgroundColor: qrColor }} />
          <span className="text-[10px] text-muted-foreground font-mono">{qrColor}</span>
        </div>
        {country.domain && (
          <p className="text-xs text-muted-foreground font-mono">{country.domain}</p>
        )}
        <div className="w-full">
          <div className="flex items-center gap-1">
            <Input value={referralUrl} readOnly className="text-[11px] font-mono" data-testid={`input-link-${country.code}`} />
            <Button size="icon" variant="outline" onClick={copyLink} data-testid={`button-copy-${country.code}`}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function AffiliateQRSection({ partner }: { partner: Partner }) {
  const { data: countrySummary } = useQuery<any>({
    queryKey: ["/api/countries/summary"],
  });

  const activeCountries = countrySummary?.filter((c: any) => c.isActive) || [];

  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold mb-2 flex items-center gap-2">
        <QrCode className="h-5 w-5" /> Affiliate Referral Links
      </h3>
      <p className="text-xs text-muted-foreground mb-4">
        Country-specific QR codes and referral links using each market's domain and brand color
      </p>
      <div className="flex items-center gap-2 mb-4">
        <Badge variant="outline" data-testid="text-affiliate-code">{partner.affiliateCode}</Badge>
      </div>
      {activeCountries.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4">No active countries configured</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activeCountries.map((country: any) => (
            <CountryAffiliateCard
              key={country.code}
              country={country}
              affiliateCode={partner.affiliateCode || ""}
            />
          ))}
        </div>
      )}
    </Card>
  );
}

function AddressSection({ partner }: { partner: Partner }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    addressLine1: partner.addressLine1 || "",
    addressLine2: partner.addressLine2 || "",
    city: partner.city || "",
    state: partner.state || "",
    postalCode: partner.postalCode || "",
    addressCountry: partner.addressCountry || "",
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => { await apiRequest("PATCH", "/api/partner/profile", data); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partner/profile"] });
      toast({ title: "Address updated" });
      setEditing(false);
    },
  });

  const hasAddress = partner.addressLine1 || partner.city;

  if (!editing) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <MapPin className="h-5 w-5" /> Address
          </h3>
          <Button size="sm" variant="outline" onClick={() => setEditing(true)} data-testid="button-edit-address">Edit</Button>
        </div>
        {hasAddress ? (
          <div className="text-sm space-y-1" data-testid="text-partner-address">
            {partner.addressLine1 && <p>{partner.addressLine1}</p>}
            {partner.addressLine2 && <p>{partner.addressLine2}</p>}
            <p>{[partner.city, partner.state, partner.postalCode].filter(Boolean).join(", ")}</p>
            {partner.addressCountry && <p>{partner.addressCountry}</p>}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No address set</p>
        )}
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold flex items-center gap-2 mb-3">
        <MapPin className="h-5 w-5" /> Edit Address
      </h3>
      <div className="space-y-3">
        <div><Label className="text-xs">Address Line 1</Label><Input value={form.addressLine1} onChange={e => setForm({ ...form, addressLine1: e.target.value })} data-testid="input-address-line1" /></div>
        <div><Label className="text-xs">Address Line 2</Label><Input value={form.addressLine2} onChange={e => setForm({ ...form, addressLine2: e.target.value })} data-testid="input-address-line2" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label className="text-xs">City</Label><Input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} data-testid="input-city" /></div>
          <div><Label className="text-xs">State</Label><Input value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} data-testid="input-state" /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label className="text-xs">Postal Code</Label><Input value={form.postalCode} onChange={e => setForm({ ...form, postalCode: e.target.value })} data-testid="input-postal-code" /></div>
          <div><Label className="text-xs">Country</Label><Input value={form.addressCountry} onChange={e => setForm({ ...form, addressCountry: e.target.value })} data-testid="input-country" /></div>
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
          <Button onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending} data-testid="button-save-address">Save</Button>
        </div>
      </div>
    </Card>
  );
}

function DocumentList({ documents, category }: { documents: PartnerDocument[]; category: string }) {
  const filtered = documents.filter(d => d.category === category);

  if (filtered.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">No documents uploaded yet</p>;
  }

  return (
    <div className="space-y-2">
      {filtered.map(doc => (
        <div key={doc.id} className="flex items-center justify-between gap-2 p-3 rounded-md border" data-testid={`doc-${doc.id}`}>
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{doc.fileName}</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(doc.uploadedAt), "dd MMM yyyy, HH:mm")}
                {doc.notes && ` - ${doc.notes}`}
              </p>
            </div>
          </div>
          <Button size="icon" variant="ghost" onClick={() => window.open(doc.fileUrl, "_blank")} data-testid={`button-view-doc-${doc.id}`}>
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}

function UploadDocumentDialog({ category, onSuccess }: { category: string; onSuccess: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [notes, setNotes] = useState("");

  const uploadMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/partner/documents", { category, fileName, fileUrl, notes: notes || null });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partner/documents"] });
      toast({ title: "Document added" });
      setOpen(false);
      setFileName("");
      setFileUrl("");
      setNotes("");
      onSuccess();
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" data-testid={`button-upload-${category}`}>
          <Upload className="h-4 w-4 mr-1" /> Add Document
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add {category.charAt(0).toUpperCase() + category.slice(1)} Document</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div><Label>Document Name</Label><Input value={fileName} onChange={e => setFileName(e.target.value)} placeholder="e.g. Tax Certificate 2026" data-testid="input-doc-name" /></div>
          <div><Label>Document URL</Label><Input value={fileUrl} onChange={e => setFileUrl(e.target.value)} placeholder="https://..." data-testid="input-doc-url" /></div>
          <div><Label>Notes (optional)</Label><Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any additional notes..." data-testid="input-doc-notes" /></div>
          <Button className="w-full" onClick={() => uploadMutation.mutate()} disabled={!fileName || !fileUrl || uploadMutation.isPending} data-testid="button-submit-doc">
            Upload Document
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TaxDetailsTab({ partner, documents }: { partner: Partner; documents: PartnerDocument[] }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ taxId: partner.taxId || "", taxRegNo: partner.taxRegNo || "" });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => { await apiRequest("PATCH", "/api/partner/profile", data); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partner/profile"] });
      toast({ title: "Tax details updated" });
      setEditing(false);
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">Tax Information</h4>
        {!editing && <Button size="sm" variant="outline" onClick={() => setEditing(true)} data-testid="button-edit-tax">Edit</Button>}
      </div>
      {editing ? (
        <div className="space-y-3">
          <div><Label className="text-xs">Tax ID / GST / VAT Number</Label><Input value={form.taxId} onChange={e => setForm({ ...form, taxId: e.target.value })} data-testid="input-tax-id" /></div>
          <div><Label className="text-xs">Tax Registration Number</Label><Input value={form.taxRegNo} onChange={e => setForm({ ...form, taxRegNo: e.target.value })} data-testid="input-tax-reg" /></div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            <Button onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending} data-testid="button-save-tax">Save</Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><p className="text-xs text-muted-foreground">Tax ID / GST / VAT</p><p className="font-medium" data-testid="text-tax-id">{partner.taxId || "Not set"}</p></div>
          <div><p className="text-xs text-muted-foreground">Registration No.</p><p className="font-medium" data-testid="text-tax-reg">{partner.taxRegNo || "Not set"}</p></div>
        </div>
      )}
      <div className="pt-2 border-t">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h4 className="text-sm font-semibold">Tax Documents</h4>
          <UploadDocumentDialog category="tax" onSuccess={() => {}} />
        </div>
        <DocumentList documents={documents} category="tax" />
      </div>
    </div>
  );
}

function BankDetailsTab({ partner, documents }: { partner: Partner; documents: PartnerDocument[] }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    bankName: partner.bankName || "",
    bankAccountName: partner.bankAccountName || "",
    bankAccountNumber: partner.bankAccountNumber || "",
    bankSortCode: partner.bankSortCode || "",
    bankSwift: partner.bankSwift || "",
    bankIban: partner.bankIban || "",
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => { await apiRequest("PATCH", "/api/partner/profile", data); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partner/profile"] });
      toast({ title: "Bank details updated" });
      setEditing(false);
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">Bank Information</h4>
        {!editing && <Button size="sm" variant="outline" onClick={() => setEditing(true)} data-testid="button-edit-bank">Edit</Button>}
      </div>
      {editing ? (
        <div className="space-y-3">
          <div><Label className="text-xs">Bank Name</Label><Input value={form.bankName} onChange={e => setForm({ ...form, bankName: e.target.value })} data-testid="input-bank-name" /></div>
          <div><Label className="text-xs">Account Name</Label><Input value={form.bankAccountName} onChange={e => setForm({ ...form, bankAccountName: e.target.value })} data-testid="input-bank-account-name" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Account Number</Label><Input value={form.bankAccountNumber} onChange={e => setForm({ ...form, bankAccountNumber: e.target.value })} data-testid="input-bank-account-number" /></div>
            <div><Label className="text-xs">Sort Code / BSB</Label><Input value={form.bankSortCode} onChange={e => setForm({ ...form, bankSortCode: e.target.value })} data-testid="input-bank-sort-code" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">SWIFT / BIC</Label><Input value={form.bankSwift} onChange={e => setForm({ ...form, bankSwift: e.target.value })} data-testid="input-bank-swift" /></div>
            <div><Label className="text-xs">IBAN</Label><Input value={form.bankIban} onChange={e => setForm({ ...form, bankIban: e.target.value })} data-testid="input-bank-iban" /></div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            <Button onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending} data-testid="button-save-bank">Save</Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><p className="text-xs text-muted-foreground">Bank</p><p className="font-medium" data-testid="text-bank-name">{partner.bankName || "Not set"}</p></div>
          <div><p className="text-xs text-muted-foreground">Account Name</p><p className="font-medium" data-testid="text-bank-account">{partner.bankAccountName || "Not set"}</p></div>
          <div><p className="text-xs text-muted-foreground">Account No.</p><p className="font-medium" data-testid="text-bank-number">{partner.bankAccountNumber ? `****${partner.bankAccountNumber.slice(-4)}` : "Not set"}</p></div>
          <div><p className="text-xs text-muted-foreground">Sort Code / BSB</p><p className="font-medium" data-testid="text-bank-sort">{partner.bankSortCode || "Not set"}</p></div>
          <div><p className="text-xs text-muted-foreground">SWIFT / BIC</p><p className="font-medium" data-testid="text-bank-swift">{partner.bankSwift || "Not set"}</p></div>
          <div><p className="text-xs text-muted-foreground">IBAN</p><p className="font-medium" data-testid="text-bank-iban">{partner.bankIban ? `****${partner.bankIban.slice(-4)}` : "Not set"}</p></div>
        </div>
      )}
      <div className="pt-2 border-t">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h4 className="text-sm font-semibold">Bank Documents</h4>
          <UploadDocumentDialog category="bank" onSuccess={() => {}} />
        </div>
        <DocumentList documents={documents} category="bank" />
      </div>
    </div>
  );
}

function ContractTab({ partner, documents }: { partner: Partner; documents: PartnerDocument[] }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    contractStart: partner.contractStart ? format(new Date(partner.contractStart), "yyyy-MM-dd") : "",
    contractEnd: partner.contractEnd ? format(new Date(partner.contractEnd), "yyyy-MM-dd") : "",
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload: any = {};
      if (data.contractStart) payload.contractStart = new Date(data.contractStart);
      if (data.contractEnd) payload.contractEnd = new Date(data.contractEnd);
      await apiRequest("PATCH", "/api/partner/profile", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partner/profile"] });
      toast({ title: "Contract dates updated" });
      setEditing(false);
    },
  });

  const isActive = partner.contractEnd ? new Date(partner.contractEnd) > new Date() : false;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">Contract Period</h4>
        {!editing && <Button size="sm" variant="outline" onClick={() => setEditing(true)} data-testid="button-edit-contract">Edit</Button>}
      </div>
      {editing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Valid From</Label><Input type="date" value={form.contractStart} onChange={e => setForm({ ...form, contractStart: e.target.value })} data-testid="input-contract-start" /></div>
            <div><Label className="text-xs">Valid To</Label><Input type="date" value={form.contractEnd} onChange={e => setForm({ ...form, contractEnd: e.target.value })} data-testid="input-contract-end" /></div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            <Button onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending} data-testid="button-save-contract">Save</Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-6 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Valid From</p>
            <p className="font-medium flex items-center gap-1" data-testid="text-contract-start">
              <Calendar className="h-3 w-3" />
              {partner.contractStart ? format(new Date(partner.contractStart), "dd MMM yyyy") : "Not set"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Valid To</p>
            <p className="font-medium flex items-center gap-1" data-testid="text-contract-end">
              <Calendar className="h-3 w-3" />
              {partner.contractEnd ? format(new Date(partner.contractEnd), "dd MMM yyyy") : "Not set"}
            </p>
          </div>
          <Badge variant={isActive ? "default" : "destructive"} data-testid="text-contract-status">
            {isActive ? "Active" : "Expired"}
          </Badge>
        </div>
      )}
      <div className="pt-2 border-t">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h4 className="text-sm font-semibold">Contract Documents</h4>
          <UploadDocumentDialog category="contract" onSuccess={() => {}} />
        </div>
        <DocumentList documents={documents} category="contract" />
      </div>
    </div>
  );
}

export default function PartnerProfilePage() {
  const { user } = useAuth();
  const isImpersonating = !!(user as any)?.impersonatedPartnerId;

  const { data: partner, isLoading: loadingPartner } = useQuery<Partner>({
    queryKey: ["/api/partner/profile"],
  });

  const { data: documents = [], isLoading: loadingDocs } = useQuery<PartnerDocument[]>({
    queryKey: ["/api/partner/documents"],
  });

  if (loadingPartner) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!partner) {
    return <div className="p-6 text-muted-foreground">Partner profile not found</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-profile-title">Partner Profile</h1>
        <p className="text-sm text-muted-foreground">
          {isImpersonating ? `Viewing profile for ${partner.companyName}` : "Manage your partner profile, documents, and referral link"}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <PartnerInfoPanel partner={partner} />
          <AddressSection partner={partner} />
        </div>

        <div className="lg:col-span-2 space-y-6">
          <AffiliateQRSection partner={partner} />

          <Card className="p-6">
            <Tabs defaultValue="tax" data-testid="tabs-partner-details">
              <TabsList className="mb-4">
                <TabsTrigger value="tax" data-testid="tab-tax">
                  <FileText className="h-4 w-4 mr-1" /> Tax Details
                </TabsTrigger>
                <TabsTrigger value="bank" data-testid="tab-bank">
                  <Landmark className="h-4 w-4 mr-1" /> Bank Details
                </TabsTrigger>
                <TabsTrigger value="contract" data-testid="tab-contract">
                  <ScrollText className="h-4 w-4 mr-1" /> Contract
                </TabsTrigger>
              </TabsList>
              <TabsContent value="tax">
                <TaxDetailsTab partner={partner} documents={documents} />
              </TabsContent>
              <TabsContent value="bank">
                <BankDetailsTab partner={partner} documents={documents} />
              </TabsContent>
              <TabsContent value="contract">
                <ContractTab partner={partner} documents={documents} />
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </div>
    </div>
  );
}
