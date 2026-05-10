import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ScheduleFormFields, type ScheduleFormValue } from "./ScheduleFormFields";

const baseValue: ScheduleFormValue = {
  name: "x",
  description: "",
  active: true,
  prompt: "Brief sáng",
  preset: "yesterday",
  frequency: "daily",
  runTime: "09:00",
  timezone: "Asia/Ho_Chi_Minh",
};

describe("ScheduleFormFields", () => {
  it("renders all fields with controlled value", () => {
    render(<ScheduleFormFields value={baseValue} onChange={() => {}} errors={{}} />);
    expect(screen.getByLabelText(/Tên/i)).toHaveValue("x");
    expect(screen.getByLabelText(/Giờ chạy/i)).toHaveValue("09:00");
    expect(screen.getByLabelText(/Prompt/i)).toHaveValue("Brief sáng");
    expect(screen.getByLabelText(/Dữ liệu phân tích/i)).toHaveValue("yesterday");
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
        errors={{
          name: "Tên không được trống",
          timezone: "Dùng tên IANA",
          prompt: "Prompt không được trống",
        }}
      />,
    );
    expect(screen.getByText(/Tên không được trống/)).toBeInTheDocument();
    expect(screen.getByText(/Dùng tên IANA/)).toBeInTheDocument();
    expect(screen.getByText(/Prompt không được trống/)).toBeInTheDocument();
  });

  it("locks fields listed in lockedFields prop", () => {
    render(
      <ScheduleFormFields
        value={baseValue}
        onChange={() => {}}
        errors={{}}
        lockedFields={["preset"]}
      />,
    );
    expect(screen.getByLabelText(/Dữ liệu phân tích/i)).toBeDisabled();
    expect(screen.getByLabelText(/Tên/i)).not.toBeDisabled();
  });
});
