import { STATUSES, type ApplicationStatus } from "./status";

/**
 * 応募を選考状況ごとの列に振り分ける。
 * 応募が0件の列も空配列として持つので、画面側はいつも7本の列を描ける。
 * 各列の中は、渡された順番（優先度 → 更新日）のまま
 */
export function groupByStatus<T extends { status: ApplicationStatus }>(
  items: T[],
): Record<ApplicationStatus, T[]> {
  const columns = Object.fromEntries(STATUSES.map((s) => [s, [] as T[]])) as Record<
    ApplicationStatus,
    T[]
  >;
  for (const item of items) columns[item.status].push(item);
  return columns;
}
