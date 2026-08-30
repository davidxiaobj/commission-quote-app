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

/** Field name -> message, as returned by the BFF's VALIDATION_ERROR response. */
export type ServerFieldErrors = Partial<Record<keyof CommissionQuoteRequest, string>>;

export interface QuoteFormProps {
  /**
   * Resolving with field errors puts them on the matching inputs. Returning
   * them from the submit handler — rather than pushing them back in as a prop
   * — keeps this an event, so no effect is needed to apply them.
   */
  onSubmit: (values: CommissionQuoteRequest) => void | Promise<ServerFieldErrors | void>;
  isSubmitting: boolean;
}

export function QuoteForm({ onSubmit, isSubmitting }: QuoteFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CommissionQuoteRequest>({
    resolver: zodResolver(CommissionQuoteRequestSchema),
  });

  // The client-side schema normally catches these first; this is what happens
  // when the server disagrees anyway, and it puts the message on the field it
  // belongs to instead of in a banner the user has to map back themselves.
  const submit = handleSubmit(async (values) => {
    const serverFieldErrors = await onSubmit(values);
    if (!serverFieldErrors) return;

    for (const [name, message] of Object.entries(serverFieldErrors)) {
      setError(name as keyof CommissionQuoteRequest, { type: "server", message });
    }
  });

  return (
    <form
      // `void`, not a bare `submit`: react-hook-form's handleSubmit returns a
      // promise it settles itself, and an onSubmit attribute has nowhere to
      // put one. Same idiom as page.tsx's retry — the discard is deliberate.
      onSubmit={(event) => void submit(event)}
      className="space-y-5"
      noValidate
      aria-busy={isSubmitting}
    >
      {/* Each field wires aria-invalid + aria-describedby to its error text, so
          a screen reader announces both that the field is invalid and why. */}
      <div className="space-y-1.5">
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
          <p id="loanAmount-error" className="text-sm text-destructive">
            {errors.loanAmount.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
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
          <p id="loanTermInMonths-error" className="text-sm text-destructive">
            {errors.loanTermInMonths.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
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
          <p id="riskBand-error" className="text-sm text-destructive">
            {errors.riskBand.message}
          </p>
        )}
      </div>

      {/* Divider before the action: the submit button acts on the fields
          above it rather than being another field in the stack. */}
      <div className="border-t border-border pt-5">
        <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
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
      </div>

      {/* Announces the wait to screen readers — the loading counterpart to
          QuoteResult's role="status" and ErrorBanner's role="alert". */}
      <p role="status" aria-live="polite" className="sr-only">
        {isSubmitting ? "Generating quote, please wait" : ""}
      </p>
    </form>
  );
}
