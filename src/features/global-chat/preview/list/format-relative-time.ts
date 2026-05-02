// "3 ngày trước" / "2 giờ trước" — dùng cho chip updated_at trên list rows
// để user triage "camp đụng tay gần đây" vs "camp ngủ đông". `Intl.RelativeTimeFormat`
// xử lý tense + locale; FE chỉ chọn unit phù hợp dựa trên độ chênh thời gian.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

const rtf = new Intl.RelativeTimeFormat("vi", { numeric: "auto" });

export function formatRelativeTime(iso: string | undefined | null): string | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  const diff = date.getTime() - Date.now();
  const abs = Math.abs(diff);

  if (abs < MINUTE) return rtf.format(Math.round(diff / 1000), "second");
  if (abs < HOUR) return rtf.format(Math.round(diff / MINUTE), "minute");
  if (abs < DAY) return rtf.format(Math.round(diff / HOUR), "hour");
  if (abs < WEEK) return rtf.format(Math.round(diff / DAY), "day");
  if (abs < MONTH) return rtf.format(Math.round(diff / WEEK), "week");
  if (abs < YEAR) return rtf.format(Math.round(diff / MONTH), "month");
  return rtf.format(Math.round(diff / YEAR), "year");
}
