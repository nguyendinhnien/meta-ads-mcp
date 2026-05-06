import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ArtifactFrame } from "./ArtifactFrame";

describe("ArtifactFrame", () => {
  it("renders title + state + revision + body; ids exposed via popover", () => {
    render(
      <ArtifactFrame
        title="EDIT PREVIEW"
        state="proposed"
        revision={2}
        previewId="cmpm_abc123"
      >
        <div>body content</div>
      </ArtifactFrame>,
    );
    expect(screen.getByText("EDIT PREVIEW")).toBeInTheDocument();
    // "proposed" state renders as "ready to review" badge in the A2 UI.
    expect(screen.getByText(/ready to review/i)).toBeInTheDocument();
    expect(screen.getByText(/rev 2/)).toBeInTheDocument();
    expect(screen.getByText("body content")).toBeInTheDocument();
    // previewId moved into the info popover; click trigger to surface it.
    fireEvent.click(screen.getByLabelText(/show preview ids/i));
    expect(screen.getByText("cmpm_abc123")).toBeInTheDocument();
  });

  it("renders parent preview id inside the info popover when provided", () => {
    render(
      <ArtifactFrame
        title="CREATE PREVIEW"
        state="proposed"
        revision={0}
        previewId="cmp_x2"
        parentPreviewId="cmp_x1"
      >
        <div>body</div>
      </ArtifactFrame>,
    );
    fireEvent.click(screen.getByLabelText(/show preview ids/i));
    expect(screen.getByText("cmp_x1")).toBeInTheDocument();
  });

  it("renders agent intent slot when provided", () => {
    render(
      <ArtifactFrame
        title="EDIT PREVIEW"
        state="proposed"
        revision={0}
        previewId="cmp"
        intentSlot={<div>intent here</div>}
      >
        <div>body</div>
      </ArtifactFrame>,
    );
    expect(screen.getByText("intent here")).toBeInTheDocument();
  });
});
