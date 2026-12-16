import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, type ApplicationStatus } from "../status";

const VARIANTS: Record<ApplicationStatus, React.ComponentProps<typeof Badge>["variant"]> = {
  CONSIDERING: "outline",
  APPLIED: "secondary",
  DOCUMENT_SCREENING: "secondary",
  INTERVIEWING: "secondary",
  OFFERED: "default",
  REJECTED: "destructive",
  DECLINED: "outline",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge variant={VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>;
}
