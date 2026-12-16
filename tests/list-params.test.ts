import { describe, expect, it } from "vitest";
import { parseListParams } from "@/features/applications/list-params";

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
