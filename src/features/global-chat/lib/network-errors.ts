/**
 * Detect and map browser-native network errors to user-friendly Vietnamese
 * messages. Centralizes the string patterns scattered across the SSE retry
 * logic so /sessions, /messages, and SSE subscribe all surface consistent UX
 * instead of raw "Failed to fetch" / "Load failed" / "NetworkError".
 */

const NETWORK_ERROR_PATTERNS = [
  "load failed",
  "failed to fetch",
  "network connection was lost",
  "networkerror",
  "terminated",
  "the operation was aborted",
];

export function isNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.name === "AbortError") return false;
  const msg = err.message.toLowerCase();
  return NETWORK_ERROR_PATTERNS.some((p) => msg.includes(p));
}

export type MappedError = {
  code: string;
  message: string;
  hint?: string;
  retryable: boolean;
  rawMessage?: string;
};

export function mapNetworkError(err: unknown): MappedError {
  if (isNetworkError(err)) {
    return {
      code: "network_error",
      message: "Mất kết nối mạng — anh thử lại sau ít giây nhé.",
      retryable: true,
      rawMessage: err instanceof Error ? err.message : undefined,
    };
  }
  if (err instanceof Error) {
    const httpMatch = err.message.match(/\((\d{3})\)/);
    if (httpMatch) {
      const status = Number(httpMatch[1]);
      if (status >= 500) {
        return {
          code: "server_error",
          message: "Máy chủ tạm thời lỗi — anh thử lại sau ít phút.",
          retryable: true,
          rawMessage: err.message,
        };
      }
      if (status === 401 || status === 403) {
        return {
          code: "auth_error",
          message: "Phiên đăng nhập hết hạn — reload trang để tiếp tục.",
          retryable: false,
          rawMessage: err.message,
        };
      }
      if (status === 429) {
        return {
          code: "rate_limited",
          message: "Quá nhiều yêu cầu — anh chờ vài giây rồi thử lại.",
          retryable: true,
          rawMessage: err.message,
        };
      }
    }
    return {
      code: "unknown_error",
      message: err.message,
      retryable: false,
      rawMessage: err.message,
    };
  }
  return {
    code: "unknown_error",
    message: "Có lỗi xảy ra. Vui lòng thử lại.",
    retryable: false,
  };
}

/**
 * fetch with exponential backoff for transient failures (network drops, 5xx,
 * 429). Returns the Response for 2xx and non-retryable 4xx so callers can
 * inspect the body. Re-throws AbortError immediately. Throws the last error
 * if every attempt fails.
 */
export async function fetchWithRetry(
  url: string,
  options: RequestInit,
  attempts = 3,
  delaysMs: number[] = [200, 600, 1400],
): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, options);
      if (res.ok) return res;
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        return res;
      }
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") throw err;
      lastErr = err;
    }
    if (i < attempts - 1) {
      await new Promise((r) => setTimeout(r, delaysMs[Math.min(i, delaysMs.length - 1)]));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Network request failed.");
}
