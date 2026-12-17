import Link from "next/link";
import { formatJstTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import type { CalendarEvent } from "../queries";

/** カレンダーの予定1件。選考ステップは時刻、タスクは「締切」を先頭に付けて見分ける（色だけに頼らない） */
export function EventItem({ event, now, compact = false }: { event: CalendarEvent; now: Date; compact?: boolean }) {
  const overdue = event.kind === "task" && !event.done && event.at < now;
  const lead = event.kind === "interview" ? formatJstTime(event.at) : "締切";
  const label = `${event.kind === "interview" ? `${formatJstTime(event.at)} ${event.title}` : `締切 ${event.title}`}・${event.company}${overdue ? "（期限切れ）" : ""}${event.done ? (event.kind === "task" ? "（完了）" : "（結果あり）") : ""}`;

  return (
    <Link
      href={`/applications/${event.applicationId}`}
      title={label}
      aria-label={label}
      className={cn(
        "block rounded px-1.5 py-0.5 hover:bg-muted",
        event.kind === "interview" ? "border-l-2 border-primary" : "border-l-2 border-muted-foreground/40",
        overdue && "border-destructive text-destructive",
        event.done && "text-muted-foreground line-through",
      )}
    >
      <span className={cn("mr-1 tabular-nums", overdue ? "font-medium" : "text-muted-foreground")}>{lead}</span>
      <span className={cn(compact && "break-all")}>{event.title}</span>
      {!compact && <span className="ml-1 text-muted-foreground">・{event.company}</span>}
    </Link>
  );
}
