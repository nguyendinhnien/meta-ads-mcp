"use client";

import { useState } from "react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useKeys } from "@/providers/keys-provider";
import { useAgentScope } from "../lib/use-agent-scope";

interface Props {
  open: boolean;
  onClose: () => void;
}

/**
 * 4-step picker: workspace → game → ad account → campaign.
 * Game/ad-account list is filtered against the current workspace's
 * manageGames/manageAdAccounts (workspace ↔ game is M:N, see
 * src/lib/types.ts:381 WorkspaceConfig).
 *
 * Campaign endpoint is not wired in Sprint 7 — BE-03 follow-up
 * (Linear UA-platforms ticket). Renders a placeholder explaining
 * the deferred state instead of guessing.
 */
export function ScopePickerDrawer({ open, onClose }: Props) {
  const { keys } = useKeys();
  const { scope, setScope } = useAgentScope();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const workspace = keys.workspace;
  const games = workspace?.manageGames ?? [];
  const adAccounts = workspace?.manageAdAccounts ?? [];

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Chọn scope cho agent</DrawerTitle>
        </DrawerHeader>
        <div className="space-y-4 px-4 pb-4">
          <Stepper step={step} />

          {step === 1 && (
            <Section title="1. Workspace">
              {workspace ? (
                <Button
                  variant={scope.workspaceCode === workspace.workspaceCode ? "default" : "outline"}
                  onClick={() => {
                    setScope({ workspaceCode: workspace.workspaceCode });
                    setStep(2);
                  }}
                >
                  {workspace.name}
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Chưa load được workspace từ keys-provider. Vui lòng reload.
                </p>
              )}
            </Section>
          )}

          {step === 2 && (
            <Section title="2. Game (optional)">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={scope.gameId == null ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setScope({ gameId: null });
                    setStep(3);
                  }}
                >
                  Bỏ qua
                </Button>
                {games.map((g) => (
                  <Button
                    key={g}
                    variant={scope.gameId === g ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setScope({ gameId: g });
                      setStep(3);
                    }}
                  >
                    {g}
                  </Button>
                ))}
              </div>
            </Section>
          )}

          {step === 3 && (
            <Section title="3. Ad account">
              <div className="flex flex-col gap-2">
                {adAccounts.map((a) => (
                  <Button
                    key={a.id}
                    variant={scope.adAccountIds.includes(a.id) ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setScope({ adAccountIds: [a.id] });
                      setStep(4);
                    }}
                  >
                    {a.name} ({a.type})
                  </Button>
                ))}
              </div>
            </Section>
          )}

          {step === 4 && (
            <Section title="4. Campaign (optional)">
              <p className="text-sm text-muted-foreground">
                Chọn campaign chưa khả dụng — BE endpoint pending (BE-03). Tạm thời gửi
                request không lọc theo campaign.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setScope({ campaignIds: [] })}>
                  Bỏ qua
                </Button>
                <Button onClick={onClose}>Hoàn tất</Button>
              </div>
            </Section>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="ghost" size="sm" disabled={step === 1} onClick={() => setStep((step - 1) as 1 | 2 | 3 | 4)}>
              Quay lại
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <div className="flex gap-1 text-xs">
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={n <= step ? "h-1 flex-1 bg-primary" : "h-1 flex-1 bg-muted"}
        />
      ))}
    </div>
  );
}
