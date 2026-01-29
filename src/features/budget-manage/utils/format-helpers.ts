/**
 * Budget-specific formatting helper functions
 * These utilities provide human-friendly formatting for budget management displays
 */

/**
 * Converts approval status codes to human-readable labels
 * @param status - The approval status code
 * @returns Human-readable status label
 */
export const getApprovalStatusLabel = (
  status: "pending_finance" | "pending_ceo"
): string => {
  const statusLabels: Record<"pending_finance" | "pending_ceo", string> = {
    pending_finance: "Pending Finance Review",
    pending_ceo: "Pending CEO Approval",
  };

  return statusLabels[status];
};

/**
 * Returns appropriate badge variant for approval status
 * @param status - The approval status code
 * @returns Badge variant for styling
 */
export const getApprovalStatusVariant = (
  status: "pending_finance" | "pending_ceo"
): "secondary" | "outline" => {
  return status === "pending_finance" ? "secondary" : "outline";
};

/**
 * Formats version number with contextual label
 * @param version - The version number
 * @param is_init - Whether this is the initial budget submission
 * @returns Formatted version label
 */
export const formatVersionLabel = (version: number, is_init: boolean): string => {
  if (is_init) {
    return "Initial Budget";
  }
  return `Revision v${version}`;
};
