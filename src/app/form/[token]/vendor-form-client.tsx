"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MALAYSIAN_BANKS } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

const individualSchema = z.object({
  entityType: z.literal("INDIVIDUAL"),
  fullName: z.string().min(2, "Full name is required"),
  icNumber: z
    .string()
    .regex(/^\d{6}-\d{2}-\d{4}$/, "IC format: YYMMDD-PB-####"),
  tinNumber: z.string().optional(),
  bankName: z.string().min(1, "Bank name is required"),
  bankAccountNumber: z.string().min(5, "Bank account number is required"),
  accountHolderName: z.string().min(2, "Account holder name is required"),
  contactEmail: z.string().email("Valid email required"),
  contactPhone: z
    .string()
    .regex(/^\+60\d{8,10}$/, "Phone format: +60XXXXXXXXX"),
});

const businessSchema = z.object({
  entityType: z.literal("BUSINESS"),
  companyName: z.string().min(2, "Company name is required"),
  brn: z
    .string()
    .regex(/^\d{10}-[A-Z]$/, "BRN format: XXXXXXXXXX-X"),
  sstNumber: z.string().optional(),
  tinNumber: z.string().optional(),
  bankName: z.string().min(1, "Bank name is required"),
  bankAccountNumber: z.string().min(5, "Bank account number is required"),
  accountHolderName: z.string().min(2, "Account holder name is required"),
  contactPersonName: z.string().min(2, "Contact person name is required"),
  contactEmail: z.string().email("Valid email required"),
  contactPhone: z
    .string()
    .regex(/^\+60\d{8,10}$/, "Phone format: +60XXXXXXXXX"),
});

type FormData =
  | (z.infer<typeof individualSchema> & { file?: FileList })
  | (z.infer<typeof businessSchema> & { file?: FileList });

interface Props {
  requestId: string;
  token: string;
  description: string;
  estimatedAmount: string;
  department: string;
  creatorName: string;
}

