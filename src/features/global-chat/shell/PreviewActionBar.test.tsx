import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PreviewActionBar } from "./PreviewActionBar";

describe("PreviewActionBar", () => {
  const baseProps = {
    confirmState: "ready" as const,
    onCopy: vi.fn(),
    onRebuild: vi.fn(),
    onPublishClick: vi.fn(),
    onDiscard: vi.fn(),
  };

  it("renders all 4 buttons enabled on ready", () => {
    render(<PreviewActionBar {...baseProps} />);
    expect(screen.getByRole("button", { name: /copy/i })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /rebuild/i })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /publish/i })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /discard/i })).not.toBeDisabled();
  });

  it("disables all on validating", () => {
    render(<PreviewActionBar {...baseProps} confirmState="validating" />);
    expect(screen.getByRole("button", { name: /copy/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /rebuild/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /publish/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /discard/i })).toBeDisabled();
  });

  it("disables Publish + Discard on published", () => {
    render(<PreviewActionBar {...baseProps} confirmState="published" />);
    expect(screen.getByRole("button", { name: /publish/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /discard/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /copy/i })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /rebuild/i })).not.toBeDisabled();
  });

  it("fires callbacks", () => {
    const props = { ...baseProps, onCopy: vi.fn(), onRebuild: vi.fn(), onPublishClick: vi.fn(), onDiscard: vi.fn() };
    render(<PreviewActionBar {...props} />);
    fireEvent.click(screen.getByRole("button", { name: /copy/i }));
    fireEvent.click(screen.getByRole("button", { name: /rebuild/i }));
    fireEvent.click(screen.getByRole("button", { name: /publish/i }));
    expect(props.onCopy).toHaveBeenCalledOnce();
    expect(props.onRebuild).toHaveBeenCalledOnce();
    expect(props.onPublishClick).toHaveBeenCalledOnce();
  });

  it("shows inline confirm after Discard click", () => {
    const onDiscard = vi.fn();
    render(<PreviewActionBar {...baseProps} onDiscard={onDiscard} />);
    fireEvent.click(screen.getByRole("button", { name: /discard/i }));
    expect(screen.getByText(/discard preview/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onDiscard).toHaveBeenCalledOnce();
  });
});
