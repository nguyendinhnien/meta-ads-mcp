"use client";

import { ShieldAlertIcon, ClockIcon } from "lucide-react";
import type { EnforcementBadgeSlot } from "../../chat-types";

type Props = {
  badge: EnforcementBadgeSlot;
};

export function EnforcementBadge({ badge }: Props) {
  if (badge.kind === "block") {
    return (
      <div
        role="status"
        aria-label={`Recommendation blocked by ${badge.gateName}`}
        data-testid="enforcement-badge-block"
        data-decision-type={badge.decisionType}
        data-gate-name={badge.gateName}
        className="mt-2 flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive"
      >
        <ShieldAlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="leading-snug">
          Recommendation blocked: <span className="font-medium">{badge.reason}</span>
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label="Pending UA Lead review"
      data-testid="enforcement-badge-escalate"
      data-decision-type={badge.decisionType}
      data-event-id={badge.eventId}
      className="mt-2 flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-700 dark:text-amber-400"
    >
      <ClockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="leading-snug">
        Pending UA Lead review ({badge.slaHours}h SLA)
      </span>
    </div>
  );
}
