import { Button } from "@/components/ui/button";

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-md border border-red-300 bg-red-50 p-4 space-y-2" role="alert">
      <p className="text-red-800">{message}</p>
      {/* No retry for a rejected payload: resending it unchanged fails the
          same way. Only transient vendor failures are worth retrying. */}
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
