import { ObjectiveTypeOption } from "@/lib/types";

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
  { value: "switch_budget_adset", label: "Switch Budget Ad Set" },
  { value: "change_status_adset", label: "Change Status Ad Set" },
  { value: "change_status_ad", label: "Change Status Ad" },
  { value: "change_budget_campaign", label: "Change Budget Campaign" },
  { value: "switch_budget_campaign", label: "Switch Budget Campaign" },
  // No change
  { value: "no_change_campaign", label: "No Change Campaign" },
  { value: "no_change_adset", label: "No Change Ad Set" },
  { value: "no_change_ad", label: "No Change Ad" },
];

export const MainQueueActionConst = [
  { value: "create_campaign", label: "Create Campaign" },
  { value: "update_campaign", label: "Update Campaign" },
  { value: "create_adset", label: "Create Ad Set" },
  { value: "update_adset", label: "Update Ad Set" },
  { value: "delete_adset", label: "Delete Adset" },
  { value: "create_ad", label: "Create Ad" },
  { value: "delete_ad", label: "Delete Ad" },
  { value: "update_ad", label: "Update Ad" },

  { value: "turn_on_campaign", label: "Turn On Campaign" },
  { value: "rule_turn_on_campaign", label: "Rule Turn On Campaign" },
  { value: "rule_turn_on_adset", label: "Rule Turn On Ad Set" },
  { value: "rule_increase", label: "Rule Increase" },
  { value: "rule_decrease", label: "Rule Decrease" },
  { value: "rule_turn_off_campaign", label: "Rule Turn Off Campaign" },
  { value: "rule_turn_off_adset", label: "Rule Turn Off Ad Set" },
  { value: "switch_budget_adset", label: "Switch Budget Ad Set" },
  { value: "switch_budget_campaign", label: "Switch Budget Campaign" },
];
export const GroupQueueStatusConst = [
  { value: "new", label: "New" },
  { value: "approval-l1", label: "Approval L1" },
  { value: "approval-l2", label: "Approval L2" },
  { value: "approved-l1", label: "Approved L1" },
  { value: "approved-l2", label: "Approved L2" },
  { value: "approved", label: "Approved" },
  { value: "auto-approved", label: "Auto Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

export const EnhancesConst = [
  // Image
  {
    code: "image_touchups",
    name: "Visual touch-ups (AI)",
    description:
      "We’ll automatically crop and expand your chosen media to fit more placements. We may also animate the text in your image.",
    type: "image",
  },
  {
    code: "image_templates",
    name: "Add overlays (AI)",
    description:
      "We will add overlays that show text you have provided along with your selected ad creative when it is likely to improve performance.",
    type: "image",
  },
  {
    code: "image_brightness_and_contrast",
    name: "Adjust brightness and contrast",
    description: "Adjust the brightness and contrast of your images for better visibility.",
    type: "image",
  },
  // Video
  {
    code: "video_auto_crop",
    name: "Visual touch-ups",
    description:
      "We will automatically adjust the aspect ratio of your ad's creative. This can help improve the visual quality of your ad and improve performance.",
    type: "video",
  },
  // All
  {
    code: "text_optimizations",
    name: "Text improvements (AI)",
    description:
      "We may add a caption introduction from your headline options and highlight key sentences when it’s likely to improve performance.",
    type: "all",
  },
  {
    code: "enhance_cta",
    name: "Enhance CTA (AI)",
    description:
      "We’ll pair key phrases from your ad sources with your CTA. You can view all the phrases we’ve collected before running your ad.",
    type: "all",
  },
  {
    code: "inline_comment",
    name: "Inline Comment",
    description: "Add comments to your ad to provide more context or information.",
    type: "all",
  },
];

export const ObjectiveTypeOptions: ObjectiveTypeOption[] = [
  {
    code: 'MAI',
    value: 'APP_INSTALLS',
    label: 'Optimize for app install',
    color: 'blue',
  },
  {
    code: 'AEO',
    value: 'OFFSITE_CONVERSIONS',
    label: 'Optimize for in-app events',
    color: 'green',
  },
  {
    code: 'VO',
    value: 'VALUE',
    label: 'Optimize for purchase value',
    color: 'purple',
  },
]