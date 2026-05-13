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

function parseBackendDate(value: string): Date {
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  return new Date(hasTimezone ? value : `${value}Z`);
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
    createdAt: parseBackendDate(raw.created_at),
    updatedAt: parseBackendDate(raw.updated_at),
    lastRunAt: raw.last_run_at ? parseBackendDate(raw.last_run_at) : null,
    nextRunAt: parseBackendDate(raw.next_run_at),
    inboxSessionId: raw.inbox_session_id,
  };
}

export function formatScheduleLocal(date: Date | null, timezone: string): string {
  if (!date) return "—";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.day}/${values.month}/${values.year} ${values.hour}:${values.minute} ${timezone}`;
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
