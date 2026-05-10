"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAgentScope } from "../lib/use-agent-scope";
import { useScheduleCapability } from "../lib/use-schedule-capability";
import { getAgentById } from "../lib/agent-catalog";
import type { AgentId } from "@/lib/types/agent-objects";

interface Props {
  open: boolean;
  onClose: () => void;
  initialAgentId?: AgentId;
}

export function ScheduleModal({ open, onClose, initialAgentId }: Props) {
  const { scope } = useAgentScope();
  const { enabled } = useScheduleCapability();
  const agentId = initialAgentId ?? scope.activeAgentId;
  const agent = getAgentById(agentId);

  const [name, setName] = useState(`${agent?.displayName ?? "Agent"} run`);
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");
  const [runTime, setRunTime] = useState("09:00");
  const [timezone, setTimezone] = useState(scope.metricWindow.timezone);

  const handleSubmit = () => {
    // Sprint 7 stub — BE Schedule CRUD pending (BE-04).
    // Sprint 8 will wire `POST /v1/schedules`.
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Lập lịch agent</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label>Tên lịch</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div>
            <Label>Ghi chú (optional)</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>

          <div className="flex items-center gap-2">
            <Switch checked={active} onCheckedChange={setActive} />
            <Label>Active</Label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tần suất</Label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as "daily" | "weekly")}
                className="w-full rounded border border-input bg-background px-2 py-1 text-sm"
              >
                <option value="daily">Hàng ngày</option>
                <option value="weekly">Hàng tuần</option>
              </select>
            </div>
            <div>
              <Label>Giờ chạy</Label>
              <Input type="time" value={runTime} onChange={(e) => setRunTime(e.target.value)} />
            </div>
          </div>

          <div>
            <Label>Timezone</Label>
            <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
          </div>

          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
            <p className="font-medium">{agent?.displayName ?? agentId}</p>
            <p className="text-xs text-muted-foreground">
              Scope: {scope.workspaceCode ?? "Chưa chọn workspace"}
              {scope.gameSlug ? ` / ${scope.gameSlug}` : ""}
              {scope.adAccountIds[0] ? ` / ${scope.adAccountIds[0]}` : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              When: {frequency === "daily" ? "Mỗi ngày" : "Mỗi tuần"} lúc {runTime} {timezone}
            </p>
            <p className="text-xs text-muted-foreground">Mode: Brief + preview only</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Huỷ</Button>
          <Button
            onClick={handleSubmit}
            disabled={!enabled}
            title={!enabled ? "Đang chờ BE schedule API (BE-04). Sẽ bật trong Sprint 8." : undefined}
          >
            Tạo lịch
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
