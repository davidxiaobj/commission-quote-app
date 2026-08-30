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

    // Called with the parsed values alone: the form owns the submit event and
    // no longer forwards it, because the handler now answers with field errors
    // rather than reaching back into the DOM.
    expect(onSubmit).toHaveBeenCalledWith({
      loanAmount: 250000,
      loanTermInMonths: 360,
      riskBand: "LOW",
    });
  });

  it("puts server-reported field errors on the matching input", async () => {
    // The client-side schema normally catches these first; this is the path
    // for when the server disagrees anyway. Without it the message would only
    // reach a banner, leaving the user to work out which field it meant.
    const onSubmit = vi.fn().mockResolvedValue({ loanAmount: "Exceeds the lending limit" });
    const user = userEvent.setup();
    render(<QuoteForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.type(screen.getByLabelText("Loan amount (AUD)"), "250000");
    await user.type(screen.getByLabelText("Loan term (months)"), "360");
    await user.click(screen.getByRole("combobox", { name: /risk band/i }));
    await user.click(await screen.findByRole("option", { name: "Low" }));
    await user.click(screen.getByRole("button", { name: /generate quote/i }));

    expect(await screen.findByText("Exceeds the lending limit")).toBeInTheDocument();
    expect(screen.getByLabelText("Loan amount (AUD)")).toHaveAttribute("aria-invalid", "true");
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
