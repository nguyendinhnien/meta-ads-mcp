"use client";

import { generateBaseAgentApiUrl, getAuthToken } from "@/lib/utils";
import type {
  AgentCategory,
  AgentDescriptor,
  AgentId,
  AgentNeedField,
} from "@/lib/types/agent-objects";

export interface AgentMutationInput {
  displayName: string;
  purpose: string;
  systemPrompt?: string;
  category?: AgentCategory;
  needs?: AgentNeedField[];
  goodFor?: string[];
  boundary?: string;
  primaryCta?: string;
  schedulable?: boolean;
}

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function serialize(input: AgentMutationInput): Record<string, unknown> {
  // BE shape is provisional — send both snake_case and camelCase aliases
  // for the fields most likely to differ. Drop after BE confirms canon.
  const body: Record<string, unknown> = {
    display_name: input.displayName,
    purpose: input.purpose,
  };
  if (input.systemPrompt !== undefined) body.system_prompt = input.systemPrompt;
  if (input.category !== undefined) body.category = input.category;
  if (input.needs !== undefined) body.needs = input.needs;
  if (input.goodFor !== undefined) body.good_for = input.goodFor;
  if (input.boundary !== undefined) body.boundary = input.boundary;
  if (input.primaryCta !== undefined) body.primary_cta = input.primaryCta;
  if (input.schedulable !== undefined) body.schedulable = input.schedulable;
  return body;
}

export async function createAgentRequest(input: AgentMutationInput): Promise<AgentDescriptor> {
  const res = await fetch(`${generateBaseAgentApiUrl()}/agents`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(serialize(input)),
  });
  if (!res.ok) throw new Error(`Create agent failed (${res.status}).`);
  return (await res.json()) as AgentDescriptor;
}

export async function updateAgentRequest(
  id: AgentId,
  input: AgentMutationInput,
): Promise<AgentDescriptor> {
  const res = await fetch(`${generateBaseAgentApiUrl()}/agents/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify(serialize(input)),
  });
  if (!res.ok) throw new Error(`Update agent failed (${res.status}).`);
  return (await res.json()) as AgentDescriptor;
}

export async function deleteAgentRequest(id: AgentId): Promise<void> {
  const res = await fetch(`${generateBaseAgentApiUrl()}/agents/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  if (!res.ok && res.status !== 204) throw new Error(`Delete agent failed (${res.status}).`);
}
