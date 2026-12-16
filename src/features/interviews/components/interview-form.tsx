"use client";

import { useActionState, useEffect } from "react";
import { FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { InterviewFormState } from "../actions";
import { RESULTS, RESULT_LABELS, STAGE_SUGGESTIONS } from "../labels";
import type { InterviewField } from "../schema";

type Props = {
  action: (prev: InterviewFormState, formData: FormData) => Promise<InterviewFormState>;
  defaultValues?: Partial<Record<InterviewField, string>>;
  submitLabel: string;
  /** 保存に成功したとき（編集フォームを閉じるなど） */
  onSaved?: () => void;
  onCancel?: () => void;
  /** 同じ画面に複数のフォームがあるとき、id が重ならないようにする */
  idPrefix: string;
};

export function InterviewForm({
  action,
  defaultValues = {},
  submitLabel,
  onSaved,
  onCancel,
  idPrefix,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const value = (field: InterviewField) => state.values?.[field] ?? defaultValues[field] ?? "";
  const error = (field: InterviewField) => state.errors?.[field]?.[0];
  const id = (field: InterviewField) => `${idPrefix}-${field}`;

  useEffect(() => {
    if (state.ok) onSaved?.();
  }, [state, onSaved]);

  return (
    <form action={formAction} className="space-y-4">
      {state.message && <p className="text-sm text-destructive">{state.message}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="選考ステップ" htmlFor={id("stage")} required error={error("stage")}>
          <Input
            id={id("stage")}
            name="stage"
            list={`${idPrefix}-stage-suggestions`}
            placeholder="一次面接 など"
            defaultValue={value("stage")}
            aria-invalid={!!error("stage")}
          />
          <datalist id={`${idPrefix}-stage-suggestions`}>
            {STAGE_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </FormField>

        <FormField label="日時（日本時間）" htmlFor={id("scheduledAt")} error={error("scheduledAt")}>
          <Input
            id={id("scheduledAt")}
            name="scheduledAt"
            type="datetime-local"
            defaultValue={value("scheduledAt")}
            aria-invalid={!!error("scheduledAt")}
          />
        </FormField>

        <FormField label="結果" htmlFor={id("result")} required error={error("result")}>
          {/* <select> の defaultValue は最初の表示でしか反映されないので、値が変わったら作り直す */}
          <NativeSelect
            key={value("result")}
            id={id("result")}
            name="result"
            defaultValue={value("result") || "PENDING"}
          >
            {RESULTS.map((r) => (
              <option key={r} value={r}>
                {RESULT_LABELS[r]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>

      <FormField label="メモ" htmlFor={id("memo")} error={error("memo")}>
        <Textarea
          id={id("memo")}
          name="memo"
          rows={4}
          placeholder="聞かれたこと、逆質問、次に向けた反省など"
          defaultValue={value("memo")}
          aria-invalid={!!error("memo")}
        />
      </FormField>

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "保存中…" : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" size="sm" variant="outline" onClick={onCancel}>
            キャンセル
          </Button>
        )}
      </div>
    </form>
  );
}
