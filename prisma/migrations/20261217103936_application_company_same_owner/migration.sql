-- 応募と企業の持ち主を DB でも揃える。(企業ID, 持ち主) の組で参照し、他人の企業にぶら下がる応募を拒否する。
-- アプリ側でも同じチェックをしているので、既存のデータはこの制約を満たしている前提

-- DropForeignKey
ALTER TABLE "applications" DROP CONSTRAINT "applications_company_id_fkey";

-- DropIndex
DROP INDEX "applications_company_id_idx";

-- CreateIndex
CREATE INDEX "applications_company_id_user_id_idx" ON "applications"("company_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "companies_id_user_id_key" ON "companies"("id", "user_id");

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_company_id_user_id_fkey" FOREIGN KEY ("company_id", "user_id") REFERENCES "companies"("id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

