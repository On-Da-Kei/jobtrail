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

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

const dateTimeFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23", // 0時を "24:00" ではなく "00:00" と表示する
});

/**
 * <input type="datetime-local"> の値（"2026-12-20T10:00"）を日本時間として解釈する。
 * new Date("2026-12-20T10:00") だと「サーバーの時刻帯」で解釈され、UTC で動く Vercel では
 * 9時間ずれる。末尾に +09:00 を付けて、どこで動いても同じ結果にする
 */
export function parseJstDateTime(s: string): Date {
  return new Date(`${s}+09:00`);
}

/** 日時を日本時間の "2026/12/20 10:00" 形式で表示する */
export function formatJst(d: Date): string {
  return dateTimeFormatter.format(d);
}

/** DB の日時を、日本時間の <input type="datetime-local"> の値（"2026-12-20T10:00"）にする */
export function toJstDateTimeInputValue(d: Date | null): string {
  if (!d) return "";
  // 9時間進めてから UTC として文字列にすると、日本時間の年月日・時刻になる
  return new Date(d.getTime() + JST_OFFSET_MS).toISOString().slice(0, 16);
}

const timeFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** 時刻だけを日本時間の "14:00" 形式で表示する */
export function formatJstTime(d: Date): string {
  return timeFormatter.format(d);
}
