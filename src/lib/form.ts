import { z } from "zod";
import { parseJstDateTime, toJstDateTimeInputValue } from "./datetime";

/**
 * フォームの任意テキスト項目。前後の空白を取り除き、空欄なら null にする
 * （空文字 "" と「未入力」を DB で区別しないため）
 */
export const optionalText = (max: number) =>
  z
    .string()
    .nullish()
    .transform((v) => v?.trim() || null)
    .pipe(z.string().max(max, `${max}文字以内で入力してください`).nullable());

/** フォームの必須テキスト項目。前後の空白を取り除いてから空欄かどうかを調べる */
export const requiredText = (label: string, max: number) =>
  z
    .string({ error: `${label}を入力してください` })
    .trim()
    .min(1, `${label}を入力してください`)
    .max(max, `${max}文字以内で入力してください`);

/** Server Action がフォームに返す状態 */
export type FormState<Field extends string> = {
  /** 項目ごとのエラーメッセージ */
  errors?: Partial<Record<Field, string[]>>;
  /** フォーム全体へのメッセージ */
  message?: string;
  /** エラー時に入力内容を戻すための値（React 19 は送信後にフォームをリセットするため） */
  values?: Partial<Record<Field, string>>;
};

/** FormData から指定した項目を文字列で取り出す（エラー時に入力内容を戻すため） */
export function pickValues<Field extends string>(
  formData: FormData,
  fields: readonly Field[],
): Partial<Record<Field, string>> {
  const values: Partial<Record<Field, string>> = {};
  for (const field of fields) {
    const v = formData.get(field);
    if (typeof v === "string") values[field] = v;
  }
  return values;
}

/**
 * フォームの任意の整数項目（年収など）。空欄なら null（0 にはしない）。
 * 全角数字（６００）やカンマ区切り（1,000）は半角の数字に直してから調べる。
 * 数字以外・マイナス・小数・上限超えはエラー
 */
export const optionalInt = (max: number) =>
  z
    .string()
    .nullish()
    .transform((v) => v?.normalize("NFKC").replace(/,/g, "").trim() || null)
    .pipe(
      z
        .string()
        .regex(/^\d+$/, "0以上の整数で入力してください")
        .transform(Number)
        .pipe(z.number().max(max, `${max}以下で入力してください`))
        .nullable(),
    );

/** フォームの任意の日付項目（"2026-12-01"）。空欄なら null、日付は UTC の 0 時として扱う */
export const optionalDate = () =>
  z
    .string()
    .nullish()
    .transform((v) => v?.trim() || null)
    .pipe(
      z.iso
        .date({ error: "日付を正しく入力してください" })
        .transform((v) => new Date(`${v}T00:00:00Z`))
        .nullable(),
    );

/**
 * フォームの任意の日時項目（<input type="datetime-local"> の "2026-12-20T10:00"）。
 * 日本時間として解釈する。空欄なら null
 */
export const optionalJstDateTime = () =>
  z
    .string()
    .nullish()
    .transform((v) => v?.trim() || null)
    .pipe(
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "日時を正しく入力してください")
        // JavaScript の Date は 2/30 を 3/2 に、24:00 を翌日 0:00 に繰り上げてしまう。
        // 解釈した日時を文字列に戻して入力と一致するかで、存在しない日付・時刻を弾く
        .refine((v) => {
          const d = parseJstDateTime(v);
          return !Number.isNaN(d.getTime()) && toJstDateTimeInputValue(d) === v;
        }, "日時を正しく入力してください")
        .transform(parseJstDateTime)
        .nullable(),
    );
