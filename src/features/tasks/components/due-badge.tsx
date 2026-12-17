import { Badge } from "@/components/ui/badge";
import type { TaskDueState } from "../due";

/** 締め切りの表示。期限切れは赤、7日以内は「もうすぐ」を添える */
export function DueLabel({ state, label }: { state: TaskDueState; label: string | null }) {
  if (!label) return <span className="text-xs text-muted-foreground">締め切りなし</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className={state === "overdue" ? "font-medium text-destructive" : "text-muted-foreground"}>
        締め切り {label}
      </span>
      {state === "overdue" && <Badge variant="destructive">期限切れ</Badge>}
      {state === "soon" && <Badge variant="secondary">もうすぐ</Badge>}
    </span>
  );
}
