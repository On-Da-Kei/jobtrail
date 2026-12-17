// 統計のグラフ部品。サーバーで描く（ブラウザで動く JavaScript は不要）。
// 見た目のルールは dataviz ガイドに合わせている：
// - 棒は 24px 以下、先端だけ 4px 丸め、根元は四角
// - 1系列は1色で凡例なし。数字はすべての棒には付けず、目盛り・ツールチップ・表で補う
// - ホバーは各棒の帯全体を当たり判定にし、<title>（ブラウザ標準のツールチップ）で数字を出す
// - どのグラフにも「表で見る」を付け、色やホバーに頼らなくても数字を読めるようにする
import type { PeriodCount, StageRow } from "../compute";
import { niceTicks } from "../scale";

/** 表で見る（グラフの数字をそのまま表で） */
export function TableView({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">表で見る</summary>
      <table className="mt-2 w-full max-w-xl border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b">
            {head.map((h, i) => (
              <th key={h} scope="col" className={i === 0 ? "py-1 pr-4 font-medium" : "py-1 pr-4 text-right font-medium"}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={String(row[0])} className="border-b last:border-0">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="py-1 pr-4 font-normal">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="py-1 pr-4 text-right tabular-nums">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** 横棒（ファネル用）。各行：名前（＋補足）、棒、先端に件数 */
export function HorizontalBars({ rows }: { rows: { label: string; note?: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}：${r.value}件${r.note ? `（${r.note}）` : ""}`} className="group">
          <div className="mb-1 flex items-baseline gap-2 text-sm">
            <span className="font-medium">{r.label}</span>
            {r.note && <span className="text-xs text-muted-foreground">{r.note}</span>}
          </div>
          <div className="flex items-center gap-2">
            <div
              className="h-5 rounded-r-[4px] bg-[var(--viz-series-1)] transition-opacity group-hover:opacity-80"
              style={{ width: `${(r.value / max) * 85}%`, minWidth: r.value > 0 ? 4 : 0 }}
            />
            <span className="text-sm tabular-nums">{r.value}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

const W = 640;
const H = 200;
const PAD = { top: 16, right: 8, bottom: 28, left: 32 };

/** 根元が四角、先端だけ角を丸めた縦棒のパス */
function columnPath(x: number, y: number, w: number, h: number, r = 4): string {
  const base = y + h;
  const rr = Math.min(r, h, w / 2);
  return `M${x},${base} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${base} Z`;
}

/** 縦棒（月ごと・週ごとの件数）。一番多い期間にだけ数字を付ける */
export function ColumnChart({ data, unit, label }: { data: PeriodCount[]; unit: string; label: string }) {
  const ticks = niceTicks(Math.max(0, ...data.map((d) => d.count)));
  const top = ticks[ticks.length - 1];
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const band = plotW / data.length;
  const barW = Math.min(24, band * 0.6);
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
  const maxCount = Math.max(...data.map((d) => d.count));
  const maxIndex = maxCount > 0 ? data.findIndex((d) => d.count === maxCount) : -1;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full max-w-2xl">
      {/* 目盛り線（細く、控えめに） */}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--viz-axis)" : "var(--viz-grid)"} strokeWidth={1} />
          <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
            {t}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = PAD.left + band * i + band / 2;
        const h = y(0) - y(d.count);
        return (
          <g key={d.key} className="group">
            <title>{`${d.fullLabel}：${d.count}${unit}`}</title>
            {/* 当たり判定は帯全体（細い棒を狙わなくてもホバーできる） */}
            <rect x={PAD.left + band * i} y={PAD.top} width={band} height={plotH} fill="transparent" />
            {d.count > 0 && (
              <path d={columnPath(cx - barW / 2, y(d.count), barW, h)} fill="var(--viz-series-1)" className="transition-opacity group-hover:opacity-80" />
            )}
            {i === maxIndex && (
              <text x={cx} y={y(d.count) - 4} textAnchor="middle" className="fill-foreground text-[11px] font-medium tabular-nums">
                {d.count}
              </text>
            )}
            <text x={cx} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const SEGMENTS = [
  { key: "passed", label: "通過", color: "var(--viz-series-1)" },
  { key: "failed", label: "不通過", color: "var(--viz-series-2)" },
  { key: "pending", label: "結果待ち", color: "var(--viz-muted)" },
] as const;

/** 積み上げ横棒（選考ステップごとの通過・不通過・結果待ち）。凡例つき、先端に合計 */
export function StageStackedBars({ rows }: { rows: StageRow[] }) {
  const max = Math.max(1, ...rows.map((r) => r.passed + r.failed + r.pending));
  return (
    <div className="space-y-3">
      <ul className="flex gap-4 text-xs text-muted-foreground" aria-label="凡例">
        {SEGMENTS.map((s) => (
          <li key={s.key} className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-[2px]" style={{ background: s.color }} aria-hidden />
            {s.label}
          </li>
        ))}
      </ul>
      <ul className="space-y-2">
        {rows.map((r) => {
          const total = r.passed + r.failed + r.pending;
          const parts = SEGMENTS.map((s) => ({ ...s, value: r[s.key] })).filter((p) => p.value > 0);
          return (
            <li key={r.stage} className="grid grid-cols-[8rem_1fr] items-center gap-3 text-sm">
              <span className="truncate" title={r.stage}>
                {r.stage}
              </span>
              <div className="flex items-center gap-2">
                {/* 区切りは枠線ではなく 2px のすき間（gap-0.5）で */}
                <div className="flex h-5 gap-0.5" style={{ width: `${(total / max) * 85}%` }}>
                  {parts.map((p, i) => (
                    <div
                      key={p.key}
                      title={`${r.stage}・${p.label}：${p.value}件`}
                      className={i === parts.length - 1 ? "rounded-r-[4px] transition-opacity hover:opacity-80" : "transition-opacity hover:opacity-80"}
                      style={{ flexGrow: p.value, flexBasis: 0, background: p.color }}
                    />
                  ))}
                </div>
                <span className="tabular-nums">{total}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
