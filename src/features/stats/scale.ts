/**
 * 件数の軸の目盛り。0 から最大値を覆うまで、1・2・5×10^n の間隔で最大4〜5本。
 * 件数は整数なので、間隔は最小でも 1
 */
export function niceTicks(max: number, maxTicks = 5): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / (maxTicks - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude);
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return ticks;
}
