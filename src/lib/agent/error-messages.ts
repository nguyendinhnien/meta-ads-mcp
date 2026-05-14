export type ErrorMessageEntry = {
  message: string;
  hint?: string;
  retryable: boolean;
};

export const V2_ERROR_MESSAGES: Record<string, ErrorMessageEntry> = {
  // PRD-04 §5 Decision A1 — V2 queue boundary codes
  INVALID_CAMPAIGN_NAME_FORMAT: {
    message: "Campaign name phải đủ 11 thành phần ngăn cách bằng '|'.",
    hint: "Gửi lại yêu cầu để agent rebuild preview với name đúng format.",
    retryable: true,
  },
  CAMPAIGN_ACTION_INVALID: {
    message: "Campaign action không hợp lệ.",
    hint: "Preview có zps_action sai — rebuild preview.",
    retryable: true,
  },
  ADSET_ACTION_INVALID: {
    message: "Adset action không hợp lệ.",
    hint: "Preview có zps_action sai ở adset level — rebuild preview.",
    retryable: true,
  },
  AD_ACTION_INVALID: {
    message: "Ad action không hợp lệ.",
    hint: "Preview có zps_action sai ở ad level — rebuild preview.",
    retryable: true,
  },
  ASSET_NOT_READY: {
    message: "Creative asset chưa sẵn sàng (đang encode hoặc lỗi).",
    hint: "Chờ asset status=done rồi rebuild preview.",
    retryable: true,
  },

  // PRD-01 §11 — agent runtime taxonomy
  single_operation_required: {
    message: "V1 chỉ hỗ trợ 1 operation/lượt.",
    hint: "Chỉnh draft để chỉ có 1 thay đổi rồi thử lại.",
    retryable: false,
  },
  tenant_mismatch: {
    message: "Workspace hoặc ad account không khớp với quyền của anh.",
    retryable: false,
  },
  contract_version_mismatch: {
    message: "Contract version không khớp — vui lòng reload trang.",
    retryable: false,
  },
  invalid_page_context: {
    message: "Page context không hợp lệ — vui lòng reload campaign-manage.",
    retryable: false,
  },
  invalid_draft_context: {
    message: "Draft context không hợp lệ — thử reset draft rồi chỉnh lại.",
    retryable: false,
  },
  source_refetch_failed: {
    message: "Không lấy được dữ liệu campaign gốc.",
    hint: "PHP API có thể đang lỗi — thử lại sau ít phút.",
    retryable: true,
  },
  unsafe_drift: {
    message: "Campaign đã thay đổi từ khi anh mở trang.",
    hint: "Reload trang để lấy state mới rồi thử lại.",
    retryable: true,
  },
  objective_change: {
    message: "Không được đổi campaign objective — phải tạo campaign mới.",
    retryable: false,
  },
  validation_failed: {
    message: "Patch không qua validation.",
    hint: "Kiểm tra lại field value (budget, status, ...).",
    retryable: false,
  },
  structural_change: {
    message: "Edit op không được thêm/bớt adset hoặc ad.",
    hint: "Dùng Copy thay vì Edit nếu cần tạo entity mới.",
    retryable: false,
  },
  audience_change: {
    message: "Đổi saved_audience cần targeting flow riêng.",
    retryable: false,
  },
  creative_change: {
    message: "Thay creative cần creative flow riêng.",
    retryable: false,
  },
  manual_confirm_required: {
    message: "CREATE cần anh xác nhận thủ công — không auto-run.",
    retryable: false,
  },
  cross_account_copy: {
    message: "Target ad account khác source — cần permission cross-account.",
    retryable: false,
  },
  threshold_exceeded: {
    message: "Thay đổi vượt ngưỡng auto-run threshold.",
    hint: "V1 không gate theo threshold — chỉ cảnh báo. Xác nhận để publish nếu OK.",
    retryable: false,
  },
  preview_cache_unavailable: {
    message: "Preview cache (Redis) tạm không khả dụng.",
    hint: "Thử lại sau ít phút.",
    retryable: true,
  },
  preview_already_publishing: {
    message: "Preview đang được publish — vui lòng chờ.",
    retryable: true,
  },
  preview_expired: {
    message: "Preview đã hết hạn (>30 phút).",
    hint: "Rebuild preview rồi thử lại.",
    retryable: true,
  },
  log_failed: {
    message: "Ghi log queue thất bại.",
    hint: "Queue có thể chưa được tạo — kiểm tra dashboard.",
    retryable: true,
  },
  queue_failed: {
    message: "Tạo queue thất bại.",
    hint: "PHP queue endpoint có thể đang lỗi.",
    retryable: true,
  },
  zps_action_invalid: {
    message: "zps_action trong payload không hợp lệ (bug agent).",
    hint: "Rebuild preview; nếu lặp lại, báo team agent.",
    retryable: true,
  },
  campaign_name_format_invalid: {
    message: "Campaign name sai format 11-token.",
    hint: "Rebuild preview với name đúng format.",
    retryable: true,
  },
  asset_not_ready: {
    message: "Creative asset chưa sẵn sàng.",
    hint: "Chờ asset status=done rồi rebuild preview.",
    retryable: true,
  },
  workspace_permission_denied: {
    message: "Workspace không có quyền cho game/app/page này.",
    retryable: false,
  },

  // Sprint 7 — agent object routing. BE returns this code when the
  // `?agent=<id>` query param doesn't match a registered specialist.
  UNKNOWN_AGENT: {
    message: "Agent này không khả dụng. Anh có thể chuyển sang Generalist hoặc chọn agent khác.",
    hint: "Specialist agent BE chưa nhận diện — fallback Generalist là an toàn.",
    retryable: false,
  },

  // Network-class codes used by the chat hook's outer catch to map raw
  // browser fetch failures into Vietnamese, actionable messages with a
  // retry hint. See features/global-chat/lib/network-errors.ts.
  network_error: {
    message: "Mất kết nối mạng — anh thử lại sau ít giây nhé.",
    retryable: true,
  },
  server_error: {
    message: "Máy chủ tạm thời lỗi — anh thử lại sau ít phút.",
    retryable: true,
  },
  auth_error: {
    message: "Phiên đăng nhập hết hạn — reload trang để tiếp tục.",
    retryable: false,
  },
  rate_limited: {
    message: "Quá nhiều yêu cầu — anh chờ vài giây rồi thử lại.",
    retryable: true,
  },
  session_register_failed: {
    message: "Không khởi tạo được phiên chat — anh thử lại nhé.",
    hint: "Endpoint /sessions phản hồi lỗi sau 3 lần retry.",
    retryable: true,
  },
  post_messages_failed: {
    message: "Gửi tin nhắn thất bại — anh thử lại nhé.",
    retryable: true,
  },
  sse_retry_exhausted: {
    message: "Kết nối stream bị gián đoạn nhiều lần — anh thử lại.",
    hint: "Stream tự retry 5 lần đều thất bại.",
    retryable: true,
  },
  user_abort: {
    message: "Anh đã dừng lượt này.",
    retryable: true,
  },

  // BE Native SDK path (2026-05) — emits these when the agent runtime
  // hits an internal limit or is rolled back via ops kill-switch.
  native_sdk_disabled: {
    message: "Chat agent đang offline cho bảo trì. Vui lòng thử lại sau.",
    hint: "Ops kill-switch đang bật — chỉ kích hoạt trong rollback khẩn cấp.",
    retryable: false,
  },
  unknown_tool_loop: {
    message: "Agent gặp lỗi nội bộ. Em thử lại nhé?",
    hint: "Model gọi tool name không tồn tại 2 turn liên tiếp — runtime bail.",
    retryable: true,
  },
  max_rounds_reached: {
    message: "Câu hỏi quá phức tạp, agent cần thêm thông tin từ anh.",
    hint: "Tool-use loop vượt 8 round — chia nhỏ yêu cầu hoặc bổ sung context.",
    retryable: true,
  },
  stream_failed: {
    message: "Mất kết nối với agent. Vui lòng thử lại.",
    hint: "Anthropic API hoặc network lỗi giữa stream.",
    retryable: true,
  },
  stream_init_failed: {
    message: "Mất kết nối với agent. Vui lòng thử lại.",
    hint: "Anthropic API không khởi tạo được stream cho lượt này.",
    retryable: true,
  },
};

export function resolveErrorMessage(
  code: string,
  fallback?: string,
): ErrorMessageEntry {
  return V2_ERROR_MESSAGES[code] ?? {
    message: fallback ?? code,
    retryable: false,
  };
}
