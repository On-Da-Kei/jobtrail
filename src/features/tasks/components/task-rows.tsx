import Link from "next/link";
import { cn } from "@/lib/utils";
import type { TaskItem } from "../view";
import { DueLabel } from "./due-badge";
import { TaskCheckbox } from "./task-checkbox";

/** タスクの行（タスク一覧とダッシュボードで使う）。どの応募のタスクかをリンクで示す */
export function TaskRows({ tasks }: { tasks: TaskItem[] }) {
  return (
    <ul className="divide-y rounded-lg border">
      {tasks.map((task) => (
        <li
          key={task.id}
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-1 p-3",
            task.dueState === "overdue" && "bg-destructive/5",
          )}
        >
          <TaskCheckbox id={task.id} title={task.title} completed={task.completed} />
          <span className={cn("text-sm font-medium", task.completed && "text-muted-foreground line-through")}>
            {task.title}
          </span>
          {!task.completed && <DueLabel state={task.dueState} label={task.dueLabel} />}
          {task.application && (
            <Link
              href={`/applications/${task.application.id}`}
              className="ml-auto text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              {task.application.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
