import { describe, expect, it } from "vitest";
import { parseListParams, buildListHref } from "@/features/applications/list-params";

describe("parseListParams（一覧の URL パラメータ）", () => {
  it("何も指定しなければ、更新日の新しい順", () => {
    expect(parseListParams({})).toEqual({ sort: "updatedAt", order: "desc" });
  });

  it("不正な値は無視してデフォルトにする（落ちない）", () => {
    expect(parseListParams({ status: "foo", sort: "bar", order: "baz" })).toEqual({
      sort: "updatedAt",
      order: "desc",
    });
  });

  it("正しい値はそのまま使う", () => {
    expect(parseListParams({ status: "INTERVIEWING", sort: "appliedAt", order: "asc" })).toEqual({
      status: "INTERVIEWING",
      sort: "appliedAt",
      order: "asc",
    });
  });

  it("優先度で並べるとき、順序の指定がなければ「高」から", () => {
    expect(parseListParams({ sort: "priority" })).toEqual({ sort: "priority", order: "asc" });
  });

  it("選考状況で並べるとき、順序の指定がなければ進み具合の順（検討中から）", () => {
    expect(parseListParams({ sort: "status" })).toEqual({ sort: "status", order: "asc" });
    expect(buildListHref({ sort: "status", order: "asc" })).toBe("/applications?sort=status");
    expect(buildListHref({ sort: "status", order: "desc" })).toBe("/applications?sort=status&order=desc");
  });

  it("同じパラメータが複数あるとき（?status=A&status=B）は最初の値を使う", () => {
    expect(parseListParams({ status: ["OFFERED", "REJECTED"] })).toEqual({
      status: "OFFERED",
      sort: "updatedAt",
      order: "desc",
    });
  });
});

describe("parseListParams：オブジェクトの組み込みのキー名", () => {
  // "toString" in {} は true になる。これを選考状況として通すと、DB への問い合わせでエラーになり画面が落ちる
  it.each(["toString", "constructor", "__proto__", "hasOwnProperty"])(
    "status=%s は無視する",
    (status) => {
      expect(parseListParams({ status })).toEqual({ sort: "updatedAt", order: "desc" });
    },
  );
});

describe("選考中（応募済み〜面接中）のまとまり", () => {
  it("?status=IN_PROGRESS を読み、URL に戻せる", async () => {
    const { buildListHref } = await import("@/features/applications/list-params");
    const params = parseListParams({ status: "IN_PROGRESS" });
    expect(params).toEqual({ status: "IN_PROGRESS", sort: "updatedAt", order: "desc" });
    expect(buildListHref(params)).toBe("/applications?status=IN_PROGRESS");
  });
});
