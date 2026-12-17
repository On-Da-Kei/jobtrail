"use client";

import { useActionState, useEffect } from "react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TaskFormState } from "../actions";
import type { TaskField } from "../schema";

type Props = {
  action: (prev: TaskFormState, formData: FormData) => Promise<TaskFormState>;
  defaultValues?: Partial<Record<TaskField, string>>;
  submitLabel: string;
  onSaved?: () => void;
  onCancel?: () => void;
  /** 同じ画面に複数のフォームがあるとき、id が重ならないようにする */
  idPrefix: string;
};

const TITLE_SUGGESTIONS = ["ES 提出", "課題の提出", "適性検査の受検", "日程調整の返信", "企業研究", "逆質問を考える"];

export function TaskForm({ action, defaultValues = {}, submitLabel, onSaved, onCancel, idPrefix }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const value = (field: TaskField) => state.values?.[field] ?? defaultValues[field] ?? "";
  const error = (field: TaskField) => state.errors?.[field]?.[0];
  const id = (field: TaskField) => `${idPrefix}-${field}`;

  useEffect(() => {
    if (state.ok) onSaved?.();
  }, [state, onSaved]);

  return (
    <form action={formAction} className="space-y-3">
      {state.message && <p className="text-sm text-destructive">{state.message}</p>}
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <FormField label="タスク" htmlFor={id("title")} required error={error("title")}>
          <Input
            id={id("title")}
            name="title"
            list={`${idPrefix}-title-suggestions`}
            placeholder="ES 提出 など"
            defaultValue={value("title")}
            aria-invalid={!!error("title")}
          />
          <datalist id={`${idPrefix}-title-suggestions`}>
            {TITLE_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </FormField>
        <FormField label="締め切り（日本時間）" htmlFor={id("dueAt")} error={error("dueAt")}>
          <Input
            id={id("dueAt")}
            name="dueAt"
            type="datetime-local"
            defaultValue={value("dueAt")}
            aria-invalid={!!error("dueAt")}
          />
        </FormField>
      </div>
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
