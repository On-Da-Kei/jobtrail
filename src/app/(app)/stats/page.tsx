import type { Metadata } from "next";
import { Suspense } from "react";
import { ColumnChart, HorizontalBars, StageStackedBars, TableView } from "@/features/stats/components/charts";
import {
  computeFunnel,
  computeSourceStats,
  computeStageStats,
  countByMonth,
  countByWeek,
  rate,
} from "@/features/stats/compute";
import { getStatsSource } from "@/features/stats/queries";
import { requireUser } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "統計 | JobTrail" };

/** 通過率の表示。分母が0なら「—」 */
const percent = (r: number | null) => (r === null ? "—" : `${Math.round(r * 100)}%`);

export default function StatsPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">統計</h1>
        <p className="text-sm text-muted-foreground">
          選考状況と、記録した選考ステップから集計しています。選考ステップを記録するほど正確になります。
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">集計中…</p>}>
        <StatsContent />
      </Suspense>
    </div>
  );
}

async function StatsContent() {
  const user = await requireUser();
  const now = new Date();
  const { apps, completedTaskDates } = await getStatsSource(user.id, now);

  if (apps.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
        まだデータがありません。応募を登録すると、ここに統計が表示されます。
      </p>
    );
  }

  const funnel = computeFunnel(apps);
  const sources = computeSourceStats(apps);
  const stages = computeStageStats(apps.flatMap((a) => a.interviews));
  const months = countByMonth(
    apps.flatMap((a) => (a.appliedAt ? [a.appliedAt] : [])),
    now,
  );
  const weeks = countByWeek(completedTaskDates, now);

  return (
    <div className="space-y-10">
      <Section title="選考の進み具合" note="「内定」は選考状況が内定のもの。辞退した応募は、内定後の辞退かどうか区別できないため含みません。">
        <HorizontalBars
          rows={funnel.map((s) => ({
            label: s.label,
            value: s.count,
            note: s.key === "applied" ? undefined : `前の段階から ${percent(s.rateFromPrev)}`,
          }))}
        />
        <TableView
          caption="選考の進み具合"
          head={["段階", "件数", "前の段階からの通過率"]}
          rows={funnel.map((s) => [s.label, s.count, s.key === "applied" ? "—" : percent(s.rateFromPrev)])}
        />
      </Section>

      <Section title="応募経路ごとの成績">
        {sources.length === 0 ? (
          <Empty>応募済みの応募がまだありません。</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full max-w-2xl border-collapse text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th scope="col" className="py-2 pr-4 font-medium">応募経路</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">応募</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">面接に進んだ</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">内定</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">面接率</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((s) => (
                  <tr key={s.source} className="border-b last:border-0">
                    <th scope="row" className="py-2 pr-4 font-normal">{s.source}</th>
                    <td className="py-2 pr-4 text-right tabular-nums">{s.applied}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{s.interviewed}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{s.offered}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{percent(rate(s.interviewed, s.applied))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="選考ステップごとの結果">
        {stages.length === 0 ? (
          <Empty>選考ステップの記録がまだありません。</Empty>
        ) : (
          <>
            <StageStackedBars rows={stages} />
            <TableView
              caption="選考ステップごとの結果"
              head={["選考ステップ", "通過", "不通過", "結果待ち", "通過率"]}
              rows={stages.map((s) => [s.stage, s.passed, s.failed, s.pending, percent(rate(s.passed, s.passed + s.failed))])}
            />
          </>
        )}
      </Section>

      <Section title="月ごとの応募数" note="応募日を入力した応募を、応募日の月で数えています（直近12か月）。">
        {months.every((m) => m.count === 0) && <Empty>この12か月に応募日を入力した応募はありません。</Empty>}
        <ColumnChart data={months} unit="件" label="月ごとの応募数（直近12か月）" />
        <TableView caption="月ごとの応募数" head={["月", "応募数"]} rows={months.map((m) => [m.fullLabel, m.count])} />
      </Section>

      <Section title="完了したタスク（週ごと）" note="月曜始まりの週で、直近8週を数えています。">
        {weeks.every((w) => w.count === 0) && <Empty>この8週間に完了したタスクはありません。</Empty>}
        <ColumnChart data={weeks} unit="件" label="週ごとの完了タスク数（直近8週）" />
        <TableView caption="週ごとの完了タスク数" head={["週", "完了"]} rows={weeks.map((w) => [w.fullLabel, w.count])} />
      </Section>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}
