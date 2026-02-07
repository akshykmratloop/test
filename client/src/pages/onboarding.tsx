import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { UserPlus, FileCheck, CreditCard, CheckCircle2, ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useUpload } from "@/hooks/use-upload";
import { useAuth } from "@/lib/auth";

const steps = [
  { id: 1, title: "Personal Details", icon: UserPlus },
  { id: 2, title: "KYC Documents", icon: FileCheck },
  { id: 3, title: "Plan Selection", icon: CreditCard },
  { id: 4, title: "Complete", icon: CheckCircle2 },
];

export default function OnboardingPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const { uploadFile, isUploading } = useUpload({
    onSuccess: (res) => setKycForm((f) => ({ ...f, documentUrl: res.objectPath })),
  });

  const [kycForm, setKycForm] = useState({
    documentType: "passport", documentNumber: "", documentUrl: "",
    addressLine1: "", addressLine2: "", city: "", state: "",
    postalCode: "", country: "GB", dateOfBirth: "",
  });

  const submitKyc = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/kyc", { ...kycForm, userId: user?.id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kyc"] });
      setStep(3);
      toast({ title: "KYC submitted for verification" });
    },
    onError: (err: any) => {
      toast({ title: "Failed to submit KYC", description: err.message, variant: "destructive" });
    },
  });

  const progress = ((step - 1) / (steps.length - 1)) * 100;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground" data-testid="text-onboarding-title">Customer Onboarding</h1>
        <p className="text-sm text-muted-foreground">Complete the steps below to activate your account</p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center gap-2">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium ${
              step >= s.id ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
            }`}>
              <s.icon className="h-3.5 w-3.5" />
              {s.title}
            </div>
            {i < steps.length - 1 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
          </div>
        ))}
      </div>
      <Progress value={progress} className="h-1.5" />

      {step === 1 && (
        <Card>
          <CardHeader className="p-5 pb-3">
            <h2 className="text-lg font-semibold text-foreground">Personal Details</h2>
            <p className="text-sm text-muted-foreground">Verify your personal information</p>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>First Name</Label>
                <Input value={user?.firstName || ""} readOnly className="bg-muted" />
              </div>
              <div className="space-y-2">
                <Label>Last Name</Label>
                <Input value={user?.lastName || ""} readOnly className="bg-muted" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={user?.email || ""} readOnly className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={user?.phone || ""} readOnly className="bg-muted" />
            </div>
            <Button onClick={() => setStep(2)} className="mt-2" data-testid="button-onboarding-next-1">
              Continue <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader className="p-5 pb-3">
            <h2 className="text-lg font-semibold text-foreground">KYC Documents</h2>
            <p className="text-sm text-muted-foreground">Upload your identity documents</p>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Document Type</Label>
                <Select value={kycForm.documentType} onValueChange={(v) => setKycForm({ ...kycForm, documentType: v })}>
                  <SelectTrigger data-testid="select-kyc-doc-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="passport">Passport</SelectItem>
                    <SelectItem value="driving_license">Driving License</SelectItem>
                    <SelectItem value="national_id">National ID</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Document Number</Label>
                <Input
                  value={kycForm.documentNumber}
                  onChange={(e) => setKycForm({ ...kycForm, documentNumber: e.target.value })}
                  data-testid="input-kyc-doc-number"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Date of Birth</Label>
              <Input
                type="date"
                value={kycForm.dateOfBirth}
                onChange={(e) => setKycForm({ ...kycForm, dateOfBirth: e.target.value })}
                data-testid="input-kyc-dob"
              />
            </div>
            <div className="space-y-2">
              <Label>Upload Document</Label>
              <div className="flex items-center gap-3">
                <Input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadFile(file);
                  }}
                  disabled={isUploading}
                  data-testid="input-kyc-upload"
                />
                {kycForm.documentUrl && <Badge>Uploaded</Badge>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Address Line 1</Label>
              <Input
                value={kycForm.addressLine1}
                onChange={(e) => setKycForm({ ...kycForm, addressLine1: e.target.value })}
                data-testid="input-kyc-address1"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>City</Label>
                <Input value={kycForm.city} onChange={(e) => setKycForm({ ...kycForm, city: e.target.value })} data-testid="input-kyc-city" />
              </div>
              <div className="space-y-2">
                <Label>Postal Code</Label>
                <Input value={kycForm.postalCode} onChange={(e) => setKycForm({ ...kycForm, postalCode: e.target.value })} data-testid="input-kyc-postal" />
              </div>
              <div className="space-y-2">
                <Label>Country</Label>
                <Select value={kycForm.country} onValueChange={(v) => setKycForm({ ...kycForm, country: v })}>
                  <SelectTrigger data-testid="select-kyc-country"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GB">United Kingdom</SelectItem>
                    <SelectItem value="AU">Australia</SelectItem>
                    <SelectItem value="US">United States</SelectItem>
                    <SelectItem value="IN">India</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-3 mt-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Button>
              <Button onClick={() => submitKyc.mutate()} disabled={submitKyc.isPending} data-testid="button-submit-kyc">
                {submitKyc.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Submit KYC <ArrowRight className="h-4 w-4 ml-1" /></>}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader className="p-5 pb-3">
            <h2 className="text-lg font-semibold text-foreground">Plan Selection</h2>
            <p className="text-sm text-muted-foreground">Choose a mobile plan to continue</p>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <p className="text-sm text-muted-foreground mb-4">Please visit the Plans page to select your mobile plan.</p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Button>
              <Button onClick={() => setStep(4)} data-testid="button-onboarding-complete">
                Complete <CheckCircle2 className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardContent className="p-8 text-center">
            <CheckCircle2 className="h-16 w-16 text-chart-2 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-foreground mb-2">Onboarding Complete</h2>
            <p className="text-sm text-muted-foreground">Your account is being reviewed. You will be notified once verified.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
