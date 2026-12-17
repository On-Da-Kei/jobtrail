import Link from "next/link";
import { cn } from "@/lib/utils";

/** 応募の「一覧 / ボード」の切り替え */
export function ViewToggle({ current }: { current: "list" | "board" }) {
  const items = [
    { key: "list", label: "一覧", href: "/applications" },
    { key: "board", label: "ボード", href: "/applications/board" },
  ] as const;
  return (
    <nav aria-label="表示の切り替え" className="inline-flex rounded-md border p-0.5 text-sm">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={current === item.key ? "page" : undefined}
          className={cn(
            "rounded px-3 py-1",
            current === item.key ? "bg-primary text-primary-foreground" : "hover:bg-muted",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
