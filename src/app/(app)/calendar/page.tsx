import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EventItem } from "@/features/calendar/components/event-item";
import { buildMonthGrid, groupByDay, monthKey, parseMonth, shiftMonth } from "@/features/calendar/grid";
import { getCalendarEvents } from "@/features/calendar/queries";
import { requireUser } from "@/lib/auth-guard";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "カレンダー | JobTrail" };

const WEEKDAYS = ["月", "火", "水", "木", "金", "土", "日"];
const MAX_IN_CELL = 3; // マスに出す件数。超えた分は「ほか n 件」で開く

export default function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">カレンダー</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <Calendar searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Calendar({ searchParams }: { searchParams: PageProps<"/calendar">["searchParams"] }) {
  const user = await requireUser();
  const now = new Date();
  // URL の ?month= は書き換えられるので、YYYY-MM の形以外は今月として扱う
  const month = parseMonth((await searchParams).month, now);
  const grid = buildMonthGrid(month, now);
  const byDay = groupByDay(await getCalendarEvents(user.id, grid.start, grid.end));
  const daysWithEvents = grid.days.filter((d) => d.inMonth && byDay.has(d.key));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold tabular-nums" aria-live="polite">
          {month.year}年{month.month}月
        </h2>
        <nav aria-label="月の切り替え" className="flex gap-1 text-sm">
          <MonthLink href={`/calendar?month=${monthKey(shiftMonth(month, -1))}`}>← 前の月</MonthLink>
          <MonthLink href="/calendar">今月</MonthLink>
          <MonthLink href={`/calendar?month=${monthKey(shiftMonth(month, 1))}`}>次の月 →</MonthLink>
        </nav>
        <p className="ml-auto flex gap-3 text-xs text-muted-foreground">
          <span className="border-l-2 border-primary pl-1.5">選考ステップ（時刻）</span>
          <span className="border-l-2 border-muted-foreground/40 pl-1.5">タスクの締め切り</span>
        </p>
      </div>

      {/* 広い画面：月曜始まりのマス目 */}
      <div className="hidden md:block">
        <div className="grid grid-cols-7 border-b text-center text-xs text-muted-foreground" aria-hidden>
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>
        <ol className="grid grid-cols-7 border-l">
          {grid.days.map((d) => {
            const events = byDay.get(d.key) ?? [];
            return (
              <li
                key={d.key}
                className={cn("min-h-28 border-r border-b p-1 text-xs", !d.inMonth && "bg-muted/40 text-muted-foreground")}
              >
                <span className="sr-only">{`${Number(d.key.slice(5, 7))}月${d.day}日（${WEEKDAYS[d.weekday]}）`}</span>
                <div
                  aria-hidden
                  className={cn(
                    "mb-1 inline-flex size-6 items-center justify-center rounded-full tabular-nums",
                    d.isToday && "bg-primary font-semibold text-primary-foreground",
                  )}
                >
                  {d.day}
                </div>
                {d.isToday && <span className="sr-only">今日</span>}
                <ul className="space-y-0.5">
                  {events.slice(0, MAX_IN_CELL).map((e) => (
                    <li key={e.id}>
                      <EventItem event={e} now={now} compact />
                    </li>
                  ))}
                </ul>
                {events.length > MAX_IN_CELL && (
                  <details className="mt-0.5">
                    <summary className="cursor-pointer px-1.5 text-muted-foreground hover:text-foreground">
                      ほか {events.length - MAX_IN_CELL} 件
                    </summary>
                    <ul className="space-y-0.5">
                      {events.slice(MAX_IN_CELL).map((e) => (
                        <li key={e.id}>
                          <EventItem event={e} now={now} compact />
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* 狭い画面：予定のある日だけの一覧 */}
      <div className="md:hidden">
        {daysWithEvents.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">この月の予定はありません。</p>
        ) : (
          <ol className="space-y-4">
            {daysWithEvents.map((d) => (
              <li key={d.key}>
                <h3 className={cn("mb-1 text-sm font-medium", d.isToday && "text-primary")}>
                  {month.month}月{d.day}日（{WEEKDAYS[d.weekday]}）{d.isToday && "・今日"}
                </h3>
                <ul className="space-y-1 text-sm">
                  {(byDay.get(d.key) ?? []).map((e) => (
                    <li key={e.id}>
                      <EventItem event={e} now={now} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function MonthLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="rounded-md border px-2.5 py-1 hover:bg-muted">
      {children}
    </Link>
  );
}
