// PRD-12 §5.5 Vietnamese labels — Apps catalog (UA Lead/PM target apps).
// Single source of truth; do not edit verbatim text without BA approval.

export const VI_LABELS = {
  page_title_list: "Apps (catalog)",
  page_title_new: "Tạo app mới",
  page_title_edit: "Sửa app",
  sidebar_nav: "Apps",

  search_placeholder: "Tìm theo tên app...",
  filter_active: "Trạng thái",
  filter_active_all: "Tất cả",
  filter_active_true: "Đang dùng",
  filter_active_false: "Đã lưu trữ",
  filter_scope: "Phạm vi",
  filter_scope_all: "Tất cả",
  filter_scope_mine: "Chỉ scope của tôi",
  badge_my_scope: "Bạn quản lý",
  empty_state_no_data: "Chưa có app nào.",
  empty_state_no_match: "Không có app khớp bộ lọc.",

  field_appName: "Tên app",
  field_appName_help_create:
    "Chỉ chữ thường + số + underscore, bắt đầu bằng chữ. Tối đa 64 ký tự.",
  field_appName_help_edit:
    "Tên định danh không thể đổi. Để đổi tên: lưu trữ + tạo mới.",
  field_appName_help_no_scope:
    "Không có game trong scope của bạn — liên hệ admin workspace để được gán quyền.",
  field_appName_placeholder: "Chọn game...",
  field_genre: "Thể loại",
  field_genre_placeholder: "VD: hyper_casual, midcore, puzzle...",
  field_target_markets: "Thị trường mục tiêu",
  field_target_markets_help:
    "Mã ISO 3166 alpha-2 (VD: US, TH, VN) hoặc cluster code (VD: GLCN). 2-5 chữ in hoa. Enter để thêm.",
  field_target_markets_placeholder: "VD: US, TH, VN...",
  field_current_ltv_d30: "LTV D30 hiện tại",
  field_current_ltv_d30_placeholder: "VD: 1.2345",
  field_ltv_currency: "Đơn vị tiền tệ",
  field_active: "Trạng thái",
  status_active: "Đang dùng",
  status_archived: "Đã lưu trữ",

  btn_new_app: "Tạo app mới",
  btn_submit_create: "Tạo app",
  btn_submit_edit: "Lưu thay đổi",
  btn_submitting: "Đang lưu...",
  btn_cancel: "Hủy",
  btn_archive: "Lưu trữ app",

  archive_confirm_title: "Lưu trữ app này?",
  archive_confirm_description:
    "App sẽ ẩn khỏi danh sách hoạt động và KHÔNG thể khôi phục qua giao diện này. Sprint sau có thể bổ sung khôi phục nếu cần.",
  archive_confirm_cancel: "Hủy",
  archive_confirm_confirm: "Xác nhận lưu trữ",

  validation_appName_required: "Bắt buộc",
  validation_appName_format:
    "Chỉ chữ thường + số + underscore, bắt đầu bằng chữ. Tối đa 64 ký tự.",
  validation_genre_max: "Tối đa 64 ký tự",
  validation_target_markets_required: "Cần ít nhất 1 thị trường",
  validation_target_markets_max: "Tối đa 32 thị trường",
  validation_target_markets_format: "Chỉ 2-5 chữ in hoa (VD: US, TH, GLCN)",
  validation_ltv_min: "Không được âm",
  validation_ltv_currency_required: "Bắt buộc",

  toast_create_success: "Đã tạo app",
  toast_update_success: "Đã cập nhật app",
  toast_archive_success: "Đã lưu trữ app",
  toast_load_error: "Không tải được app",
  toast_error_generic: "Có lỗi xảy ra. Vui lòng thử lại.",
};
