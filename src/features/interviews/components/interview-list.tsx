"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createInterviewAction, deleteInterviewAction, updateInterviewAction } from "../actions";
import { RESULT_LABELS, type InterviewResult } from "../labels";
import { InterviewForm } from "./interview-form";

/** サーバーで表示用に整えた選考ステップ（日時は日本時間の文字列にしてから渡す） */
export type InterviewItem = {
  id: string;
  stage: string;
  scheduledLabel: string | null; // "2026/12/20 10:00"
  scheduledInput: string; // "2026-12-20T10:00"（編集フォームの初期値）
  result: InterviewResult;
  memo: string | null;
};

const RESULT_VARIANTS: Record<InterviewResult, React.ComponentProps<typeof Badge>["variant"]> = {
  PENDING: "outline",
  PASSED: "default",
  FAILED: "destructive",
};

export function InterviewList({
  applicationId,
  interviews,
}: {
  applicationId: string;
  interviews: InterviewItem[];
}) {
  return (
    <div className="space-y-4">
      {interviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">まだ選考ステップはありません。</p>
      ) : (
        <ol className="space-y-3">
          {interviews.map((interview) => (
            <InterviewCard key={interview.id} applicationId={applicationId} interview={interview} />
          ))}
        </ol>
      )}

      <div className="rounded-lg border border-dashed p-4">
        <h3 className="mb-3 text-sm font-semibold">選考ステップを追加</h3>
        <InterviewForm
          action={createInterviewAction.bind(null, applicationId)}
          submitLabel="追加する"
          idPrefix="new-interview"
        />
      </div>
    </div>
  );
}

function InterviewCard({
  applicationId,
  interview,
}: {
  applicationId: string;
  interview: InterviewItem;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="rounded-lg border p-4">
        <InterviewForm
          action={updateInterviewAction.bind(null, applicationId, interview.id)}
          defaultValues={{
            stage: interview.stage,
            scheduledAt: interview.scheduledInput,
            result: interview.result,
            memo: interview.memo ?? "",
          }}
          submitLabel="保存する"
          onSaved={() => setEditing(false)}
          onCancel={() => setEditing(false)}
          idPrefix={`interview-${interview.id}`}
        />
      </li>
    );
  }

  return (
    <li className="space-y-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-medium">{interview.stage}</span>
        <Badge variant={RESULT_VARIANTS[interview.result]}>{RESULT_LABELS[interview.result]}</Badge>
        <span className="text-sm text-muted-foreground">{interview.scheduledLabel ?? "日時未定"}</span>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            編集
          </Button>
          <DeleteInterviewButton applicationId={applicationId} interview={interview} />
        </div>
      </div>
      {interview.memo && (
        // React は文字列を自動でエスケープするので、メモに HTML が書かれていてもそのまま文字として表示される
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">{interview.memo}</p>
      )}
    </li>
  );
}

function DeleteInterviewButton({
  applicationId,
  interview,
}: {
  applicationId: string;
  interview: InterviewItem;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="ghost" size="sm" className="text-destructive" />}>
        削除
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>「{interview.stage}」を削除しますか？</DialogTitle>
          <DialogDescription>メモも一緒に削除されます。この操作は取り消せません。</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>キャンセル</DialogClose>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => startTransition(() => deleteInterviewAction(applicationId, interview.id))}
          >
            {pending ? "削除中…" : "削除する"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
