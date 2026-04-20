import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ErrorCard } from "./ErrorCard";

describe("ErrorCard", () => {
  it("renders code, message, hint, retry button when retryable", () => {
    const onRetry = vi.fn();
    render(
      <ErrorCard
        errorMeta={{
          code: "INVALID_CAMPAIGN_NAME_FORMAT",
          hint: "Rebuild preview",
          retryable: true,
          rawMessage: "Name format wrong",
        }}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText("INVALID_CAMPAIGN_NAME_FORMAT")).toBeDefined();
    expect(screen.getByText(/Rebuild preview/)).toBeDefined();
    const btn = screen.getByRole("button", { name: /thử lại/i });
    fireEvent.click(btn);
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("hides retry button when not retryable", () => {
    render(
      <ErrorCard
        errorMeta={{ code: "tenant_mismatch", retryable: false }}
      />,
    );
    expect(screen.queryByRole("button", { name: /thử lại/i })).toBeNull();
  });

  it("falls back to rawMessage when code not in V2 map", () => {
    render(
      <ErrorCard
        errorMeta={{
          code: "UNKNOWN_UPSTREAM_CODE",
          retryable: false,
          rawMessage: "Upstream failed",
        }}
      />,
    );
    expect(screen.getByText("UNKNOWN_UPSTREAM_CODE")).toBeDefined();
    expect(screen.getByText("Upstream failed")).toBeDefined();
  });
});
