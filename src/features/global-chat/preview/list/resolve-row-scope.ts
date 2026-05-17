import type { CampaignListRow } from "../../global-chat-contract";
import type { CampaignListRowScope } from "./campaign-list-actions";

function asNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

type ScopeHint = {
  workspace_code?: string;
  ad_account_id?: string;
};

type ScopeResolver = (hint: ScopeHint) => CampaignListRowScope | null;

type ResolveCampaignListRowScopeOptions = {
  fallbackScope?: ScopeHint;
  resolveScope?: ScopeResolver;
};

export function resolveCampaignListRowScope(
  row: CampaignListRow,
  options: ResolveCampaignListRowScopeOptions = {},
): CampaignListRowScope | undefined {
  const rowScopeHint: ScopeHint = {
    workspace_code: asNonEmptyString(row.scope?.workspace_code),
    ad_account_id: asNonEmptyString(row.scope?.ad_account_id),
  };
  const hasRowScope = Boolean(rowScopeHint.workspace_code || rowScopeHint.ad_account_id);

  const rowObject = row as CampaignListRow & {
    workspace_code?: unknown;
    ad_account_id?: unknown;
    owner_scope?: unknown;
    source_ref?: unknown;
    campaign?: unknown;
  };
  const sourceRef =
    rowObject.source_ref && typeof rowObject.source_ref === "object" && !Array.isArray(rowObject.source_ref)
      ? rowObject.source_ref as Record<string, unknown>
      : undefined;
  const sourceRefScope: ScopeHint = {
    workspace_code: asNonEmptyString(sourceRef?.workspace_code),
    ad_account_id: asNonEmptyString(sourceRef?.ad_account_id),
  };
  const ownerScope =
    rowObject.owner_scope && typeof rowObject.owner_scope === "object" && !Array.isArray(rowObject.owner_scope)
      ? rowObject.owner_scope as Record<string, unknown>
      : undefined;
  const ownerScopeHint: ScopeHint = {
    workspace_code: asNonEmptyString(ownerScope?.workspace_code),
    ad_account_id: asNonEmptyString(ownerScope?.ad_account_id),
  };
  const campaignObject =
    rowObject.campaign && typeof rowObject.campaign === "object" && !Array.isArray(rowObject.campaign)
      ? rowObject.campaign as Record<string, unknown>
      : undefined;
  const campaignOwnerScope =
    campaignObject?.owner_scope && typeof campaignObject.owner_scope === "object" && !Array.isArray(campaignObject.owner_scope)
      ? campaignObject.owner_scope as Record<string, unknown>
      : undefined;
  const campaignOwnerScopeHint: ScopeHint = {
    workspace_code: asNonEmptyString(campaignOwnerScope?.workspace_code),
    ad_account_id: asNonEmptyString(campaignOwnerScope?.ad_account_id),
  };
  const fallbackScopeHint: ScopeHint = {
    workspace_code: asNonEmptyString(options.fallbackScope?.workspace_code),
    ad_account_id: asNonEmptyString(options.fallbackScope?.ad_account_id),
  };

  // Row-level scope is canonical when present. If it only carries ad_account,
  // callers can pass `resolveScope` to complete workspace from /auth/me scope.
  const hint: ScopeHint = hasRowScope
    ? rowScopeHint
    : {
        workspace_code:
          sourceRefScope.workspace_code
          ?? ownerScopeHint.workspace_code
          ?? campaignOwnerScopeHint.workspace_code
          ?? asNonEmptyString(rowObject.workspace_code)
          ?? fallbackScopeHint.workspace_code,
        ad_account_id:
          sourceRefScope.ad_account_id
          ?? ownerScopeHint.ad_account_id
          ?? campaignOwnerScopeHint.ad_account_id
          ?? asNonEmptyString(rowObject.ad_account_id)
          ?? fallbackScopeHint.ad_account_id,
      };

  const debugChain = {
    row_scope: rowScopeHint,
    row_source_ref: sourceRefScope,
    row_owner_scope: ownerScopeHint,
    row_campaign_owner_scope: campaignOwnerScopeHint,
    fallback_scope: fallbackScopeHint,
  };

  if (!hint.workspace_code && !hint.ad_account_id) {
    if (process.env.NODE_ENV !== "production") {
      console.debug("[deeplink] row scope chain unresolved", {
        row_id: row.id,
        chain: debugChain,
        selected_hint: null,
      });
    }
    return undefined;
  }

  if (options.resolveScope) {
    const resolved = options.resolveScope(hint);
    if (resolved?.workspace_code || resolved?.ad_account_id) {
      const finalScope = {
        workspace_code: asNonEmptyString(resolved.workspace_code),
        ad_account_id: asNonEmptyString(resolved.ad_account_id),
      };
      if (process.env.NODE_ENV !== "production") {
        console.debug("[deeplink] row scope chain resolved", {
          row_id: row.id,
          chain: debugChain,
          selected_hint: hint,
          final_scope: finalScope,
          resolved_by: "resolveScope",
        });
      }
      return {
        workspace_code: finalScope.workspace_code,
        ad_account_id: finalScope.ad_account_id,
      };
    }
  }

  if (process.env.NODE_ENV !== "production") {
    console.debug("[deeplink] row scope chain resolved", {
      row_id: row.id,
      chain: debugChain,
      selected_hint: hint,
      final_scope: hint,
      resolved_by: "chain",
    });
  }

  return hint;
}
