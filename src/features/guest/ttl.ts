/** ゲストの寿命。作ってからこの時間がたったら、ログインできなくなり、データも消す */
export const GUEST_TTL_MS = 24 * 60 * 60 * 1000;

export function isGuestExpired(createdAt: Date, now: Date): boolean {
  return now.getTime() - createdAt.getTime() >= GUEST_TTL_MS;
}
