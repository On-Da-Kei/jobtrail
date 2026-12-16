"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CompanyFormState } from "../actions";
import type { CompanyField } from "../schema";

type Props = {
  action: (prev: CompanyFormState, formData: FormData) => Promise<CompanyFormState>;
  defaultValues?: Partial<Record<CompanyField, string>>;
  submitLabel: string;
};

export function CompanyForm({ action, defaultValues = {}, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  // エラーで戻ってきたときは、送信した内容を表示し直す
  const value = (field: CompanyField) => state.values?.[field] ?? defaultValues[field] ?? "";
  const error = (field: CompanyField) => state.errors?.[field]?.[0];

  return (
    <form action={formAction} className="max-w-xl space-y-5">
      {state.message && <p className="text-sm text-destructive">{state.message}</p>}

      <FormField label="企業名" htmlFor="name" required error={error("name")}>
        <Input id="name" name="name" defaultValue={value("name")} aria-invalid={!!error("name")} />
      </FormField>

      <FormField label="URL" htmlFor="url" error={error("url")}>
        <Input
          id="url"
          name="url"
          type="url"
          placeholder="https://example.com"
          defaultValue={value("url")}
          aria-invalid={!!error("url")}
        />
      </FormField>

      <FormField label="業界" htmlFor="industry" error={error("industry")}>
        <Input
          id="industry"
          name="industry"
          placeholder="IT / SaaS など"
          defaultValue={value("industry")}
          aria-invalid={!!error("industry")}
        />
      </FormField>

      <FormField label="メモ" htmlFor="memo" error={error("memo")}>
        <Textarea
          id="memo"
          name="memo"
          rows={5}
          defaultValue={value("memo")}
          aria-invalid={!!error("memo")}
        />
      </FormField>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "保存中…" : submitLabel}
        </Button>
        <Link href="/companies" className={buttonVariants({ variant: "outline" })}>
          キャンセル
        </Link>
      </div>
    </form>
  );
}
