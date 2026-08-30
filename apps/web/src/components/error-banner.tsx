import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    // Semantic destructive token rather than a hardcoded red: the old
    // red-50/red-300 pair rendered as a glaring light card in dark mode.
    <div
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 sm:p-8"
    >
      <div className="flex gap-3">
        {/* Decorative: the message beside it already carries the meaning. */}
        <TriangleAlert
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-destructive"
        />
        <div className="min-w-0 space-y-3">
          <p className="text-sm leading-relaxed text-foreground">{message}</p>
          {/* No retry for a rejected payload: resending it unchanged fails the
              same way. Only transient vendor failures are worth retrying. */}
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
