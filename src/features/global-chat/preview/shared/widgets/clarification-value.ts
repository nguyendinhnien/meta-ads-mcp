import type { ClarificationResponseValue } from "../../../global-chat-contract";

export type ChoiceOption = {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;        // true → non-clickable, rendered greyed out
  disabled_reason?: string;  // short red text shown after label when disabled
};

// Summary string shown as the user's reply message in chat. Keep it short —
// BE uses `value` as the source of truth; this is a human-facing recap.
// `options` default is [] — asset_picker and number_suggest kinds don't use it.
export function summaryLabel(
  value: ClarificationResponseValue,
  options: ChoiceOption[] = [],
): string {
  switch (value.kind) {
    case "choice": {
      const labels = value.choice_ids.map((id) => {
        const hit = options.find((o) => o.id === id);
        return hit ? hit.label : id;
      });
      const parts: string[] = [];
      if (labels.length > 0 && labels.length <= 3) {
        parts.push(labels.join(" · "));
      } else if (labels.length > 3) {
        parts.push(`${labels.slice(0, 2).join(" · ")} · +${labels.length - 2} more`);
      }
      if (value.custom) parts.push(value.custom);
      return parts.join(" · ") || "(empty)";
    }
    case "asset_picker": {
      const n = value.asset_codes.length;
      return n === 1 ? "Chọn 1 creative" : `Chọn ${n} creatives`;
    }
    case "number_suggest":
      return `$${value.amount}/day`;
    case "memory":
      if (value.action === "skip") return "Bỏ qua";
      return value.final_value ?? "(empty)";
    case "batch":
      return value.answers.map((a) => summaryLabel(a.value, options)).join(" · ");
  }
}
