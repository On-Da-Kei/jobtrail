"use client";

import { useState, useTransition } from "react";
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
import { cn } from "@/lib/utils";
import { createTaskAction, deleteTaskAction, updateTaskAction } from "../actions";
import type { TaskItem } from "../view";
import { DueLabel } from "./due-badge";
import { TaskCheckbox } from "./task-checkbox";
import { TaskForm } from "./task-form";

/** 応募の詳細ページの「タスク」欄 */
export function TaskList({ applicationId, tasks }: { applicationId: string; tasks: TaskItem[] }) {
  return (
    <div className="space-y-4">
      {tasks.length === 0 ? (
        <p className="text-sm text-muted-foreground">まだタスクはありません。</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {tasks.map((task) => (
            <TaskRow key={task.id} applicationId={applicationId} task={task} />
          ))}
        </ul>
      )}
      <div className="rounded-lg border border-dashed p-4">
        <h3 className="mb-3 text-sm font-semibold">タスクを追加</h3>
        <TaskForm action={createTaskAction.bind(null, applicationId)} submitLabel="追加する" idPrefix="new-task" />
      </div>
    </div>
  );
}

function TaskRow({ applicationId, task }: { applicationId: string; task: TaskItem }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="p-3">
        <TaskForm
          action={updateTaskAction.bind(null, applicationId, task.id)}
          defaultValues={{ title: task.title, dueAt: task.dueInput }}
          submitLabel="保存する"
          onSaved={() => setEditing(false)}
          onCancel={() => setEditing(false)}
          idPrefix={`task-${task.id}`}
        />
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3">
      <TaskCheckbox id={task.id} title={task.title} completed={task.completed} />
      <span className={cn("text-sm", task.completed && "text-muted-foreground line-through")}>{task.title}</span>
      {!task.completed && <DueLabel state={task.dueState} label={task.dueLabel} />}
      <div className="ml-auto flex gap-1">
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
          編集
        </Button>
        <DeleteTaskButton applicationId={applicationId} task={task} />
      </div>
    </li>
  );
}

function DeleteTaskButton({ applicationId, task }: { applicationId: string; task: TaskItem }) {
  const [pending, startTransition] = useTransition();
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="ghost" size="sm" className="text-destructive" />}>
        削除
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>「{task.title}」を削除しますか？</DialogTitle>
          <DialogDescription>この操作は取り消せません。</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>キャンセル</DialogClose>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => startTransition(() => deleteTaskAction(applicationId, task.id))}
          >
            {pending ? "削除中…" : "削除する"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
