"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { Copy, CheckCircle } from "lucide-react";

const schema = z.object({
  payeeName: z.string().min(1, "Payee name is required"),
  description: z.string().min(5, "Description is required"),
  estimatedAmount: z.string().min(1, "Amount is required"),
  costCentre: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function NewRequestClient() {
  const [step, setStep] = useState<1 | 2>(1);
  const [formUrl, setFormUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    const amount = parseFloat(data.estimatedAmount);
    if (isNaN(amount) || amount <= 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, estimatedAmount: parseFloat(data.estimatedAmount) }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to create request");
      }

      const result = await res.json();
      setFormUrl(result.formUrl);
      setStep(2);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(formUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Copied!", description: "Form link copied to clipboard." });
  };

  if (step === 2) {
    return (
      <div className="max-w-lg mx-auto">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-2">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <CardTitle>Request Created!</CardTitle>
            <CardDescription>
              Share this link with the vendor/payee to collect their payment details and invoice.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Shareable Form Link</Label>
              <div className="flex gap-2">
                <Input value={formUrl} readOnly className="text-sm" />
                <Button onClick={copyLink} variant="outline" className="shrink-0">
                  {copied ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                This link expires in {process.env.NEXT_PUBLIC_FORM_LINK_EXPIRY_DAYS ?? 7} days.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setStep(1);
                  setFormUrl("");
                }}
              >
                Create Another
              </Button>
              <Button className="flex-1" asChild>
                <a href="/internal/requests">View Requests</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">New Payment Request</h1>
        <p className="text-muted-foreground">Create a request and generate a link to send to the payee.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Request Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Payee Name</Label>
              <Input {...register("payeeName")} placeholder="e.g. John Doe / Acme Sdn Bhd" />
              {errors.payeeName && (
                <p className="text-xs text-destructive">{errors.payeeName.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Description / Purpose</Label>
              <Textarea
                {...register("description")}
                placeholder="e.g. Social media content creation for Q1 2025 campaign"
                rows={3}
              />
              {errors.description && (
                <p className="text-xs text-destructive">{errors.description.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Estimated Invoice Amount (MYR)</Label>
              <Input
                {...register("estimatedAmount")}
                type="number"
                step="0.01"
                placeholder="0.00"
              />
              {errors.estimatedAmount && (
                <p className="text-xs text-destructive">{errors.estimatedAmount.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Cost Centre (optional)</Label>
              <Input {...register("costCentre")} placeholder="e.g. MKT-2025-Q1" />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Creating..." : "Create Request & Generate Link"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
