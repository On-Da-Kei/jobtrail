"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toggleTaskAction } from "../actions";

/**
 * 完了のチェックボックス。押した瞬間に表示を切り替え、裏で保存する。
 * 保存に成功すれば revalidatePath で届く新しい値に置き換わり、失敗すれば元に戻る
 */
export function TaskCheckbox({ id, title, completed }: { id: string; title: string; completed: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(completed);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex items-center">
      <input
        type="checkbox"
        checked={optimistic}
        aria-label={`「${title}」を${optimistic ? "未完了に戻す" : "完了にする"}`}
        className="size-4 cursor-pointer accent-primary"
        onChange={(e) => {
          const next = e.target.checked;
          setError(null);
          startTransition(async () => {
            setOptimistic(next);
            const result = await toggleTaskAction(id, next);
            if (!result.ok) setError(result.message);
          });
        }}
      />
      {error && (
        <span role="alert" className="ml-2 text-xs text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}
