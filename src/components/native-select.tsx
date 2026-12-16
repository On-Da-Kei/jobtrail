import { cn } from "@/lib/utils";

/**
 * ブラウザ標準の <select> を Input と同じ見た目にしたもの。
 * フォーム送信（FormData）にそのまま値が乗り、defaultValue も使えるので、
 * Server Action のフォームではこちらを使う
 */
export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 py-1 text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30",
        className,
      )}
      {...props}
    />
  );
}
