// Agent V2 reasoning-loop memory citations surfaced in chat UI.
// Mirrors BE shape attached to decision_attempt / decision_event SSE events.
// Excerpts are pre-truncated server-side; FE renders verbatim.

import type { PrincipleDomain } from "./principle";

export type PrincipleCitation = {
  principle_id: string;
  principle_text_excerpt: string;
  domain: PrincipleDomain;
};

export type MemoryCaseCitation = {
  case_id: string;
  case_summary: string;
  score?: number;
};
