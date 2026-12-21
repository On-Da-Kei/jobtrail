"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ApplicationFormState } from "../actions";
import type { ApplicationField } from "../schema";
import { PRIORITY_LABELS, SOURCE_SUGGESTIONS, STATUSES, STATUS_LABELS } from "../status";

type Props = {
  action: (prev: ApplicationFormState, formData: FormData) => Promise<ApplicationFormState>;
  defaultValues?: Partial<Record<ApplicationField, string>>;
  submitLabel: string;
  cancelHref: string;
};

export function ApplicationForm({
  action,
  defaultValues = {},
  submitLabel,
  cancelHref,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  // エラーで戻ってきたときは、送信した内容を表示し直す
  const value = (field: ApplicationField) => state.values?.[field] ?? defaultValues[field] ?? "";
  const error = (field: ApplicationField) => state.errors?.[field]?.[0];
  // <select> の defaultValue は最初の表示でしか反映されない。値が変わったら key で作り直し、
  // エラーで戻ってきたときにも選んだ値が残るようにする

  return (
    <form action={formAction} className="max-w-xl space-y-5">
      {state.message && <p className="text-sm text-destructive">{state.message}</p>}

      <FormField label="企業名" htmlFor="companyName" required error={error("companyName")}>
        <Input
          id="companyName"
          name="companyName"
          placeholder="株式会社〇〇"
          defaultValue={value("companyName")}
          aria-invalid={!!error("companyName")}
        />
      </FormField>

      <FormField label="ポジション" htmlFor="position" required error={error("position")}>
        <Input
          id="position"
          name="position"
          placeholder="バックエンドエンジニア など"
          defaultValue={value("position")}
          aria-invalid={!!error("position")}
        />
      </FormField>

      <FormField label="企業の URL" htmlFor="companyUrl" error={error("companyUrl")}>
        <Input
          id="companyUrl"
          name="companyUrl"
          type="url"
          placeholder="https://example.com"
          defaultValue={value("companyUrl")}
          aria-invalid={!!error("companyUrl")}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="選考状況" htmlFor="status" required error={error("status")}>
          <NativeSelect
            key={value("status")}
            id="status"
            name="status"
            defaultValue={value("status") || "CONSIDERING"}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </NativeSelect>
        </FormField>

        <FormField label="優先度" htmlFor="priority" required error={error("priority")}>
          <NativeSelect
            key={value("priority")}
            id="priority"
            name="priority"
            defaultValue={value("priority") || "2"}
          >
            {[1, 2, 3].map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="応募経路" htmlFor="source" error={error("source")}>
          <Input
            id="source"
            name="source"
            list="source-suggestions"
            defaultValue={value("source")}
            aria-invalid={!!error("source")}
          />
          <datalist id="source-suggestions">
            {SOURCE_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </FormField>

        <FormField label="応募日" htmlFor="appliedAt" error={error("appliedAt")}>
          <Input
            id="appliedAt"
            name="appliedAt"
            type="date"
            defaultValue={value("appliedAt")}
            aria-invalid={!!error("appliedAt")}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="希望年収の下限（万円）" htmlFor="salaryMin" error={error("salaryMin")}>
          <Input
            id="salaryMin"
            name="salaryMin"
            inputMode="numeric"
            placeholder="600"
            defaultValue={value("salaryMin")}
            aria-invalid={!!error("salaryMin")}
          />
        </FormField>
        <FormField label="希望年収の上限（万円）" htmlFor="salaryMax" error={error("salaryMax")}>
          <Input
            id="salaryMax"
            name="salaryMax"
            inputMode="numeric"
            placeholder="800"
            defaultValue={value("salaryMax")}
            aria-invalid={!!error("salaryMax")}
          />
        </FormField>
      </div>

      <FormField label="メモ" htmlFor="memo" error={error("memo")}>
        <Textarea
          id="memo"
          name="memo"
          rows={5}
          placeholder="企業の特徴、面接で聞かれそうなこと など"
          defaultValue={value("memo")}
          aria-invalid={!!error("memo")}
        />
      </FormField>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "保存中…" : submitLabel}
        </Button>
        <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
          キャンセル
        </Link>
      </div>
    </form>
  );
}
