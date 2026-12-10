import { lerp, rect, text, tween, type NetViz, type Scene } from "./svg.ts";

type Chip = { type: string; id: string };
type Cls = "panel" | "off";
type S = {
  list: (Chip | null)[];
  rows: (Chip | null)[];
  hot: number[];
  lc: Cls;
  fly: string;
  note?: string;
  gate?: boolean;
  dead?: number[];
};

const SLOT_Y = [79, 121, 163, 205];
const LIST_X = 80;
const ROW_X = 425;
export const collides = (ids: string[]) => new Set(ids).size < ids.length;
const idTag = (id: string) => (id === "" ? 'id ""' : "id " + id);

const chipBox = (x: number, y: number, c: Chip, cls: string) =>
  rect(x - 60, y - 17, 120, 34, cls, 6) +
  text(x, y - 3, c.type, "sm" + (cls === "off" ? " mut" : "")) +
  text(x, y + 11, idTag(c.id), "sm mono" + (cls === "act" ? " inv" : " mut"));

function draw(head: string, s: S): string {
  let g =
    text(16, 22, head, "h", "start") +
    text(LIST_X, 50, "응답", "b") +
    text(ROW_X, 26, "LazyColumn", "b");
  s.list.forEach((c, i) => {
    if (c)
      g += chipBox(LIST_X, SLOT_Y[i], c, s.dead?.includes(i) ? "off" : "cmp");
  });
  if (s.gate)
    g += rect(215, 34, 60, 200, "soft", 8) + text(245, 50, "필터", "sm mut");
  g += rect(330, 34, 190, 200, s.lc, 8);
  s.rows.forEach((c, i) => {
    const y = SLOT_Y[i] - 17;
    if (!c) {
      if (!s.gate) g += rect(340, y, 170, 34, "soft", 6);
      return;
    }
    const hot = s.hot.includes(i);
    g +=
      rect(340, y, 170, 34, hot ? "act" : "cmp", 6) +
      text(ROW_X, y + 14, c.type, "sm" + (hot ? " inv" : "")) +
      text(
        ROW_X,
        y + 27,
        "key " + (c.id === "" ? '""' : c.id),
        "sm mono b" + (hot ? " inv" : "")
      );
  });
  if (s.note) g += text(595, 130, s.note, "b hot");
  return g + s.fly;
}

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 120,
  caption,
});

const N = 8;
const none = (n: number): null[] => Array(n).fill(null);

/** 응답 목록의 칩들이 LazyColumn 줄로 미끄러져 들어가고, 줄마다 key 가 붙는다. */
function slide(
  head: string,
  items: Chip[],
  opts: { gate?: boolean; unknown?: boolean }
): string[] {
  const keep = opts.unknown
    ? items.map(c => c.type !== "Unknown")
    : items.map(() => true);
  const mk = (
    list: (Chip | null)[],
    rows: (Chip | null)[],
    fly: string,
    extra: Partial<S> = {}
  ) =>
    draw(head, {
      list,
      rows,
      hot: [],
      lc: "panel",
      fly,
      gate: opts.gate,
      ...extra,
    });
  const rowsOf = (): (Chip | null)[] =>
    items.map((c, i) => (keep[i] ? c : null));
  const moving = tween(N, t =>
    mk(
      none(4),
      none(4),
      items
        .map((c, i) => {
          if (keep[i])
            return chipBox(lerp(LIST_X, ROW_X, t), SLOT_Y[i], c, "cmp");
          return chipBox(
            lerp(LIST_X, 205, Math.min(1, t * 1.6)),
            SLOT_Y[i],
            c,
            t > 0.6 ? "off" : "cmp"
          );
        })
        .join(""),
      { dead: [] }
    )
  );
  const failed = collides(items.filter((_, i) => keep[i]).map(c => c.id));
  const dup = items
    .map((c, i) => (keep[i] ? i : -1))
    .filter(i => i >= 0)
    .filter((i, _, a) => a.some(j => j !== i && items[j].id === items[i].id));
  const dead = items.map((_, i) => (keep[i] ? -1 : i)).filter(i => i >= 0);
  const arrived = mk(
    none(4),
    rowsOf(),
    items
      .map((c, i) => (keep[i] ? "" : chipBox(205, SLOT_Y[i], c, "off")))
      .join(""),
    {
      hot: dup,
      lc: failed ? "off" : "panel",
      note: failed ? "예외" : "정상",
      dead,
    }
  );
  return [...moving, arrived];
}

const U: Chip = { type: "Unknown", id: "" };
const A: Chip = { type: "text", id: "t1" };
const B: Chip = { type: "column", id: "c1" };

export const viz: NetViz = {
  title: "LazyColumn 의 key 는 줄마다 달라야 합니다",
  label:
    "응답의 컴포넌트 id 를 LazyColumn 의 key 로 쓸 때 id 가 없는 Unknown 둘이나 같은 id 두 개가 key 충돌 예외를 내고, Unknown 을 먼저 걸러 내면 정상인 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const s1 = slide("id 가 모두 다를 때", [A, B], {});
    const s2 = slide("id 없는 Unknown 둘", [A, B, U, U], {});
    const s3 = slide("Unknown 을 먼저 걸러내면", [A, B, U, U], {
      gate: true,
      unknown: true,
    });
    const D: Chip = { type: "text", id: "t1" };
    const s4 = slide("서버가 같은 id 를 두 번 내리면", [A, D], {});
    return [
      sc(
        "id 가 서로 다르면 key 도 줄마다 달라서 목록이 정상으로 그려집니다.",
        s1
      ),
      sc(
        "id 기본값이 빈 문자열이라 id 없는 Unknown 이 둘만 와도 key 가 겹쳐 예외가 납니다.",
        s2
      ),
      sc(
        "그리지 않을 Unknown 은 목록에 넣기 전에 걸러 내므로 key 충돌이 생기지 않습니다.",
        s3
      ),
      sc(
        "서버가 한 화면에 같은 id 를 두 번 내려줘도 똑같이 겹치므로, id 고유성은 서버 계약이어야 합니다.",
        s4
      ),
    ];
  },
};
