// PRD-11 §5.4 Vietnamese labels — pasted by BA Stage 0 review (2026-04-28).
// Single source of truth; coding agent must NOT edit verbatim text without BA approval.

export const VI_LABELS = {
  // 4 classification badge labels (PRD-11 §5.4 line 393-396 verbatim)
  classification_blocking: "Dữ liệu thiếu quan trọng (blocking)",
  classification_degrading: "Dữ liệu một phần (degrading)",
  classification_nice_to_have: "Thiếu optional (nice_to_have)",
  // none → no badge rendered

  // Tooltip + ARIA (PRD-11 §5.4.1 line 422-425)
  tooltip_field_missing: (field: string, app: string, classification: string) =>
    `${field} null trên app ${app} → ${classification} path per PRD-11 §5.4`,
  aria_label: (classification: string, count: number) =>
    `${classification} badge: ${count} fields missing`,

  // Modal title + body (click-to-expand)
  modal_title: "Chi tiết thiếu dữ liệu",
  modal_missing_fields_header: "Trường thiếu dữ liệu",
  modal_classification_context: "Phân loại nguồn",
  modal_caveat_header: "Cảnh báo nguyên tắc",

  // Weight source signal (PRD-13 §5.3 v1.4 degraded mode)
  weight_source_hardcoded_warning:
    "Phase 1-2 fallback: hardcoded weights (degraded). MCP swap pending Phase 3 ship.",

  // Action
  modal_close: "Đóng",
  modal_view_principle_source: "Xem nguyên tắc gốc",
};

import type { DataGapClassification } from "@/lib/types/decision-event";

export function classificationLabel(c: DataGapClassification): string | null {
  switch (c) {
    case "blocking":
      return VI_LABELS.classification_blocking;
    case "degrading":
      return VI_LABELS.classification_degrading;
    case "nice_to_have":
      return VI_LABELS.classification_nice_to_have;
    case "none":
      return null;
  }
}
