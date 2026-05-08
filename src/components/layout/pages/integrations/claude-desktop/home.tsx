"use client";

import { useEffect, useState } from "react";
import { CheckIcon, ClipboardIcon, RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useApiIntegrations } from "@/lib/hooks/use-api-integrations";
import { formatTimeRemaining } from "@/components/layout/pages/campaign-rules/queue-action/utils/queue-actions-utils";
import { isMacPlatform } from "@/features/global-chat/lib/use-keyboard-shortcut";
import type { ClaudeDesktopConfigResponse, ClaudeDesktopOs } from "@/lib/types/integrations";

function detectDefaultOs(): ClaudeDesktopOs {
  if (typeof navigator === "undefined") return "mac";
  if (isMacPlatform(navigator.userAgent)) return "mac";
  if (/Windows/i.test(navigator.userAgent)) return "windows";
  return "linux";
}

const OS_LABEL: Record<ClaudeDesktopOs, string> = {
  mac: "macOS",
  windows: "Windows",
  linux: "Linux",
};

export function ClaudeDesktopHome() {
  const { isLoading, getClaudeDesktopConfig } = useApiIntegrations();
  const [config, setConfig] = useState<ClaudeDesktopConfigResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeOs, setActiveOs] = useState<ClaudeDesktopOs>("mac");

  const load = async () => {
    setError(null);
    const result = await getClaudeDesktopConfig();
    if ("error" in result && result.error) {
      setError(result.error);
      setConfig(null);
      return;
    }
    if ("config" in result && result.config) {
      setConfig(result.config);
    }
  };

  useEffectOnce({
    callback: () => {
      setActiveOs(detectDefaultOs());
      load();
    },
  });

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const handleCopy = async () => {
    if (!config?.config_text) return;
    try {
      await navigator.clipboard.writeText(config.config_text);
      setCopied(true);
      toast.success("Đã copy config");
    } catch {
      toast.error("Không thể copy. Vui lòng copy thủ công.");
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Kết nối Claude Desktop</CardTitle>
          <CardDescription>
            Copy config bên dưới và paste vào Claude Desktop để kích hoạt MCP integration.
          </CardDescription>
        </CardHeader>
      </Card>

      {isLoading && !config && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">Đang tải config…</CardContent>
        </Card>
      )}

      {error && (
        <Card>
          <CardContent className="flex items-center justify-between gap-4 p-6">
            <span className="text-sm text-destructive">Lỗi: {error}</span>
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCwIcon className="size-4" /> Thử lại
            </Button>
          </CardContent>
        </Card>
      )}

      {config && (
        <>
          <Card>
            <CardContent className="flex items-center justify-between gap-4 p-4">
              <div className="text-sm">
                <span className="text-muted-foreground">Token hết hạn sau: </span>
                <span className="font-medium">{formatTimeRemaining(config.token_expires_in_seconds)}</span>
              </div>
              <Button variant="outline" size="sm" onClick={load} disabled={isLoading}>
                <RefreshCwIcon className="size-4" /> Refresh
              </Button>
            </CardContent>
          </Card>

          {(config.mcp_servers ?? []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">MCP servers</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Accordion type="multiple" className="w-full">
                  {(config.mcp_servers ?? []).map((server) => (
                    <AccordionItem key={server.name} value={server.name}>
                      <AccordionTrigger>
                        <div className="flex items-center gap-2">
                          {server.icon ? (
                            <img src={server.icon} alt="" className="size-5 rounded" />
                          ) : (
                            <div className="size-5 rounded bg-muted" aria-hidden />
                          )}
                          <span>{server.name}</span>
                          <Badge variant="secondary" className="ml-1">
                            {server.tools.length} tools
                          </Badge>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <ul className="ml-7 list-disc space-y-1 text-sm text-muted-foreground">
                          {server.tools.map((tool) => (
                            <li key={tool}>{tool}</li>
                          ))}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Config</CardTitle>
              <Button size="sm" onClick={handleCopy}>
                {copied ? <CheckIcon className="size-4" /> : <ClipboardIcon className="size-4" />}
                {copied ? "Copied" : "Copy Config"}
              </Button>
            </CardHeader>
            <CardContent className="pt-0">
              <pre className="bg-muted rounded p-3 text-xs overflow-x-auto whitespace-pre">
                {config.config_text}
              </pre>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Paste config vào file</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Tabs value={activeOs} onValueChange={(v) => setActiveOs(v as ClaudeDesktopOs)}>
                <TabsList>
                  {(Object.keys(OS_LABEL) as ClaudeDesktopOs[]).map((os) => (
                    <TabsTrigger key={os} value={os}>
                      {OS_LABEL[os]}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {(Object.keys(OS_LABEL) as ClaudeDesktopOs[]).map((os) => (
                  <TabsContent key={os} value={os}>
                    <code className="bg-muted block rounded p-2 text-xs break-all">
                      {config.instructions?.config_path?.[os] ?? "—"}
                    </code>
                  </TabsContent>
                ))}
              </Tabs>
              <p className="text-muted-foreground mt-3 text-sm">
                ⚠️ Khởi động lại Claude Desktop sau khi paste config.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
