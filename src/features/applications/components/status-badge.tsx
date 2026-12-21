import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, type ApplicationStatus } from "../status";

// 選考の段階と結果の意味で色を分ける（淡い背景＋同じ系統の濃い文字）。
// 色だけに頼らないよう、バッジには必ず選考状況の文字を出す。
// 内定だけは黒い塗りのまま（一番目立たせたい結果なので、色付きの中で浮くようにする）
const STYLES: Record<
  ApplicationStatus,
  { variant: React.ComponentProps<typeof Badge>["variant"]; className?: string }
> = {
  CONSIDERING: { variant: "outline" },
  APPLIED: { variant: "outline", className: "border-sky-200 bg-sky-100 text-sky-800" },
  DOCUMENT_SCREENING: { variant: "outline", className: "border-violet-200 bg-violet-100 text-violet-800" },
  INTERVIEWING: { variant: "outline", className: "border-amber-200 bg-amber-100 text-amber-800" },
  OFFERED: { variant: "default" },
  REJECTED: { variant: "outline", className: "border-rose-200 bg-rose-100 text-rose-800" },
  DECLINED: { variant: "outline", className: "bg-neutral-100 text-neutral-600" },
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const { variant, className } = STYLES[status];
  return (
    <Badge variant={variant} className={className}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
