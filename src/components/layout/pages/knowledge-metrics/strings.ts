// PRD-12 §5.5 Vietnamese labels — Metrics catalog (Data Lead governance).
// Single source of truth; do not edit verbatim text without BA approval.

export const VI_LABELS = {
  page_title_list: "Metrics (catalog)",
  page_title_new: "Tạo metric mới",
  page_title_edit: "Sửa metric",
  sidebar_nav: "Metrics",

  search_placeholder: "Tìm theo metric_key...",
  empty_state_no_data: "Chưa có metric nào.",
  empty_state_no_match: "Không có metric khớp bộ lọc.",

  field_metric_key: "Khóa metric (metric_key)",
  field_metric_key_help_create:
    "Chỉ chữ thường + số + underscore, bắt đầu bằng chữ. Tối đa 64 ký tự.",
  field_metric_key_help_edit:
    "Khóa metric không thể đổi. Để đổi tên: xóa + tạo mới.",
  field_definition: "Định nghĩa",
  field_definition_placeholder: "Mô tả ý nghĩa metric, công thức tính...",
  field_caveats: "Lưu ý",
  field_caveats_placeholder:
    "Ngữ cảnh áp dụng, edge case, hạn chế dữ liệu... (tùy chọn)",
  field_attribution_source: "Nguồn quy chuẩn",
  field_attribution_source_placeholder: "VD: appsflyer_skadnetwork",
  field_unit: "Đơn vị",
  field_unit_placeholder: "VD: USD, %, count...",
  field_mcp_binding: "MCP binding",
  field_mcp_binding_placeholder: "VD: fb_metric.spend (tùy chọn)",

  btn_new_metric: "Tạo metric mới",
  btn_submit_create: "Tạo metric",
  btn_submit_edit: "Lưu thay đổi",
  btn_submitting: "Đang lưu...",
  btn_cancel: "Hủy",
  btn_delete: "Xóa metric",

  delete_confirm_title: "Xóa hard metric này?",
  delete_confirm_description:
    "XÓA HARD KHÔNG THỂ KHÔI PHỤC. Tất cả lịch sử thay đổi sẽ bị xóa cascade. Bạn có chắc chắn?",
  delete_confirm_cancel: "Hủy",
  delete_confirm_confirm: "Xóa vĩnh viễn",

  validation_metric_key_required: "Bắt buộc",
  validation_metric_key_format:
    "Chỉ chữ thường + số + underscore, bắt đầu bằng chữ. Tối đa 64 ký tự.",
  validation_definition_required: "Bắt buộc",
  validation_attribution_source_required: "Bắt buộc",
  validation_attribution_source_max: "Tối đa 64 ký tự",
  validation_unit_required: "Bắt buộc",
  validation_unit_max: "Tối đa 32 ký tự",
  validation_mcp_binding_max: "Tối đa 128 ký tự",

  toast_create_success: "Đã tạo metric",
  toast_update_success: "Đã cập nhật metric",
  toast_delete_success: "Đã xóa metric",
  toast_load_error: "Không tải được metric",
  toast_error_generic: "Có lỗi xảy ra. Vui lòng thử lại.",
};
