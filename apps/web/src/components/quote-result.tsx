import type { CommissionQuoteResponse } from "@commission-quote-app/shared";

const currencyFormatter = new Intl.NumberFormat("en-AU", {
  style: "currency",
  currency: "AUD",
});

export function QuoteResult({ quote }: { quote: CommissionQuoteResponse }) {
  // role="status" announces the quote to a screen reader when it arrives —
  // the counterpart to ErrorBanner's role="alert".
  return (
    <div
      role="status"
      data-testid="quote-result"
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      {/* The total is the answer the user came for, so it gets the weight.
          The rate and id are supporting evidence, not peers. */}
      <div className="border-b border-border px-6 py-6 sm:px-8">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Total commission
        </p>
        <p className="tabular mt-2 text-4xl font-semibold tracking-tight text-foreground sm:text-[2.75rem]">
          {currencyFormatter.format(quote.totalCommission)}
        </p>
      </div>

      <dl className="divide-y divide-border">
        <div className="flex items-baseline justify-between gap-4 px-6 py-3.5 sm:px-8">
          <dt className="text-sm text-muted-foreground">Commission rate</dt>
          <dd className="tabular text-sm font-medium text-foreground">
            {(quote.commissionRate * 100).toFixed(2)}%
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 px-6 py-3.5 sm:px-8">
          <dt className="shrink-0 text-sm text-muted-foreground">Quote ID</dt>
          {/* Long opaque identifier: let it wrap rather than overflow the card. */}
          <dd className="identifier min-w-0 break-all text-right text-xs text-muted-foreground">
            {quote.quoteId}
          </dd>
        </div>
      </dl>
    </div>
  );
}
