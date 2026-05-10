import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ScheduleFormFields, type ScheduleFormValue } from "./ScheduleFormFields";

const baseValue: ScheduleFormValue = {
  name: "x",
  description: "",
  active: true,
  frequency: "daily",
  runTime: "09:00",
  timezone: "Asia/Ho_Chi_Minh",
};

describe("ScheduleFormFields", () => {
  it("renders all fields with controlled value", () => {
    render(<ScheduleFormFields value={baseValue} onChange={() => {}} errors={{}} />);
    expect(screen.getByLabelText(/Tên/i)).toHaveValue("x");
    expect(screen.getByLabelText(/Giờ chạy/i)).toHaveValue("09:00");
  });

  it("emits onChange patch on field edit", () => {
    const onChange = vi.fn();
    render(<ScheduleFormFields value={baseValue} onChange={onChange} errors={{}} />);
    fireEvent.change(screen.getByLabelText(/Tên/i), { target: { value: "Brief" } });
    expect(onChange).toHaveBeenCalledWith({ name: "Brief" });
  });

  it("renders inline error per field when provided", () => {
    render(
      <ScheduleFormFields
        value={baseValue}
        onChange={() => {}}
        errors={{ name: "Tên không được trống", timezone: "Dùng tên IANA" }}
      />,
    );
    expect(screen.getByText(/Tên không được trống/)).toBeInTheDocument();
    expect(screen.getByText(/Dùng tên IANA/)).toBeInTheDocument();
  });
});
