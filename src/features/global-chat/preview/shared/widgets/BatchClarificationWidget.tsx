"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
  ClarificationSubQuestion,
} from "../../../global-chat-contract";
import { AssetPickerWidgetBody } from "./AssetPickerWidgetBody";
import { ChoiceWidgetBody } from "./ChoiceWidgetBody";
import { NumberSuggestWidgetBody } from "./NumberSuggestWidgetBody";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

type Answer = { value: ClarificationResponseValue; label: string };
type Dispatch = (
  qid: string,
  value: ClarificationResponseValue | null,
  label: string,
) => void;

export function BatchClarificationWidget({ request, onConfirm }: Props) {
  const questions = request.questions ?? [];
  const [answers, setAnswers] = useState<Map<string, Answer>>(new Map());

  // Single stable dispatcher. Per-question closures live inside SubSection so
  // each Body receives a stable onChange ref (Body's emit effect lists onChange
  // in its deps — any churn re-fires the effect and ping-pongs with setState).
  // The null branch is idempotent: returning prev when the key isn't present
  // prevents a fresh Map identity from forcing a needless re-render on mount.
  const dispatch = useCallback<Dispatch>((qid, value, label) => {
    setAnswers((prev) => {
      if (value === null) {
        if (!prev.has(qid)) return prev;
        const next = new Map(prev);
        next.delete(qid);
        return next;
      }
      const next = new Map(prev);
      next.set(qid, { value, label });
      return next;
    });
  }, []);

  const allReady = questions.every((q) => answers.has(q.question_id));

  const handleConfirm = () => {
    if (!allReady) return;
    const answersArr = questions.map((q) => ({
      question_id: q.question_id,
      value: answers.get(q.question_id)!.value,
    }));
    const label = questions
      .map((q) => `${q.question}: ${answers.get(q.question_id)!.label}`)
      .join(" · ");
    onConfirm(label, { kind: "batch", answers: answersArr });
  };

  return (
    <div className="space-y-5">
      {questions.map((q) => (
        <SubSection key={q.question_id} question={q} dispatch={dispatch} />
      ))}
      <div className="flex justify-end">
        <Button
          disabled={!allReady}
          onClick={handleConfirm}
          className="min-w-[120px]"
        >
          Xác nhận
        </Button>
      </div>
    </div>
  );
}

function SubSection({
  question,
  dispatch,
}: {
  question: ClarificationSubQuestion;
  dispatch: Dispatch;
}) {
  const qid = question.question_id;
  const handleChange = useCallback(
    (value: ClarificationResponseValue | null, label: string) =>
      dispatch(qid, value, label),
    [dispatch, qid],
  );
  return (
    <section className="space-y-2">
      <div className="text-sm font-medium text-muted-foreground">{question.question}</div>
      {question.widget === "asset_picker" ? (
        <AssetPickerWidgetBody request={question} onChange={handleChange} />
      ) : question.widget === "number_suggest" ? (
        <NumberSuggestWidgetBody request={question} onChange={handleChange} />
      ) : (
        <ChoiceWidgetBody request={question} onChange={handleChange} />
      )}
    </section>
  );
}
