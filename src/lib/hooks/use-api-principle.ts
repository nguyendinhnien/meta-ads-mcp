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
  getPrincipleHistoryApi,
} from "@/lib/api";
import type {
  Principle,
  PrincipleEditPayload,
  PrincipleHistory,
  PrincipleListFilters,
} from "@/lib/types/principle";

type Envelope<T> = {
  result?: "success" | "error" | "fail";
  data?: T;
  error?: { code?: string; description?: string };
  errorMessage?: string;
};

function envelopeError<T>(resp: Envelope<T>): string | null {
  if (resp?.result === "success") return null;
  return resp?.error?.description ?? resp?.errorMessage ?? "Request failed";
}

function normalizeList(payload: unknown): Principle[] {
  if (Array.isArray(payload)) return payload as Principle[];
  if (payload && typeof payload === "object" && "records" in (payload as object)) {
    const arr = (payload as { records?: unknown }).records;
    return Array.isArray(arr) ? (arr as Principle[]) : [];
  }
  return [];
}

export const useApiPrinciple = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getPrinciples = async (filters: PrincipleListFilters) => {
    setIsLoading(true);
    setIsError(false);
    try {
      const response = (await listPrinciplesApi(filters)) as Envelope<unknown>;
      const err = envelopeError(response);
      if (err) {
        setIsError(true);
        return { error: err };
      }
      return { principles: normalizeList(response.data) };
    } catch (e) {
      setIsError(true);
      return { error: e instanceof Error ? e.message : "Network error" };
    } finally {
      setIsLoading(false);
    }
  };

  const getPrinciple = async (id: string) => {
    setIsLoading(true);
    try {
      const response = (await getPrincipleApi(id)) as Envelope<Principle>;
      const err = envelopeError(response);
      if (err) return { error: err };
      return { principle: response.data as Principle };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Network error" };
    } finally {
      setIsLoading(false);
    }
  };

  const createPrinciple = async (payload: PrincipleEditPayload) => {
    setIsLoading(true);
    try {
      const response = (await createPrincipleApi(payload)) as Envelope<Principle>;
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: response.data as Principle };
    } catch (e) {
      return { result: "error", error: e instanceof Error ? e.message : "Network error" };
    } finally {
      setIsLoading(false);
    }
  };

  const submitPrinciple = async (id: string, payload: PrincipleEditPayload) => {
    setIsLoading(true);
    try {
      const response = (await updatePrincipleApi(id, payload)) as Envelope<Principle>;
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: response.data as Principle };
    } catch (e) {
      return { result: "error", error: e instanceof Error ? e.message : "Network error" };
    } finally {
      setIsLoading(false);
    }
  };

  const approvePrinciple = async (id: string) => {
    setIsLoading(true);
    try {
      const response = (await approvePrincipleApi(id)) as Envelope<Principle>;
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: response.data as Principle };
    } catch (e) {
      return { result: "error", error: e instanceof Error ? e.message : "Network error" };
    } finally {
      setIsLoading(false);
    }
  };

  const rejectPrinciple = async (id: string, reason: string) => {
    setIsLoading(true);
    try {
      const response = (await rejectPrincipleApi(id, reason)) as Envelope<Principle>;
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: response.data as Principle };
    } catch (e) {
      return { result: "error", error: e instanceof Error ? e.message : "Network error" };
    } finally {
      setIsLoading(false);
    }
  };

  const requestChangesPrinciple = async (id: string, comment: string) => {
    setIsLoading(true);
    try {
      const response = (await requestChangesPrincipleApi(id, comment)) as Envelope<Principle>;
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const, principle: response.data as Principle };
    } catch (e) {
      return { result: "error", error: e instanceof Error ? e.message : "Network error" };
    } finally {
      setIsLoading(false);
    }
  };

  const archivePrinciple = async (id: string) => {
    setIsLoading(true);
    try {
      const response = (await archivePrincipleApi(id)) as Envelope<unknown>;
      const err = envelopeError(response);
      if (err) return { result: "error", error: err };
      return { result: "success" as const };
    } catch (e) {
      return { result: "error", error: e instanceof Error ? e.message : "Network error" };
    } finally {
      setIsLoading(false);
    }
  };

  const getPrincipleHistory = async (id: string) => {
    setIsLoading(true);
    try {
      const response = (await getPrincipleHistoryApi(id)) as Envelope<PrincipleHistory>;
      const err = envelopeError(response);
      if (err) return { error: err };
      return { history: response.data as PrincipleHistory };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Network error" };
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
    getPrincipleHistory,
  };
};
