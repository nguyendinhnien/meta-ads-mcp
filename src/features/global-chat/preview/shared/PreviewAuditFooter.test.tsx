import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PreviewAuditFooter } from "./PreviewAuditFooter";

describe("PreviewAuditFooter", () => {
  it("renders a single-line row with previewId, TTL, fingerprint, revision", () => {
    render(
      <PreviewAuditFooter
        previewId="art_8b30130ac438452ab92e298c"
        ttlSeconds={1800}
        fingerprint="4f3a2c1b9d8e7f60a5b4c3d2e1f0a9b8"
        revision={0}
      />,
    );
    expect(screen.getByText(/art_8b30130ac438/)).toBeInTheDocument();
    expect(screen.getByText(/fp 4f3a2c1b/)).toBeInTheDocument();
    expect(screen.getByText(/rev 0/)).toBeInTheDocument();
  });

  it("truncates long previewId + fingerprint with title for full on hover", () => {
    const longId = "art_8b30130ac438452ab92e298cFFFFFFFFFFFFFFFFFFFFFFFFFF";
    const { container } = render(
      <PreviewAuditFooter
        previewId={longId}
        ttlSeconds={1800}
        fingerprint="4f3a2c1b9d8e7f60"
        revision={0}
      />,
    );
    const idSpan = container.querySelector(`[title="${longId}"]`);
    expect(idSpan).not.toBeNull();
  });

  it("renders parent line in the same row when parentPreviewId set", () => {
    render(
      <PreviewAuditFooter
        previewId="art_xxx"
        ttlSeconds={1800}
        revision={1}
        parentPreviewId="art_parent_000"
      />,
    );
    expect(screen.getByText(/parent art_parent/)).toBeInTheDocument();
  });
});
