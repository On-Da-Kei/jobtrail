// ページを自動的に <Suspense> で囲む。各ページはログイン確認（cookie の読み込み）を
// するので、その間はこの表示を出す
export default function Loading() {
  return <p className="text-sm text-muted-foreground">読み込み中…</p>;
}
