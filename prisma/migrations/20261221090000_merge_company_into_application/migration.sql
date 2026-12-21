-- 企業を応募に統合する。企業の名前・URL・メモを各応募にコピーしてから、企業テーブルを消す。
-- 自動生成の SQL は列を消して作り直すだけでデータが失われるので、コピーの手順を手で入れている。
-- 業種（companies.industry）は引き継がない。
-- 途中で失敗したときに半端な状態が残らないよう、全体を1つのトランザクションにする。

BEGIN;

-- 1. 列を足す（企業名はコピーが終わるまで NULL を許す）
ALTER TABLE "applications" ADD COLUMN "company_name" TEXT,
ADD COLUMN "company_url" TEXT,
ADD COLUMN "memo" TEXT;

-- 2. 企業の値をコピーする。同じ企業を共有していた応募には、それぞれ同じ値が入る
UPDATE "applications" AS a
SET "company_name" = c."name",
    "company_url" = c."url",
    "memo" = c."memo"
FROM "companies" AS c
WHERE c."id" = a."company_id";

-- 3. 全行に入ったので必須にする（入っていない行があればここで止まり、何も消えない）
ALTER TABLE "applications" ALTER COLUMN "company_name" SET NOT NULL;

-- 4. 企業への参照と企業テーブルを消す
ALTER TABLE "applications" DROP CONSTRAINT "applications_company_id_user_id_fkey";
DROP INDEX "applications_company_id_user_id_idx";
ALTER TABLE "applications" DROP COLUMN "company_id";
DROP TABLE "companies";

COMMIT;
