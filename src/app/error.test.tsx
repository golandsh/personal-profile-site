import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "@/app/error";

describe("route error page", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reports the error, hides its details, and retries on request", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const error = new Error("INTERNAL_DETAIL");
    const reset = vi.fn<() => void>();

    render(<ErrorPage error={error} reset={reset} />);
    await userEvent.click(screen.getByRole("button", { name: "Try Again" }));

    expect(consoleError).toHaveBeenCalledWith(error);
    expect(screen.queryByText(/INTERNAL_DETAIL/)).not.toBeInTheDocument();
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
