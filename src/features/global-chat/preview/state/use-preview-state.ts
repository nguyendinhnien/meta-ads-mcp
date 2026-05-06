import { useState, useCallback, useEffect, useMemo } from "react";
import { transition, type PreviewEvent } from "./preview-state-machine";
import type { CampaignManagePreviewPayload, FieldPath, PreviewState } from "../../global-chat-contract";

export type DirtyPatch = { old: unknown; new: unknown };

export type PreviewStateHandle = {
  state: PreviewState;
  revision: number;
  dirtyPatches: Record<FieldPath, DirtyPatch>;
  fieldErrors: Record<FieldPath, string>;
  editField: (path: FieldPath, oldValue: unknown, newValue: unknown) => void;
  resetField: (path: FieldPath) => void;
  resetAll: () => void;
  markValidated: () => void;
  markFieldErrors: (errors: Record<FieldPath, string>) => void;
  markRevisionConflict: () => void;
  markSubmitOk: () => void;
  markSubmitSuperseded: () => void;
};

export function usePreviewState(payload: CampaignManagePreviewPayload | null): PreviewStateHandle {
  const initialState: PreviewState = payload?.preview_state ?? "proposed";
  const initialRevision = payload?.revision ?? 0;

  const [state, setState] = useState<PreviewState>(initialState);
  const [revision, setRevision] = useState<number>(initialRevision);
  const [dirtyPatches, setDirtyPatches] = useState<Record<FieldPath, DirtyPatch>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<FieldPath, string>>({});

  useEffect(() => {
    setState(payload?.preview_state ?? "proposed");
    setRevision(payload?.revision ?? 0);
    setDirtyPatches({});
    setFieldErrors({});
  }, [payload?.previewId, payload?.preview_state, payload?.revision]);

  const dispatch = useCallback((event: PreviewEvent) => {
    setState((prev) => transition(prev, event));
  }, []);

  const editField = useCallback((path: FieldPath, oldValue: unknown, newValue: unknown) => {
    setDirtyPatches((prev) => ({ ...prev, [path]: { old: oldValue, new: newValue } }));
    dispatch({ type: "field_edit" });
  }, [dispatch]);

  const resetField = useCallback((path: FieldPath) => {
    setDirtyPatches((prev) => {
      const { [path]: _dropped, ...rest } = prev;
      if (Object.keys(rest).length === 0) dispatch({ type: "reset_all" });
      return rest;
    });
    setFieldErrors((prev) => {
      const { [path]: _dropped, ...rest } = prev;
      return rest;
    });
  }, [dispatch]);

  const resetAll = useCallback(() => {
    setDirtyPatches({});
    setFieldErrors({});
    dispatch({ type: "reset_all" });
  }, [dispatch]);

  const markValidated = useCallback(() => {
    setDirtyPatches({});
    setFieldErrors({});
    setRevision((r) => r + 1);
    dispatch({ type: "validate_pass" });
  }, [dispatch]);

  const markFieldErrors = useCallback((errors: Record<FieldPath, string>) => {
    setFieldErrors(errors);
    dispatch({ type: "validate_fail" });
  }, [dispatch]);

  const markRevisionConflict = useCallback(() => {
    setDirtyPatches({});
    setFieldErrors({});
    dispatch({ type: "validate_revision_conflict" });
  }, [dispatch]);

  const markSubmitOk = useCallback(() => {
    dispatch({ type: "submit_ok" });
  }, [dispatch]);

  const markSubmitSuperseded = useCallback(() => {
    dispatch({ type: "submit_superseded" });
  }, [dispatch]);

  return useMemo(() => ({
    state,
    revision,
    dirtyPatches,
    fieldErrors,
    editField,
    resetField,
    resetAll,
    markValidated,
    markFieldErrors,
    markRevisionConflict,
    markSubmitOk,
    markSubmitSuperseded,
  }), [state, revision, dirtyPatches, fieldErrors, editField, resetField, resetAll, markValidated, markFieldErrors, markRevisionConflict, markSubmitOk, markSubmitSuperseded]);
}
