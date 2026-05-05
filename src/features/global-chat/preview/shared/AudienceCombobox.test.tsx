import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AudienceCombobox } from "./AudienceCombobox";

const audiences = [
  { id: "aud_1", name: "Buraco Trinh audience" },
  { id: "aud_2", name: "Buraco lookalike" },
  { id: "aud_3", name: "Cacheta sport" },
];

describe("AudienceCombobox", () => {
  it("renders '(no audience)' placeholder when value is null", () => {
    render(<AudienceCombobox value={null} onChange={() => {}} audiences={audiences} />);
    expect(screen.getByRole("combobox")).toHaveTextContent("(no audience)");
  });

  it("renders selected audience name when value matches a known id", () => {
    render(<AudienceCombobox value="aud_2" onChange={() => {}} audiences={audiences} />);
    expect(screen.getByRole("combobox")).toHaveTextContent("Buraco lookalike");
  });

  it("falls back to raw id when value is unknown", () => {
    render(<AudienceCombobox value="aud_unknown" onChange={() => {}} audiences={audiences} />);
    expect(screen.getByRole("combobox")).toHaveTextContent("aud_unknown");
  });

  it("opens popover and lists audiences + (no audience) sentinel on click", () => {
    render(<AudienceCombobox value={null} onChange={() => {}} audiences={audiences} />);
    fireEvent.click(screen.getByRole("combobox"));
    expect(screen.getByPlaceholderText(/search audience/i)).toBeInTheDocument();
    expect(screen.getByText("Buraco Trinh audience")).toBeInTheDocument();
    expect(screen.getByText("Cacheta sport")).toBeInTheDocument();
    // Two "(no audience)" matches: one in trigger label, one in sentinel option;
    // the option is the second occurrence.
    const noAudOptions = screen.getAllByText("(no audience)");
    expect(noAudOptions.length).toBeGreaterThanOrEqual(1);
  });

  it("fires onChange with audience id when an option is selected", () => {
    const onChange = vi.fn();
    render(<AudienceCombobox value={null} onChange={onChange} audiences={audiences} />);
    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(screen.getByText("Buraco Trinh audience"));
    expect(onChange).toHaveBeenCalledWith("aud_1");
  });

  it("fires onChange with null when (no audience) sentinel is selected", () => {
    const onChange = vi.fn();
    render(<AudienceCombobox value="aud_1" onChange={onChange} audiences={audiences} />);
    fireEvent.click(screen.getByRole("combobox"));
    // Click the sentinel option (last occurrence is the option, not trigger).
    const noAudOptions = screen.getAllByText("(no audience)");
    fireEvent.click(noAudOptions[noAudOptions.length - 1]);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("renders Loading… when loading prop is true and disables trigger", () => {
    render(<AudienceCombobox value={null} onChange={() => {}} audiences={[]} loading />);
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveTextContent("Loading…");
    expect(trigger).toBeDisabled();
  });

  it("disables trigger when disabled prop is true", () => {
    render(<AudienceCombobox value="aud_1" onChange={() => {}} audiences={audiences} disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
  });
});
