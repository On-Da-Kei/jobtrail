/** 希望年収を「600〜800万円」「600万円〜」「〜800万円」の形で表示する */
export function formatSalary(min: number | null, max: number | null): string {
  if (min == null && max == null) return "—";
  if (min != null && max != null) return min === max ? `${min}万円` : `${min}〜${max}万円`;
  if (min != null) return `${min}万円〜`;
  return `〜${max}万円`;
}

/** DB の日付（UTC の 0 時）を <input type="date"> の値 "2026-12-01" にする */
export function toDateInputValue(d: Date | null): string {
  return d ? d.toISOString().slice(0, 10) : "";
}
