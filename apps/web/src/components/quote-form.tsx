"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CommissionQuoteRequestSchema,
  type CommissionQuoteRequest,
  type RiskBand,
} from "@commission-quote-app/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Friendly labels for the UI; the wire values (LOW/MEDIUM/HIGH) never reach
// the screen.
const RISK_BAND_LABELS: Record<RiskBand, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export interface QuoteFormProps {
  onSubmit: (values: CommissionQuoteRequest) => void;
  isSubmitting: boolean;
}

export function QuoteForm({ onSubmit, isSubmitting }: QuoteFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CommissionQuoteRequest>({
    resolver: zodResolver(CommissionQuoteRequestSchema),
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
      aria-busy={isSubmitting}
    >
      {/* Each field wires aria-invalid + aria-describedby to its error text, so
          a screen reader announces both that the field is invalid and why. */}
      <div className="space-y-1">
        <Label htmlFor="loanAmount">Loan amount (AUD)</Label>
        <Input
          id="loanAmount"
          type="number"
          step="0.01"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.loanAmount)}
          aria-describedby={errors.loanAmount ? "loanAmount-error" : undefined}
          {...register("loanAmount", { valueAsNumber: true })}
        />
        {errors.loanAmount && (
          <p id="loanAmount-error" className="text-sm text-red-600">
            {errors.loanAmount.message}
          </p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="loanTermInMonths">Loan term (months)</Label>
        <Input
          id="loanTermInMonths"
          type="number"
          step="1"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.loanTermInMonths)}
          aria-describedby={errors.loanTermInMonths ? "loanTermInMonths-error" : undefined}
          {...register("loanTermInMonths", { valueAsNumber: true })}
        />
        {errors.loanTermInMonths && (
          <p id="loanTermInMonths-error" className="text-sm text-red-600">
            {errors.loanTermInMonths.message}
          </p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="riskBand">Risk band</Label>
        <Controller
          name="riskBand"
          control={control}
          render={({ field }) => (
            // `?? ""` keeps the Select controlled from first render; without
            // it the value starts undefined and React warns about the
            // uncontrolled-to-controlled switch on first selection.
            <Select
              disabled={isSubmitting}
              value={field.value ?? ""}
              onValueChange={field.onChange}
            >
              <SelectTrigger
                id="riskBand"
                // Default is w-fit; match the full-width inputs above it.
                className="w-full"
                aria-invalid={Boolean(errors.riskBand)}
                aria-describedby={errors.riskBand ? "riskBand-error" : undefined}
              >
                <SelectValue placeholder="Select a risk band" />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(RISK_BAND_LABELS) as RiskBand[]).map((band) => (
                  <SelectItem key={band} value={band}>
                    {RISK_BAND_LABELS[band]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.riskBand && (
          <p id="riskBand-error" className="text-sm text-red-600">
            {errors.riskBand.message}
          </p>
        )}
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            {/* Pure-CSS spinner: no icon dependency, and aria-hidden because
                the live region below is what actually announces the wait. */}
            <span
              aria-hidden="true"
              className="mr-2 inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
            Generating quote...
          </>
        ) : (
          "Generate Quote"
        )}
      </Button>

      {/* Announces the wait to screen readers — the loading counterpart to
          QuoteResult's role="status" and ErrorBanner's role="alert". */}
      <p role="status" aria-live="polite" className="sr-only">
        {isSubmitting ? "Generating quote, please wait" : ""}
      </p>
    </form>
  );
}
