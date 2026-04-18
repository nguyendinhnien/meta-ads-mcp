"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useKeys } from "@/providers/keys-provider";

interface Props {
  isStreaming: boolean;
}

export function ContextBlock({ isStreaming }: Props) {
  const { keys, setKeys } = useKeys();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // `keys.workspaces` is not a real field on Keys; fall back to the single `keys.workspace`
  // so the workspace dropdown always has at least the current workspace.
  const workspaces = (keys as unknown as { workspaces?: Array<{ workspaceCode: string; name: string }> }).workspaces
    ?? (keys.workspace ? [{ workspaceCode: keys.workspace.workspaceCode, name: keys.workspace.name }] : []);
  const adAccounts = keys.workspace?.manageAdAccounts ?? [];
  const currentWsCode = keys.workspace?.workspaceCode ?? "";
  const currentAdAccountId = searchParams.get("adAccountId") ?? adAccounts[0]?.id ?? "";

  const pushUrl = (ws: string, acc: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("workspaceCode", ws);
    params.set("adAccountId", acc);
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleWorkspaceChange = (code: string) => {
    const mockWorkspaces = (keys as unknown as { workspaces?: Array<{ workspaceCode: string; manageAdAccounts?: Array<{ id: string }> }> }).workspaces;
    const next = mockWorkspaces?.find((w) => w.workspaceCode === code);
    if (!next) {
      pushUrl(code, "");
      return;
    }
    setKeys((prev) => ({ ...prev, workspace: next as typeof prev.workspace }));
    const firstAcc = next.manageAdAccounts?.[0]?.id ?? "";
    pushUrl(code, firstAcc);
  };

  const handleAdAccountChange = (id: string) => {
    pushUrl(currentWsCode, id);
  };

  return (
    <div className="rounded-md border bg-muted/30 p-2 space-y-2 text-xs">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Context</div>
      <div className="grid grid-cols-2 gap-2">
        <Select value={currentWsCode} onValueChange={handleWorkspaceChange} disabled={isStreaming}>
          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Workspace" /></SelectTrigger>
          <SelectContent>
            {workspaces.map((w) => (
              <SelectItem key={w.workspaceCode} value={w.workspaceCode}>{w.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={currentAdAccountId} onValueChange={handleAdAccountChange} disabled={isStreaming}>
          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Ad account" /></SelectTrigger>
          <SelectContent>
            {adAccounts.map((a: { id: string; name: string }) => (
              <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
