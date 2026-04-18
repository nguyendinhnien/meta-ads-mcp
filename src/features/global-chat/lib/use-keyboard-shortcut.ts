import { useEffect } from "react";

export function isMacPlatform(userAgent: string = navigator.userAgent): boolean {
  return /Mac|iPod|iPhone|iPad/.test(userAgent);
}

export type ShortcutSpec = {
  key: string;
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
};

export type ShortcutOptions = {
  enabled?: boolean;
  preventDefault?: boolean;
};

export function useKeyboardShortcut(
  spec: ShortcutSpec,
  handler: (e: KeyboardEvent) => void,
  options: ShortcutOptions = {},
) {
  const { enabled = true, preventDefault = true } = options;

  useEffect(() => {
    if (!enabled) return;
    const mac = isMacPlatform();
    const listener = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== spec.key.toLowerCase()) return;
      const modOk = spec.meta ? (mac ? e.metaKey : e.ctrlKey) : true;
      if (!modOk) return;
      if (spec.shift !== undefined && e.shiftKey !== spec.shift) return;
      if (spec.alt !== undefined && e.altKey !== spec.alt) return;
      if (preventDefault) e.preventDefault();
      handler(e);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [spec.key, spec.meta, spec.shift, spec.alt, enabled, preventDefault, handler]);
}
