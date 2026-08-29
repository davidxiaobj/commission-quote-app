import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuoteForm } from "@/components/quote-form";

describe("QuoteForm", () => {
  it("shows a validation error and does not submit when loanAmount is not positive", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<QuoteForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.type(screen.getByLabelText("Loan amount (AUD)"), "0");
    await user.click(screen.getByRole("button", { name: /generate quote/i }));

    expect(await screen.findByText("Loan amount must be positive")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits parsed values when the form is valid", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<QuoteForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.type(screen.getByLabelText("Loan amount (AUD)"), "250000");
    await user.type(screen.getByLabelText("Loan term (months)"), "360");
    await user.click(screen.getByRole("combobox", { name: /risk band/i }));
    await user.click(await screen.findByRole("option", { name: "Low" }));
    await user.click(screen.getByRole("button", { name: /generate quote/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      { loanAmount: 250000, loanTermInMonths: 360, riskBand: "LOW" },
      expect.anything()
    );
  });

  it("shows a human-readable error when no risk band is chosen", async () => {
    const user = userEvent.setup();
    render(<QuoteForm onSubmit={vi.fn()} isSubmitting={false} />);

    await user.type(screen.getByLabelText("Loan amount (AUD)"), "250000");
    await user.type(screen.getByLabelText("Loan term (months)"), "360");
    await user.click(screen.getByRole("button", { name: /generate quote/i }));

    // Not zod's default enum message, which would leak the wire values
    // (LOW/MEDIUM/HIGH) into the UI.
    expect(await screen.findByText("Please select a risk band")).toBeInTheDocument();
  });

  it("disables the form and announces the wait while isSubmitting is true", () => {
    render(<QuoteForm onSubmit={vi.fn()} isSubmitting={true} />);

    expect(screen.getByRole("button", { name: /generating quote/i })).toBeDisabled();
    expect(screen.getByLabelText("Loan amount (AUD)")).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Generating quote, please wait");
  });

  it("announces nothing and enables the form when not submitting", () => {
    render(<QuoteForm onSubmit={vi.fn()} isSubmitting={false} />);

    expect(screen.getByRole("button", { name: /generate quote/i })).toBeEnabled();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
