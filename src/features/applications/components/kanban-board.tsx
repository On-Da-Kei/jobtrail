"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardCode,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import Link from "next/link";
import { useId, useOptimistic, useState, useTransition } from "react";
import { moveApplicationAction } from "../actions";
import { groupByStatus } from "../board";
import { PRIORITY_LABELS, STATUSES, STATUS_LABELS, isApplicationStatus, type ApplicationStatus } from "../status";
import { cn } from "@/lib/utils";

/** ボードの1枚のカード。日時などの表示用の文字列はサーバー側で作ってから渡す */
export type BoardCard = {
  id: string;
  status: ApplicationStatus;
  position: string;
  companyName: string;
  priority: number;
  nextInterview: string | null;
};

/**
 * キーボードで動かすとき、左右の矢印キーで隣の列へジャンプする。
 * （標準では1回で 25px しか動かず、隣の列に届くまで何度も押す必要がある）
 */
const columnKeyboardCoordinates: KeyboardCoordinateGetter = (event, { context }) => {
  if (event.code !== KeyboardCode.Right && event.code !== KeyboardCode.Left) return undefined;
  event.preventDefault();

  const current = context.over?.id ?? context.active?.data.current?.status;
  const index = STATUSES.indexOf(current as ApplicationStatus);
  const nextIndex = index + (event.code === KeyboardCode.Right ? 1 : -1);
  const target = STATUSES[nextIndex];
  const rect = target ? context.droppableRects.get(target) : undefined;
  if (!rect) return undefined;

  // 列の左上から少し内側。カードがその列に重なるように置く
  return { x: rect.left + 8, y: rect.top + 48 };
};

export function KanbanBoard({ cards }: { cards: BoardCard[] }) {
  // 動かした瞬間に画面を切り替える（サーバーの応答を待たない）。
  // 保存に成功すれば revalidatePath で届く新しい cards に置き換わり、
  // 失敗すれば transition の終わりに元の cards に戻る（カードが元の列に戻る）
  const [optimisticCards, moveCard] = useOptimistic(
    cards,
    (state, move: { id: string; status: ApplicationStatus }) =>
      state.map((c) => (c.id === move.id ? { ...c, status: move.status } : c)),
  );
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  // dnd-kit は内部のカウンターで aria-describedby の ID を作るため、サーバーとブラウザで番号がずれる。
  // サーバーとブラウザで同じ値になる useId() を渡して、ID を固定する
  const dndId = useId();

  const sensors = useSensors(
    // マウス：8px 動かしてからドラッグ開始。動かさずに押せばリンクとしてクリックできる
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    // タッチ：少し長押ししてからドラッグ開始。すぐに指を動かせば横スクロールになる
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: columnKeyboardCoordinates }),
  );

  const byId = new Map(optimisticCards.map((c) => [c.id, c]));
  const columns = groupByStatus(optimisticCards);
  const activeCard = activeId ? byId.get(activeId) : undefined;

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    const card = byId.get(String(active.id));
    const status = over?.id;
    // 列の外に落とした・同じ列に戻した場合は何もしない（無駄な更新をしない）
    if (!card || !isApplicationStatus(status) || card.status === status) return;

    setError(null);
    startTransition(async () => {
      moveCard({ id: card.id, status });
      const result = await moveApplicationAction(card.id, status);
      if (!result.ok) setError(result.message);
    });
  }

  const label = (id: unknown) => (isApplicationStatus(id) ? STATUS_LABELS[id] : "");
  const cardName = (id: unknown) => {
    const c = byId.get(String(id));
    return c ? `${c.companyName}「${c.position}」` : "カード";
  };
  // スクリーンリーダーで読み上げる文言（日本語化）
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${cardName(active.id)}を持ち上げました。`,
    onDragOver: ({ active, over }) =>
      over ? `${cardName(active.id)}は「${label(over.id)}」の列の上にあります。` : `${cardName(active.id)}はどの列の上にもありません。`,
    onDragEnd: ({ active, over }) =>
      over ? `${cardName(active.id)}を「${label(over.id)}」に置きました。` : `${cardName(active.id)}を元の場所に戻しました。`,
    onDragCancel: ({ active }) => `${cardName(active.id)}の移動を取り消しました。`,
  };

  return (
    <div className="space-y-3">
      <div className="flex min-h-6 items-center gap-3 text-sm">
        {error ? (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        ) : (
          <p className="text-muted-foreground">
            カードをドラッグして選考状況を変えられます（キーボード：スペースで持ち上げ、← → で列を移動）
          </p>
        )}
        {isPending && <span className="text-muted-foreground">保存中…</span>}
      </div>

      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={rectIntersection}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "スペースキーでカードを持ち上げ、左右の矢印キーで列を移動し、もう一度スペースキーで置きます。Esc キーで取り消します。",
          },
        }}
      >
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STATUSES.map((status) => (
            <Column key={status} status={status} cards={columns[status]} />
          ))}
        </div>

        {/* ドラッグ中にカーソルについてくるカード。元のカードは薄く表示して場所を残す */}
        <DragOverlay>{activeCard ? <CardView card={activeCard} overlay /> : null}</DragOverlay>
      </DndContext>
    </div>
  );
}

function Column({ status, cards }: { status: ApplicationStatus; cards: BoardCard[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      aria-label={`${STATUS_LABELS[status]}（${cards.length}件）`}
      className={cn(
        "flex w-64 shrink-0 flex-col gap-2 rounded-lg border bg-muted/40 p-2 transition-colors",
        isOver && "border-primary bg-primary/5",
      )}
    >
      <h2 className="flex items-center justify-between px-1 text-sm font-semibold">
        {STATUS_LABELS[status]}
        <span className="tabular-nums text-muted-foreground">{cards.length}</span>
      </h2>
      {cards.length === 0 ? (
        <p className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">なし</p>
      ) : (
        cards.map((card) => <DraggableCard key={card.id} card={card} />)
      )}
    </section>
  );
}

function DraggableCard({ card }: { card: BoardCard }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: card.id,
    data: { status: card.status },
    // 標準の role="button" のままだと「ボタンの中にリンク」になる（操作要素の入れ子）ので group にする
    attributes: { role: "group", roleDescription: "移動できるカード" },
  });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      aria-label={`${card.companyName} ${card.position}`}
      className={cn(
        "rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isDragging && "opacity-40",
      )}
    >
      <CardView card={card} />
    </div>
  );
}

function CardView({ card, overlay = false }: { card: BoardCard; overlay?: boolean }) {
  return (
    <article
      className={cn(
        "cursor-grab space-y-1 rounded-md border bg-card p-3 text-sm shadow-xs",
        overlay && "cursor-grabbing shadow-lg ring-2 ring-primary/30",
      )}
    >
      {/* 詳細画面と同じく企業名を目立たせ、ポジションはその下に小さく出す */}
      {/* draggable={false}：ブラウザ標準の「リンクのドラッグ」と競合しないように */}
      <Link
        href={`/applications/${card.id}`}
        draggable={false}
        className="block font-medium underline-offset-4 hover:underline"
      >
        {card.companyName}
      </Link>
      <p className="text-xs text-muted-foreground">{card.position}</p>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>優先度：{PRIORITY_LABELS[card.priority] ?? "—"}</span>
      </div>
      {card.nextInterview && <p className="text-xs">次：{card.nextInterview}</p>}
    </article>
  );
}
