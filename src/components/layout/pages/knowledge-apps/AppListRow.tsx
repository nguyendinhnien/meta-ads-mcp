"use client";
import { Badge } from "@/components/ui/badge";
import {
  EntityListRow,
  type EntityColumn,
} from "@/components/layout/pages/knowledge/EntityListRow";
import type { App } from "@/lib/types/app";
import { VI_LABELS } from "./strings";

function formatLtv(value: number | null, currency: string): string {
  if (value === null || value === undefined) return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 4,
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}

export function buildAppColumns(scopedAppNames?: Set<string>): EntityColumn<App>[] {
  return [
    {
      header: VI_LABELS.field_appName,
      className: "font-medium",
      render: (app) => {
        const isMine = scopedAppNames?.has(app.appName) ?? false;
        return (
          <div className="flex items-center gap-2">
            <span>{app.appName}</span>
            {isMine ? (
              <Badge variant="secondary" className="text-xs">
                {VI_LABELS.badge_my_scope}
              </Badge>
            ) : null}
          </div>
        );
      },
    },
    {
      header: VI_LABELS.field_genre,
      className: "w-40",
      render: (app) => app.genre || "—",
    },
    {
      header: VI_LABELS.field_target_markets,
      render: (app) => (
        <div className="flex flex-wrap gap-1">
          {app.target_markets.length === 0 ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            app.target_markets.map((m) => (
              <Badge key={m} variant="outline">
                {m}
              </Badge>
            ))
          )}
        </div>
      ),
    },
    {
      header: VI_LABELS.field_current_ltv_d30,
      className: "w-32 text-right",
      render: (app) => formatLtv(app.current_ltv_d30, app.ltv_currency),
    },
    {
      header: VI_LABELS.field_active,
      className: "w-28",
      render: (app) => (
        <Badge variant={app.active ? "default" : "secondary"}>
          {app.active ? VI_LABELS.status_active : VI_LABELS.status_archived}
        </Badge>
      ),
    },
  ];
}

export function AppListRow({
  app,
  onClick,
  scopedAppNames,
}: {
  app: App;
  onClick: () => void;
  scopedAppNames?: Set<string>;
}) {
  return (
    <EntityListRow
      item={app}
      columns={buildAppColumns(scopedAppNames)}
      onClick={onClick}
      testId={`app-row-${app.id}`}
      ariaLabel={`App: ${app.appName}`}
      highlightClassName={!app.active ? "opacity-60" : undefined}
    />
  );
}
