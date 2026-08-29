import type { CommissionQuoteResponse } from "@commission-quote-app/shared";

const currencyFormatter = new Intl.NumberFormat("en-AU", {
  style: "currency",
  currency: "AUD",
});

export function QuoteResult({ quote }: { quote: CommissionQuoteResponse }) {
  // role="status" announces the quote to a screen reader when it arrives —
  // the counterpart to ErrorBanner's role="alert".
  return (
    <div className="rounded-md border p-4 space-y-1" role="status" data-testid="quote-result">
      <p>
        Quote ID: <span className="font-mono">{quote.quoteId}</span>
      </p>
      <p>
        Commission rate: <span>{(quote.commissionRate * 100).toFixed(2)}%</span>
      </p>
      <p>
        Total commission: <span>{currencyFormatter.format(quote.totalCommission)}</span>
      </p>
    </div>
  );
}
