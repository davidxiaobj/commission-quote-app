"use client";

import { useState } from "react";
import type { CommissionQuoteRequest, CommissionQuoteResponse } from "@commission-quote-app/shared";
import { QuoteForm, type ServerFieldErrors } from "@/components/quote-form";
import { QuoteResult } from "@/components/quote-result";
import { ErrorBanner } from "@/components/error-banner";
import { requestQuote } from "@/lib/api-client";

const BFF_URL = process.env.NEXT_PUBLIC_BFF_URL ?? "http://localhost:4002";

// `retryable` rather than separate error states: what the UI needs to know is
// whether offering Retry is honest, and that is data about one failure, not a
// different kind of failure.
type PageState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; quote: CommissionQuoteResponse }
  | { status: "error"; message: string; retryable: boolean };

const FIELD_NAMES = ["loanAmount", "loanTermInMonths", "riskBand"] as const;

/** Keeps only the keys the form actually has inputs for. */
function toFieldErrors(fields: Record<string, string>): ServerFieldErrors {
  const result: ServerFieldErrors = {};
  for (const name of FIELD_NAMES) {
    if (fields[name]) result[name] = fields[name];
  }
  return result;
}

export default function Page() {
  const [state, setState] = useState<PageState>({ status: "idle" });
  // Kept so Retry can resend without making the user re-enter anything.
  const [lastSubmission, setLastSubmission] = useState<CommissionQuoteRequest | null>(null);

  async function submit(values: CommissionQuoteRequest): Promise<ServerFieldErrors | undefined> {
    setLastSubmission(values);
    setState({ status: "loading" });

    const result = await requestQuote(values, BFF_URL);

    if (result.outcome === "success") {
      setState({ status: "success", quote: result.data });
      return;
    }

    // A server-side validation failure means the payload itself is wrong, so
    // retrying it unchanged would fail identically. In practice the
    // client-side schema catches these first; this is the guard for when the
    // two ever disagree. Hand the field errors back to the form so they land
    // on the inputs — a banner repeating them would make the user map each
    // message to a field themselves.
    if (result.outcome === "validation_error") {
      const fieldErrors = toFieldErrors(result.fields);
      const hasFieldErrors = Object.keys(fieldErrors).length > 0;
      setState(
        hasFieldErrors
          ? { status: "idle" }
          : { status: "error", message: result.message, retryable: false }
      );
      return hasFieldErrors ? fieldErrors : undefined;
    }

    setState({ status: "error", message: result.message, retryable: result.retryable });
  }

  function retry() {
    if (lastSubmission) {
      void submit(lastSubmission);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border bg-background">
        <div className="mx-auto w-full max-w-2xl px-6 py-4 sm:px-8">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Lending Platform
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10 sm:px-8 sm:py-14">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]">
            Commission Quote
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Enter the loan details to generate a commission quote.
          </p>
        </div>

        <section
          aria-label="Loan details"
          className="rounded-lg border border-border bg-card p-6 shadow-[0_1px_2px_0_oklch(0_0_0/0.04)] sm:p-8"
        >
          <QuoteForm onSubmit={submit} isSubmitting={state.status === "loading"} />
        </section>

        {/* One slot for whatever the submission produced, so the outcome always
            appears in the same place rather than shifting with its type. */}
        {state.status !== "idle" && state.status !== "loading" && (
          <div className="mt-6">
            {state.status === "success" && <QuoteResult quote={state.quote} />}
            {state.status === "error" && (
              <ErrorBanner
                message={state.message}
                onRetry={state.retryable ? retry : undefined}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
