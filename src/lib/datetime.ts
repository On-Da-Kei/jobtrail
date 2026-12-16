const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 日付を日本時間の "2026/12/16" 形式で表示する（サーバーが UTC で動いていても日本時間になる） */
export function formatJstDate(d: Date): string {
  return dateFormatter.format(d);
}
