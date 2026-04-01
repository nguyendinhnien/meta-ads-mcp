const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---/;

/**
 * Lightweight YAML frontmatter parser for Claude Code config files.
 * Handles simple key: value pairs, comma-separated lists, and
 * multi-line descriptions using YAML block scalars (> or |).
 */
export function parseFrontmatter(
  content: string,
): Record<string, string | string[]> {
  const match = content.match(FRONTMATTER_RE);
  if (!match) return {};

  const result: Record<string, string | string[]> = {};
  const lines = match[1].split(/\r?\n/);

  let currentKey: string | null = null;
  let multiLineValue: string[] = [];
  let isMultiLine = false;

  const flushMultiLine = () => {
    if (currentKey && isMultiLine) {
      result[currentKey] = multiLineValue.join(" ").trim();
    }
    currentKey = null;
    multiLineValue = [];
    isMultiLine = false;
  };

  for (const line of lines) {
    if (isMultiLine && /^\s+\S/.test(line)) {
      multiLineValue.push(line.trim());
      continue;
    }

    if (isMultiLine) flushMultiLine();

    const colonIdx = line.indexOf(":");
    if (colonIdx <= 0) continue;

    const key = line.slice(0, colonIdx).trim();
    const rawValue = line.slice(colonIdx + 1).trim();

    if (rawValue === ">" || rawValue === "|") {
      currentKey = key;
      isMultiLine = true;
      multiLineValue = [];
      continue;
    }

    if (!rawValue) {
      currentKey = key;
      isMultiLine = true;
      multiLineValue = [];
      continue;
    }

    result[key] = rawValue;
  }

  flushMultiLine();
  return result;
}

/** Parse a comma-separated tools field into a string array. */
export function parseToolsList(
  value: string | string[] | undefined,
): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => v.trim()).filter(Boolean);
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}
