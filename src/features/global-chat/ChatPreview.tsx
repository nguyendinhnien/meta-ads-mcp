"use client";

import type { ReactNode } from "react";
import { XIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type {
  CampaignManageAudit,
  CampaignManageDiffData,
  CampaignManageExecutionPlanData,
  PreviewPayload,
} from "./global-chat-contract";

interface ChatPreviewProps {
  content: PreviewPayload | null;
  onClose: () => void;
}

function formatLabel(value: string) {
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatPrimitive(value: unknown) {
  if (value === null || value === undefined || value === "") return "N/A";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function renderPillList(values: string[], emptyLabel = "None") {
  if (values.length === 0) {
    return <span className="text-sm text-muted-foreground">{emptyLabel}</span>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {values.map((value) => (
        <Badge key={value} variant="outline" className="font-medium">
          {formatLabel(value)}
        </Badge>
      ))}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium break-all">{formatPrimitive(value)}</span>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border bg-background/70 p-4 space-y-3">
      <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">{title}</div>
      {children}
    </section>
  );
}

function PatchCard({
  title,
  patch,
}: {
  title: string;
  patch: Record<string, unknown> | undefined;
}) {
  const entries = Object.entries(patch ?? {});
  if (entries.length === 0) return null;

  return (
    <div className="rounded-md border border-dashed p-3 space-y-2">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</div>
      <div className="space-y-2">
        {entries.map(([key, value]) => (
          <SummaryRow key={key} label={formatLabel(key)} value={typeof value === "object" ? JSON.stringify(value) : value} />
        ))}
      </div>
    </div>
  );
}

function DiffSection({ diff }: { diff: CampaignManageDiffData }) {
  const adsetChanges = diff.op === "campaign_bundle.edit" ? (diff.adset_patches ?? []) : (diff.adset_blueprints ?? []);
  const adChanges = diff.op === "campaign_bundle.edit" ? (diff.ad_patches ?? []) : (diff.ad_blueprints ?? []);

  return (
    <Section title="Campaign Diff">
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{diff.op === "campaign_bundle.copy" ? "Copy" : "Edit"}</Badge>
        <Badge variant="outline">Source {diff.source_campaign_id}</Badge>
        {diff.target_ad_account_id ? (
          <Badge variant="outline">Target {diff.target_ad_account_id}</Badge>
        ) : null}
      </div>

      <div className="space-y-3">
        <div>
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Changed Fields
          </div>
          {renderPillList(diff.changed_fields, "No field-level changes")}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-md border p-3">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Campaign</div>
            <div className="mt-1 text-2xl font-semibold">
              {Object.keys(diff.campaign_patch ?? {}).length}
            </div>
            <div className="text-xs text-muted-foreground">field changes</div>
          </div>
          <div className="rounded-md border p-3">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Adsets</div>
            <div className="mt-1 text-2xl font-semibold">{adsetChanges.length}</div>
            <div className="text-xs text-muted-foreground">
              {diff.op === "campaign_bundle.copy" ? "blueprints" : "patches"}
            </div>
          </div>
          <div className="rounded-md border p-3">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Ads</div>
            <div className="mt-1 text-2xl font-semibold">{adChanges.length}</div>
            <div className="text-xs text-muted-foreground">
              {diff.op === "campaign_bundle.copy" ? "blueprints" : "patches"}
            </div>
          </div>
        </div>

        <PatchCard title="Campaign Patch" patch={diff.campaign_patch} />

        {adsetChanges.length > 0 ? (
          <div className="rounded-md border border-dashed p-3 space-y-3">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {diff.op === "campaign_bundle.copy" ? "Adset Blueprints" : "Adset Patches"}
            </div>
            <div className="space-y-3">
              {adsetChanges.map((adset) => (
                <div key={adset.source_adset_id} className="rounded-md border bg-muted/30 p-3 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{adset.source_adset_id}</Badge>
                    <Badge variant="secondary">{formatLabel(adset.action)}</Badge>
                  </div>
                  <PatchCard title="Fields" patch={adset.fields} />
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {adChanges.length > 0 ? (
          <div className="rounded-md border border-dashed p-3 space-y-3">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {diff.op === "campaign_bundle.copy" ? "Ad Blueprints" : "Ad Patches"}
            </div>
            <div className="space-y-3">
              {adChanges.map((ad) => (
                <div key={ad.source_ad_id} className="rounded-md border bg-muted/30 p-3 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{ad.source_ad_id}</Badge>
                    <Badge variant="secondary">{formatLabel(ad.action)}</Badge>
                  </div>
                  {"parent_source_adset_id" in ad ? (
                    <SummaryRow
                      label="Parent Adset"
                      value={ad.parent_source_adset_id}
                    />
                  ) : null}
                  <PatchCard title="Fields" patch={ad.fields} />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Section>
  );
}

function ExecutionSection({ execution }: { execution: CampaignManageExecutionPlanData }) {
  return (
    <Section title="Execution Plan">
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">{formatLabel(execution.action)}</Badge>
        <Badge variant="outline">
          Creation Type {execution.queue_contract.creation_type || "empty"}
        </Badge>
        <Badge variant="outline">{execution.audit.threshold_profile}</Badge>
      </div>

      <div className="space-y-2">
        {execution.steps.map((step, index) => (
          <div
            key={step}
            className="flex items-center gap-3 rounded-md border bg-muted/30 px-3 py-2 text-sm"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full border text-xs font-semibold">
              {index + 1}
            </span>
            <span>{formatLabel(step)}</span>
          </div>
        ))}
      </div>

      <Separator />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SummaryRow label="Log Endpoint" value={execution.queue_contract.log_endpoint} />
        <SummaryRow label="Queue Endpoint" value={execution.queue_contract.queue_endpoint} />
      </div>
    </Section>
  );
}

function AuditSection({ audit }: { audit: CampaignManageAudit }) {
  return (
    <Section title="Audit Provenance">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SummaryRow label="Contract" value={audit.contract_version} />
        <SummaryRow label="Revision" value={audit.revision} />
        <SummaryRow label="Dirty Draft" value={audit.dirty} />
        <SummaryRow label="Fingerprint" value={audit.payload_fingerprint} />
        <SummaryRow label="Source Account" value={audit.source_ad_account_id} />
        <SummaryRow label="Target Account" value={audit.target_ad_account_id} />
        <SummaryRow label="Campaign Code" value={audit.source_ref.campaign_code} />
        <SummaryRow label="Platform Campaign" value={audit.source_ref.campaign_platform_id} />
      </div>

      <div>
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Changed Entities
        </div>
        {renderPillList(audit.changed_entity_ids, "No changed entities")}
      </div>
    </Section>
  );
}

function QueueResultSection({
  queueGroupId,
  approvalState,
  stats,
}: {
  queueGroupId: number;
  approvalState: string;
  stats: Record<string, unknown>;
}) {
  const statEntries = Object.entries(stats ?? {});

  return (
    <Section title="Queue Result">
      <div className="flex flex-wrap gap-2">
        <Badge>Queue Group {queueGroupId}</Badge>
        <Badge variant="outline">Approval {approvalState}</Badge>
      </div>
      {statEntries.length > 0 ? (
        <div className="space-y-2">
          {statEntries.map(([key, value]) => (
            <SummaryRow key={key} label={formatLabel(key)} value={value} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No queue stats returned.</p>
      )}
    </Section>
  );
}

export function ChatPreview({ content, onClose }: ChatPreviewProps) {
  const isHtml = content?.type === "html" && typeof content?.data === "string";
  const manageContent = content?.type === "campaign_manage" ? content : null;
  const legacyContent =
    content && content.type !== "campaign_manage" ? content : null;
  const execution = manageContent?.executionPlan?.data;
  const audit = execution?.audit ?? manageContent?.queueResult?.data?.audit;

  return (
    <div className="flex flex-col h-full border-l border-primary/30 bg-background/95">
      <div className="flex items-center justify-between px-4 py-2.5 border-b shrink-0">
        <span className="text-xs font-semibold text-primary uppercase tracking-wide">Preview</span>
        <div className="flex items-center gap-2">
          {isHtml && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                try {
                  const html = content?.data as string;
                  const blob = new Blob([html], { type: "text/html" });
                  const url = URL.createObjectURL(blob);
                  window.open(url, "_blank", "noopener");
                  setTimeout(() => URL.revokeObjectURL(url), 10000);
                } catch {
                  // ignore
                }
              }}
            >
              Open
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
            <XIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-4">
        {!content ? (
          <div className="flex h-full items-center justify-center">
            <div className="max-w-sm space-y-3 text-center">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Preview Workspace
              </div>
              <div className="text-lg font-semibold text-foreground">
                Agent sẽ hiển thị preview tại đây
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                Diff, risk summary, execution plan và queue result sẽ xuất hiện trong khung này khi agent có artifact để review.
              </p>
            </div>
          </div>
        ) : manageContent ? (
          <div className="space-y-4 overflow-auto h-full hide-scrollbar">
            <Section title="Overview">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{formatLabel(execution?.action ?? audit?.action ?? "preview")}</Badge>
                <Badge variant="outline">Preview {manageContent.previewId}</Badge>
                {manageContent.riskSummary ? (
                  <Badge variant={manageContent.riskSummary.auto_run_eligible ? "default" : "destructive"}>
                    {manageContent.riskSummary.auto_run_eligible ? "Auto Run Eligible" : "Auto Run Blocked"}
                  </Badge>
                ) : null}
                {manageContent.queueResult ? (
                  <Badge variant="secondary">Executed</Badge>
                ) : null}
              </div>

              {manageContent.riskSummary ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-md border p-3">
                      <div className="text-xs text-muted-foreground uppercase tracking-wide">Campaigns</div>
                      <div className="mt-1 text-2xl font-semibold">{manageContent.riskSummary.totals.campaigns}</div>
                    </div>
                    <div className="rounded-md border p-3">
                      <div className="text-xs text-muted-foreground uppercase tracking-wide">Adsets</div>
                      <div className="mt-1 text-2xl font-semibold">{manageContent.riskSummary.totals.adsets}</div>
                    </div>
                    <div className="rounded-md border p-3">
                      <div className="text-xs text-muted-foreground uppercase tracking-wide">Ads</div>
                      <div className="mt-1 text-2xl font-semibold">{manageContent.riskSummary.totals.ads}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">Drift {formatLabel(manageContent.riskSummary.drift_status)}</Badge>
                    <Badge variant="outline">
                      Threshold {formatLabel(manageContent.riskSummary.threshold_profile)}
                    </Badge>
                  </div>

                  <div>
                    <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Blocked Reasons
                    </div>
                    {renderPillList(manageContent.riskSummary.blocked_reasons, "No blocking reasons")}
                  </div>
                </div>
              ) : null}
            </Section>

            {manageContent.campaignDiff ? (
              <DiffSection diff={manageContent.campaignDiff.data} />
            ) : null}

            {execution ? <ExecutionSection execution={execution} /> : null}

            {audit ? <AuditSection audit={audit} /> : null}

            {manageContent.queueResult ? (
              <QueueResultSection
                queueGroupId={manageContent.queueResult.queue_group_id}
                approvalState={manageContent.queueResult.approval_state}
                stats={manageContent.queueResult.stats}
              />
            ) : null}
          </div>
        ) : isHtml ? (
          <div className="flex flex-col h-full">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Type: html</div>
            <div className="mt-3 flex-1 overflow-hidden border rounded">
              <iframe
                title="chat-html-preview"
                srcDoc={content.data as string}
                sandbox=""
                className="w-full h-full hide-scrollbar"
                style={{ border: "none", overflow: "hidden" }}
              />
            </div>
          </div>
        ) : legacyContent ? (
          <div className="space-y-3 overflow-auto h-full hide-scrollbar">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">
              Type: {legacyContent.type}
            </div>
            <pre className="bg-muted rounded-md p-3 text-xs overflow-auto whitespace-pre-wrap break-all hide-scrollbar">
              {JSON.stringify(legacyContent.data, null, 2)}
            </pre>
          </div>
        ) : null
        }
      </div>
    </div>
  );
}
