/**
 * Server Action に届いた ID が「空でない文字列」かを確かめる。
 * Server Action の引数（.bind で渡した ID も）はブラウザから好きな値に書き換えて送れる。
 * { not: "" } のようなオブジェクトが届くと、Prisma の where に条件として入り込み、
 * 「自分のデータすべて」に当てはまってしまうので、DB に問い合わせる前に弾く
 */
export const isId = (v: unknown): v is string => typeof v === "string" && v !== "";
