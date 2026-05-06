import { useState } from "react";
import {
  listPrinciplesApi,
  getPrincipleApi,
  createPrincipleApi,
  updatePrincipleApi,
  approvePrincipleApi,
  rejectPrincipleApi,
  requestChangesPrincipleApi,
  archivePrincipleApi,
  restorePrincipleApi,
  getPrincipleHistoryApi,
} from "@/lib/api";
import type {
  Principle,
  PrincipleEditPayload,
  PrincipleHistory,
  PrincipleListFilters,
} from "@/lib/types/principle";

type Envelope<T> = {
  // Legacy PHP shape: {result, data, error:{description}, errorMessage}
  result?: "success" | "error" | "fail";
  data?: T;
  error?: { code?: string; description?: string } | string;
  errorMessage?: string;
  // BE v2 PHP shape: {success:bool, error:string, message:string}
  success?: boolean;
  message?: string;
};

// Python BE returns bare data (array/object); errors come as HTTP 4xx/5xx with
// `{detail: ...}` body — those throw via axios and are caught by the catch block.
// PHP gateways may still wrap responses with the shapes above on success/error.
function envelopeError<T>(resp: Envelope<T> | unknown): string | null {
  if (resp == null || Array.isArray(resp) || typeof resp !== "object") return null;
  const r = resp as Envelope<T>;
  // PHP v2 shape — `success` boolean is authoritative when present.
  if (typeof r.success === "boolean") {
    if (r.success) return null;
    if (typeof r.error === "string" && r.error) return r.error;
    if (r.message) return r.message;
    return "Request failed";
  }
  // Legacy PHP shape — `result` field is the marker.
  if (typeof r.result === "string") {
    if (r.result === "success") return null;
    if (r.error && typeof r.error === "object" && r.error.description) {
      return r.error.description;
    }
    return r.errorMessage ?? "Request failed";
  }
  // No recognizable envelope marker → bare Python response, treat as success.
  return null;
}

function unwrap<T>(resp: unknown): T | undefined {
  if (resp && typeof resp === "object" && "data" in resp) {
    return (resp as { data?: T }).data;
  }
  return resp as T | undefined;
}

function normalizeList(payload: unknown): Principle[] {
  if (Array.isArray(payload)) return payload as Principle[];
  if (payload && typeof payload === "object" && "records" in (payload as object)) {
    const arr = (payload as { records?: unknown }).records;
    return Array.isArray(arr) ? (arr as Principle[]) : [];
  }
  return [];
}

function extractErrorMessage(e: unknown): string {
  // FastAPI/Python BE error: `{detail: string | {type, message, ...}}`
  if (e && typeof e === "object" && "response" in e) {
    const data = (e as { response?: { data?: unknown } }).response?.data;
    if (data && typeof data === "object" && "detail" in data) {
      const detail = (data as { detail?: unknown }).detail;
      if (typeof detail === "string") return detail;
      if (detail && typeof detail === "object") {
        const d = detail as Record<string, unknown>;
        if (typeof d.message === "string") return d.message;
        if (typeof d.type === "string") return d.type;
      }
    }
  }
  return e instanceof Error ? e.message : "Network error";
}

export const useApiPrinciple = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getPrinciples = async (filters: PrincipleListFilters) => {
    setIsLoading(true);
    setIsError(false);
    try {
      const response = await listPrinciplesApi(filters);
      const err = envelopeError(response);
      if (err) {
        setIsError(true);
        return { error: err };
      }
      return { principles: normalizeList(unwrap<unknown>(response) ?? response) };
    } catch (e) {
      setIsError(true);
      return { error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const getPrinciple = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await getPrincipleApi(id);
      const err = envelopeError(response);
      if (err) return { error: err };
      return { principle: (unwrap<Principle>(response) ?? response) as Principle };
    } catch (e) {
      return { error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const createPrinciple = async (payload: PrincipleEditPayload) => {
    setIsLoading(true);
    try {
      const response = await createPrincipleApi(payload);
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: (unwrap<Principle>(response) ?? response) as Principle };
    } catch (e) {
      return { result: "error", error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const submitPrinciple = async (id: string, payload: PrincipleEditPayload) => {
    setIsLoading(true);
    try {
      const response = await updatePrincipleApi(id, payload);
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: (unwrap<Principle>(response) ?? response) as Principle };
    } catch (e) {
      return { result: "error", error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const approvePrinciple = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await approvePrincipleApi(id);
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: (unwrap<Principle>(response) ?? response) as Principle };
    } catch (e) {
      return { result: "error", error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const rejectPrinciple = async (id: string, reason: string) => {
    setIsLoading(true);
    try {
      const response = await rejectPrincipleApi(id, reason);
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: (unwrap<Principle>(response) ?? response) as Principle };
    } catch (e) {
      return { result: "error", error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const requestChangesPrinciple = async (id: string, comment: string) => {
    setIsLoading(true);
    try {
      const response = await requestChangesPrincipleApi(id, comment);
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: (unwrap<Principle>(response) ?? response) as Principle };
    } catch (e) {
      return { result: "error", error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const archivePrinciple = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await archivePrincipleApi(id);
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const };
    } catch (e) {
      return { result: "error", error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  // BE soft-archive flips status='archived'; restore brings it back to
  // status='active' via POST /admin/v2/principles/{id}/restore. Returns the
  // refreshed Principle so callers can update local list state without a
  // round-trip to GET /principles.
  const restorePrinciple = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await restorePrincipleApi(id);
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: (unwrap<Principle>(response) ?? response) as Principle };
    } catch (e) {
      return { result: "error", error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const getPrincipleHistory = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await getPrincipleHistoryApi(id);
      const err = envelopeError(response);
      if (err) return { error: err };
      // BE returns the version list as a bare JSON array (newest-first).
      // FE expects the documented `{ versions: [...] }` envelope, so wrap
      // when the response is an array. Falls back to as-is for older
      // responses that already use the envelope.
      const raw = unwrap<unknown>(response) ?? response;
      const versions = Array.isArray(raw)
        ? (raw as PrincipleHistory["versions"])
        : ((raw as { versions?: PrincipleHistory["versions"] })?.versions ?? []);
      return { history: { versions } as PrincipleHistory };
    } catch (e) {
      return { error: extractErrorMessage(e) };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    getPrinciples,
    getPrinciple,
    createPrinciple,
    submitPrinciple,
    approvePrinciple,
    rejectPrinciple,
    requestChangesPrinciple,
    archivePrinciple,
    restorePrinciple,
    getPrincipleHistory,
  };
};
