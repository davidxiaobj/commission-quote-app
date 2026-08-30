"use client";

import { useState } from "react";
import type { CommissionQuoteRequest, CommissionQuoteResponse } from "@commission-quote-app/shared";
import { QuoteForm } from "@/components/quote-form";
import { QuoteResult } from "@/components/quote-result";
import { ErrorBanner } from "@/components/error-banner";
import { requestQuote } from "@/lib/api-client";

const BFF_URL = process.env.NEXT_PUBLIC_BFF_URL ?? "http://localhost:4002";

type PageState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; quote: CommissionQuoteResponse }
  | { status: "invalid"; message: string }
  | { status: "error"; message: string };

export default function Page() {
  const [state, setState] = useState<PageState>({ status: "idle" });
  // Kept so Retry can resend without making the user re-enter anything.
  const [lastSubmission, setLastSubmission] = useState<CommissionQuoteRequest | null>(null);

  async function submit(values: CommissionQuoteRequest) {
    setLastSubmission(values);
    setState({ status: "loading" });

    const result = await requestQuote(values, BFF_URL);

    if (result.outcome === "success") {
      setState({ status: "success", quote: result.data });
      return;
    }

    // A server-side validation failure means the payload itself is wrong, so
    // retrying it unchanged would fail identically — surface it without a
    // retry affordance. In practice the client-side schema catches these
    // first; this is the guard for when the two ever disagree.
    if (result.outcome === "validation_error") {
      setState({ status: "invalid", message: result.message });
      return;
    }

    setState({ status: "error", message: result.message });
  }

  function retry() {
    if (lastSubmission) {
      void submit(lastSubmission);
    }
  }

  return (
    <main className="mx-auto max-w-md space-y-6 p-8">
      <h1 className="text-2xl font-semibold">Commission Quote</h1>

      <QuoteForm onSubmit={submit} isSubmitting={state.status === "loading"} />

      {state.status === "success" && <QuoteResult quote={state.quote} />}
      {state.status === "invalid" && <ErrorBanner message={state.message} />}
      {state.status === "error" && <ErrorBanner message={state.message} onRetry={retry} />}
    </main>
  );
}
