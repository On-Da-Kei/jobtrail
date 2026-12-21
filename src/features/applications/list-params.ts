import { IN_PROGRESS, isApplicationStatus, type StatusFilter } from "./status";

export const SORT_KEYS = ["updatedAt", "appliedAt", "priority", "status"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortOrder = "asc" | "desc";

export type ListParams = {
  status?: StatusFilter;
  sort: SortKey;
  order: SortOrder;
};

/**
 * 並び順を指定しなかったときの向き（日付は新しい順、優先度は「高」から、選考状況は進み具合の順）。
 * 選考状況は DB の enum の定義順（検討中 → … → 内定 → 不採用 → 辞退）で並ぶ
 */
export const DEFAULT_ORDER: Record<SortKey, SortOrder> = {
  updatedAt: "desc",
  appliedAt: "desc",
  priority: "asc",
  status: "asc",
};

type SearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * URL の ?status=&sort=&order= を読み取る。URL は誰でも書き換えられるので、
 * 知らない値は無視してデフォルトにする（エラーにしない）
 */
export function parseListParams(sp: SearchParams): ListParams {
  const status = first(sp.status);
  const sortRaw = first(sp.sort);
  const orderRaw = first(sp.order);

  const sort: SortKey = SORT_KEYS.includes(sortRaw as SortKey) ? (sortRaw as SortKey) : "updatedAt";
  const order: SortOrder =
    orderRaw === "asc" || orderRaw === "desc" ? orderRaw : DEFAULT_ORDER[sort];

  return {
    ...(isApplicationStatus(status) || status === IN_PROGRESS ? { status } : {}),
    sort,
    order,
  };
}

/** 一覧のリンク用に、ListParams から URL を作る（デフォルト値は省く） */
export function buildListHref(params: ListParams): string {
  const sp = new URLSearchParams();
  if (params.status) sp.set("status", params.status);
  if (params.sort !== "updatedAt") sp.set("sort", params.sort);
  if (params.order !== DEFAULT_ORDER[params.sort]) sp.set("order", params.order);
  const qs = sp.toString();
  return qs ? `/applications?${qs}` : "/applications";
}
