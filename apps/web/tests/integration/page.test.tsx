import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "@/app/page";
import * as apiClient from "@/lib/api-client";

afterEach(() => {
  vi.restoreAllMocks();
});

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Loan amount (AUD)"), "250000");
  await user.type(screen.getByLabelText("Loan term (months)"), "360");
  await user.click(screen.getByRole("combobox", { name: /risk band/i }));
  await user.click(await screen.findByRole("option", { name: "Low" }));
  await user.click(screen.getByRole("button", { name: /generate quote/i }));
}

describe("Page", () => {
  it("renders the quote on a successful submission", async () => {
    const quote = { quoteId: "abc-123", commissionRate: 0.0225, totalCommission: 5625 };
    vi.spyOn(apiClient, "requestQuote").mockResolvedValue({ outcome: "success", data: quote });
    const user = userEvent.setup();

    render(<Page />);
    await fillAndSubmit(user);

    expect(await screen.findByText("abc-123")).toBeInTheDocument();
    expect(screen.getByText("2.25%")).toBeInTheDocument();
    expect(screen.getByText("$5,625.00")).toBeInTheDocument();
  });

  it("renders an error banner with a retry button on a retryable failure", async () => {
    vi.spyOn(apiClient, "requestQuote").mockResolvedValue({
      outcome: "server_error",
      message: "Unable to reach the vendor right now",
      retryable: true,
    });
    const user = userEvent.setup();

    render(<Page />);
    await fillAndSubmit(user);

    expect(await screen.findByText("Unable to reach the vendor right now")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
  });

  it("offers no retry when the failure would reproduce itself", async () => {
    // An INTERNAL_ERROR is our own fault; a Retry button would promise the
    // user something the system cannot deliver.
    vi.spyOn(apiClient, "requestQuote").mockResolvedValue({
      outcome: "server_error",
      message: "Something went wrong on our side",
      retryable: false,
    });
    const user = userEvent.setup();

    render(<Page />);
    await fillAndSubmit(user);

    expect(await screen.findByText("Something went wrong on our side")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /retry/i })).not.toBeInTheDocument();
  });

  it("shows a banner with no retry when a validation error names no form field", async () => {
    vi.spyOn(apiClient, "requestQuote").mockResolvedValue({
      outcome: "validation_error",
      message: "Invalid request payload",
      fields: { somethingTheFormHasNoInputFor: "unusable here" },
    });
    const user = userEvent.setup();

    render(<Page />);
    await fillAndSubmit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid request payload");
    expect(screen.queryByRole("button", { name: /retry/i })).not.toBeInTheDocument();
  });

  it("routes server-side field errors onto the form input", async () => {
    vi.spyOn(apiClient, "requestQuote").mockResolvedValue({
      outcome: "validation_error",
      message: "Invalid request payload",
      fields: { loanAmount: "Loan amount must be positive" },
    });
    const user = userEvent.setup();

    render(<Page />);
    await fillAndSubmit(user);

    expect(await screen.findByText("Loan amount must be positive")).toBeInTheDocument();
    // Inline on the field, not duplicated in a banner beneath the form.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