export default function VendorFormClient({
  requestId,
  token,
  description,
  estimatedAmount,
  department,
  creatorName,
}: Props) {
  const [entityType, setEntityType] = useState<"INDIVIDUAL" | "BUSINESS">("INDIVIDUAL");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const schema = entityType === "INDIVIDUAL" ? individualSchema : businessSchema;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    reset,
  } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: { entityType },
  });

  const onSubmit = async (data: FormData) => {
    if (!selectedFile) {
      toast({ title: "Invoice required", description: "Please upload your invoice file.", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("token", token);
      formData.append("data", JSON.stringify(data));
      formData.append("file", selectedFile);

      const res = await fetch("/api/form/submit", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Submission failed");
      }

      setSubmitted(true);
    } catch (err: any) {
      toast({
        title: "Submission failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full text-center p-8">
          <div className="text-6xl mb-4">✅</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Submission Successful!</h1>
          <p className="text-gray-600">
            Thank you! Your invoice has been submitted successfully. You will receive a confirmation
            email shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary rounded-lg mb-4">
            <span className="text-primary-foreground font-bold text-xl">PT</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Invoice Submission Form</h1>
          <p className="text-gray-600 mt-1">
            Requested by <strong>{creatorName}</strong> · {department} Department
          </p>
        </div>

        {/* Request Details */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Payment Request Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Purpose</span>
              <p className="font-medium">{description}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Estimated Amount</span>
              <p className="font-medium">MYR {parseFloat(estimatedAmount).toLocaleString("en-MY", { minimumFractionDigits: 2 })}</p>
            </div>
          </CardContent>
        </Card>

        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Entity Type */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Payee Type</CardTitle>
              <CardDescription>Are you submitting as an individual or a business?</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={entityType}
                onValueChange={(v) => {
                  setEntityType(v as "INDIVIDUAL" | "BUSINESS");
                  reset({ entityType: v });
                }}
                className="flex gap-6"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="INDIVIDUAL" id="individual" />
                  <Label htmlFor="individual">Individual</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="BUSINESS" id="business" />
                  <Label htmlFor="business">Business</Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Fields */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">
                {entityType === "INDIVIDUAL" ? "Personal Information" : "Business Information"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {entityType === "INDIVIDUAL" ? (
                <>
                  <Field label="Full Name (as per IC)" error={errors.fullName?.message as string}>
                    <Input {...register("fullName")} placeholder="Muhammad Ali bin Ahmad" />
                  </Field>
                  <Field label="IC Number" error={errors.icNumber?.message as string}>
                    <Input {...register("icNumber")} placeholder="900101-14-1234" />
                    <p className="text-xs text-muted-foreground mt-1">Format: YYMMDD-PB-####</p>
                  </Field>
                  <Field label="TIN Number (optional)" error={errors.tinNumber?.message as string}>
                    <Input {...register("tinNumber")} placeholder="IG12345678090" />
                  </Field>
                </>
              ) : (
                <>
                  <Field label="Company Name" error={errors.companyName?.message as string}>
                    <Input {...register("companyName")} placeholder="ABC Sdn Bhd" />
                  </Field>
                  <Field label="Business Registration Number (SSM)" error={errors.brn?.message as string}>
                    <Input {...register("brn")} placeholder="1234567890-A" />
                    <p className="text-xs text-muted-foreground mt-1">Format: XXXXXXXXXX-X</p>
                  </Field>
                  <Field label="SST Number (optional)" error={errors.sstNumber?.message as string}>
                    <Input {...register("sstNumber")} placeholder="W10-1234-12345678" />
                  </Field>
                  <Field label="TIN Number (optional)" error={errors.tinNumber?.message as string}>
                    <Input {...register("tinNumber")} placeholder="C1234567890" />
                  </Field>
                  <Field label="Contact Person Name" error={(errors as any).contactPersonName?.message as string}>
                    <Input {...register("contactPersonName")} placeholder="John Doe" />
                  </Field>
                </>
              )}
            </CardContent>
          </Card>

          {/* Banking Details */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Banking Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Bank Name" error={errors.bankName?.message as string}>
                <Select onValueChange={(v) => setValue("bankName", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select bank" />
                  </SelectTrigger>
                  <SelectContent>
                    {MALAYSIAN_BANKS.map((bank) => (
                      <SelectItem key={bank} value={bank}>
                        {bank}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Bank Account Number" error={errors.bankAccountNumber?.message as string}>
                <Input {...register("bankAccountNumber")} placeholder="1234567890" />
              </Field>
              <Field label="Account Holder Name" error={errors.accountHolderName?.message as string}>
                <Input {...register("accountHolderName")} placeholder="Muhammad Ali bin Ahmad" />
              </Field>
            </CardContent>
          </Card>

          {/* Contact */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Contact Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Email Address" error={errors.contactEmail?.message as string}>
                <Input {...register("contactEmail")} type="email" placeholder="example@email.com" />
              </Field>
              <Field label="Phone Number" error={errors.contactPhone?.message as string}>
                <Input {...register("contactPhone")} placeholder="+60123456789" />
                <p className="text-xs text-muted-foreground mt-1">Format: +60XXXXXXXXX</p>
              </Field>
            </CardContent>
          </Card>

          {/* Invoice Upload */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Invoice Upload</CardTitle>
              <CardDescription>Upload your invoice (PDF, JPG, or PNG — max 10MB)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center">
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  id="invoice-file"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 10 * 1024 * 1024) {
                        toast({ title: "File too large", description: "Max file size is 10MB", variant: "destructive" });
                        e.target.value = "";
                        return;
                      }
                      setSelectedFile(file);
                    }
                  }}
                />
                <label htmlFor="invoice-file" className="cursor-pointer">
                  {selectedFile ? (
                    <div>
                      <p className="font-medium text-green-700">✓ {selectedFile.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <p className="text-xs text-primary mt-2">Click to change file</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-muted-foreground">Click to upload invoice</p>
                      <p className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG up to 10MB</p>
                    </div>
                  )}
                </label>
              </div>
            </CardContent>
          </Card>

          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Invoice"}
          </Button>

          <p className="text-xs text-center text-muted-foreground mt-4">
            Your information is securely stored and used only for payment processing purposes.
          </p>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
