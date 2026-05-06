"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type {
  DataGapClassification,
  WeightSource,
} from "@/lib/types/decision-event";
import {
  classificationLabel,
  VI_LABELS,
} from "./data-gap-strings";

export interface DataGapModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classification: DataGapClassification;
  missingFields: string[];
  caveatInline?: string;
  weightSource?: WeightSource;
  appCode?: string;
}

export function DataGapModal({
  open,
  onOpenChange,
  classification,
  missingFields,
  caveatInline,
  weightSource,
  appCode,
}: DataGapModalProps) {
  if (classification === "none") return null;

  const showWeightWarning =
    classification === "degrading" && weightSource === "hardcoded";

  const classificationStyleVar = (() => {
    switch (classification) {
      case "blocking":
        return "var(--fg-danger)";
      case "degrading":
        return "var(--fg-warning)";
      case "nice_to_have":
        return "var(--fg-neutral)";
    }
  })();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{VI_LABELS.modal_title}</DialogTitle>
          <DialogDescription className={appCode ? "" : "sr-only"}>
            {appCode ? `app ${appCode}` : "Data gap detail dialog"}
          </DialogDescription>
        </DialogHeader>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">
            {VI_LABELS.modal_classification_context}
          </h3>
          <p style={{ color: classificationStyleVar }} className="text-sm">
            {classificationLabel(classification)}
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">
            {VI_LABELS.modal_missing_fields_header}
          </h3>
          {missingFields.length > 0 ? (
            <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
              {missingFields.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">—</p>
          )}
        </section>

        {showWeightWarning ? (
          <section
            role="alert"
            className="rounded-md border p-3 text-sm"
            style={{
              backgroundColor: "var(--bg-warning)",
              borderColor: "var(--border-warning)",
              color: "var(--fg-warning)",
            }}
          >
            {VI_LABELS.weight_source_hardcoded_warning}
          </section>
        ) : null}

        {caveatInline ? (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">
              {VI_LABELS.modal_caveat_header}
            </h3>
            <p className="text-muted-foreground text-sm">{caveatInline}</p>
          </section>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {VI_LABELS.modal_close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
