// PRD-12 §5.5 Vietnamese labels — pasted by BA Stage 0 review (2026-04-28).
// Single source of truth; coding agent must NOT edit verbatim text without BA approval.

export const VI_LABELS = {
  // Page titles + nav
  page_title_list: "Nguyên tắc",
  page_title_new: "Tạo nguyên tắc mới",
  page_title_edit: "Sửa nguyên tắc",
  page_title_review: "Xét duyệt nguyên tắc",
  sidebar_nav: "Nguyên tắc",

  // Search + filter
  search_placeholder: "Tìm kiếm nguyên tắc...",
  filter_domain: "Lĩnh vực",
  filter_all: "Tất cả",
  empty_state: "Không có nguyên tắc nào khớp bộ lọc. Xóa bộ lọc để xem tất cả.",

  // Form fields
  field_principle_text: "Nội dung nguyên tắc",
  field_domain: "Lĩnh vực",
  field_caveat_inline: "Lưu ý kèm theo",
  field_status: "Trạng thái",

  // Status enum
  status_active: "Hoạt động",
  status_archived: "Đã lưu trữ",

  // Domain enum (6 values)
  domain_budget: "Ngân sách",
  domain_targeting: "Nhắm mục tiêu",
  domain_creative: "Sáng tạo",
  domain_attribution: "Quy chuẩn nguồn",
  domain_experimentation: "Thử nghiệm",
  domain_general: "Chung",

  // Approval status enum (5 values)
  approval_status_draft: "Bản nháp",
  approval_status_pending_approval: "Chờ duyệt",
  approval_status_approved: "Đã duyệt",
  approval_status_rejected: "Đã từ chối",
  approval_status_changes_requested: "Yêu cầu chỉnh sửa",

  // Action buttons
  btn_new_principle: "Tạo nguyên tắc mới",
  btn_submit_for_approval: "Gửi để duyệt",
  btn_approve: "Phê duyệt",
  btn_request_changes: "Yêu cầu chỉnh sửa",
  btn_reject: "Từ chối",
  btn_view_history: "Xem lịch sử",
  btn_cancel: "Hủy",
  btn_confirm: "Xác nhận",

  // Pending badge (F-5 v1 generic, no name)
  pending_badge: "Chờ duyệt cấp 2 (đang phân công)",

  // Lock guard
  edit_lock_banner: "Đang chờ duyệt — không chỉnh sửa được trong khi chờ",

  // Dialog placeholders
  reject_reason_label: "Lý do từ chối",
  reject_reason_placeholder: "Nhập lý do từ chối (bắt buộc)",
  request_changes_label: "Nội dung yêu cầu chỉnh sửa",
  request_changes_placeholder: "Mô tả thay đổi cần thực hiện (bắt buộc)",

  // Toast messages
  toast_submit_success: "Đã gửi để duyệt",
  toast_approve_success: "Đã phê duyệt",
  toast_reject_success: "Đã từ chối",
  toast_request_changes_success: "Đã gửi yêu cầu chỉnh sửa",
  toast_error_generic: "Có lỗi xảy ra. Vui lòng thử lại.",
  // Defensive: BE returns 409 with detail.type === "SELF_APPROVAL_BLOCKED"
  // only if the 2-person gate flag is re-enabled server-side (default off
  // since 2026-05-06). Surface a friendly Vietnamese message instead of
  // the raw type string.
  toast_self_approval_blocked: "Bạn không thể tự duyệt principle do chính mình submit.",

  // Lifecycle (active ⇄ archived) — status_active / status_archived already
  // declared above in the Status enum block; keep that pair as the single
  // source of truth.
  filter_show_archived: "Hiện principle đã lưu trữ",
  btn_archive: "Lưu trữ",
  btn_restore: "Khôi phục",
  dialog_archive_title: "Lưu trữ principle?",
  dialog_archive_desc:
    "Principle sẽ bị ẩn khỏi danh sách 'Đang dùng' và không áp dụng cho prompt agent. Anh có thể Khôi phục bất kỳ lúc nào.",
  dialog_restore_title: "Khôi phục principle?",
  dialog_restore_desc:
    "Principle sẽ trở lại danh sách 'Đang dùng' và áp dụng cho prompt agent.",
  toast_archive_success: "Đã lưu trữ principle",
  toast_restore_success: "Đã khôi phục principle",

  // Char counters
  counter_remaining: (count: number) => `Còn ${count} ký tự`,
  counter_limit: (current: number, max: number) => `${current}/${max} ký tự`,

  // History timeline
  history_title: "Lịch sử thay đổi",
  history_version: (n: number) => `Phiên bản ${n}`,
  history_changed_by: "Sửa bởi",
  history_changed_at: "Thời gian",
  history_change_reason: "Lý do thay đổi",
  history_no_versions: "Chưa có lịch sử thay đổi.",
};

import type { ApprovalStatus, PrincipleDomain } from "@/lib/types/principle";

export function domainLabel(d: PrincipleDomain): string {
  switch (d) {
    case "budget": return VI_LABELS.domain_budget;
    case "targeting": return VI_LABELS.domain_targeting;
    case "creative": return VI_LABELS.domain_creative;
    case "attribution": return VI_LABELS.domain_attribution;
    case "experimentation": return VI_LABELS.domain_experimentation;
    case "general": return VI_LABELS.domain_general;
  }
}

export function approvalStatusLabel(s: ApprovalStatus): string {
  switch (s) {
    case "draft": return VI_LABELS.approval_status_draft;
    case "pending_approval": return VI_LABELS.approval_status_pending_approval;
    case "approved": return VI_LABELS.approval_status_approved;
    case "rejected": return VI_LABELS.approval_status_rejected;
    case "changes_requested": return VI_LABELS.approval_status_changes_requested;
  }
}
