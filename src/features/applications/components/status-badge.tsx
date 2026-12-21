import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, type ApplicationStatus } from "../status";
import { STATUS_COLOR_CLASSES } from "../status-colors";

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  // outline の枠・文字の色を、選考状況の色で上書きする（cn の tailwind-merge が後ろの指定を残す）
  return (
    <Badge variant="outline" className={STATUS_COLOR_CLASSES[status]}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
