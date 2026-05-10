import type {
  ScheduleCreate,
  ScheduleDescriptor,
  ScheduleOut,
  SchedulePatch,
} from "@/lib/types/schedule";

const RUN_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidIanaTimezone(tz: string): boolean {
  if (!tz) return false;
  if (tz === "UTC") return true;
  return tz.includes("/") && !/^[+-]\d/.test(tz);
}

function assertValid(input: ScheduleCreate | SchedulePatch): void {
  if ("run_time" in input && input.run_time !== undefined) {
    if (!RUN_TIME_RE.test(input.run_time)) {
      throw new Error(`run_time must be HH:mm (got "${input.run_time}")`);
    }
  }
  if ("timezone" in input && input.timezone !== undefined) {
    if (!isValidIanaTimezone(input.timezone)) {
      throw new Error(
        `timezone must be IANA name (e.g. Asia/Ho_Chi_Minh, UTC) — got "${input.timezone}"`,
      );
    }
  }
}

export function toBackendCreate(input: ScheduleCreate): ScheduleCreate {
  assertValid(input);
  return input;
}

export function toBackendPatch(input: SchedulePatch): SchedulePatch {
  assertValid(input);
  return input;
}

export function fromBackendOut(raw: ScheduleOut): ScheduleDescriptor {
  return {
    id: raw.id,
    agentId: raw.agent_id,
    name: raw.name,
    description: raw.description,
    active: raw.active,
    prompt: raw.prompt ?? "",
    scope: {
      workspaceCode: raw.scope.workspace_code,
      adAccountId: raw.scope.ad_account_id,
      gameName: raw.scope.game_name,
      campaignIds: raw.scope.campaign_ids,
      metricWindow: raw.scope.metric_window,
    },
    frequency: raw.frequency,
    runTime: raw.run_time,
    timezone: raw.timezone,
    createdAt: new Date(raw.created_at),
    updatedAt: new Date(raw.updated_at),
    lastRunAt: raw.last_run_at ? new Date(raw.last_run_at) : null,
    nextRunAt: new Date(raw.next_run_at),
    inboxSessionId: raw.inbox_session_id,
  };
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatRelative(date: Date | null): string {
  if (!date) return "—";
  const diff = date.getTime() - Date.now();
  const abs = Math.abs(diff);
  let rough: string;
  if (abs < MINUTE) rough = `${Math.round(abs / SECOND)}s`;
  else if (abs < HOUR) rough = `${Math.round(abs / MINUTE)}m`;
  else if (abs < DAY) rough = `${Math.round(abs / HOUR)}h`;
  else rough = `${Math.round(abs / DAY)}d`;
  return diff < 0 ? `${rough} ago` : `in ${rough}`;
}
