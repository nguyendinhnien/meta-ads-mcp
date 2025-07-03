export const QueueActionConst = [
  { value: "create_campaign", label: "Create Campaign" },
  { value: "create_adset", label: "Create Ad Set" },
  { value: "update_campaign", label: "Update Campaign" },
  { value: "update_adset", label: "Update Ad Set" },
  { value: "delete_adset", label: "Delete Adset" },
  { value: "create_ad", label: "Create Ad" },
  { value: "update_ad", label: "Update Ad" },
  { value: "delete_ad", label: "Delete Ad" },
  { value: "upload_asset", label: "Upload Asset" },
  { value: "get_campaign", label: "Get Campaign" },
  { value: "create_creative", label: "Create Creative" },
  { value: "update_creative", label: "Update Creative" },
  // Optimizer
  { value: "change_status_campaign", label: "Change Status Campaign" },
  { value: "change_budget_adset", label: "Change Budget Ad Set" },
  { value: "change_status_adset", label: "Change Status Ad Set" },
  { value: "change_budget_campaign", label: "Change Budget Campaign" },
  // No change
  { value: "no_change_campaign", label: "No Change Campaign" },
  { value: "no_change_adset", label: "No Change Ad Set" },
  { value: "no_change_ad", label: "No Change Ad" },
];

export const MainQueueActionConst = [
  { value: "create_campaign", label: "Create Campaign" },
  { value: "create_adset", label: "Create Ad Set" },
  { value: "update_campaign", label: "Update Campaign" },
  { value: "update_adset", label: "Update Ad Set" },
  { value: "delete_adset", label: "Delete Adset" },
  { value: "delete_ad", label: "Delete Ad" },
  { value: "turn_on_campaign", label: "Turn On Campaign" },
  { value: "rule_turn_on_campaign", label: "Rule Turn On Campaign" },
  { value: "rule_turn_on_adset", label: "Rule Turn On Ad Set" },
  { value: "rule_increase", label: "Rule Increase" },
  { value: "rule_decrease", label: "Rule Decrease" },
  { value: "rule_turn_off_campaign", label: "Rule Turn Off Campaign" },
  { value: "rule_turn_off_adset", label: "Rule Turn Off Ad Set" },
];
export const GroupQueueStatusConst = [
  { value: "new", label: "New" },
  { value: "approved-l1", label: "Approved L1" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];
