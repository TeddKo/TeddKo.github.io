import {
  circle,
  lerp,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, clamp01 } from "./rvlcKit.ts";

const ry = (i: number) => 58 + i * 42;

type Item = { id: string; y: number; op: number };
type Dot = [number, number] | null;

function listPanel(x: number, title: string, items: Item[], dot: Dot) {
  let g = rect(x, 34, 310, 230, "panel", 8) + text(x + 155, 52, title, "b");
  for (const it of items)
    g += chip(x + 20, it.y, 150, 34, it.id, "box", 6, it.op);
  if (dot) g += circle(dot[0], dot[1], 9, "bluebox");
  return g;
}

const frameKey = (a: Item[], b: Item[], da: Dot, db: Dot) =>
  text(340, 18, "B 항목이 체크(remember 상태)를 가진 목록", "h") +
  listPanel(20, "key 없음", a, da) +
  listPanel(350, "key 있음", b, db) +
  text(256, 289, "remember 상태", "sm mut", "end") +
  circle(270, 285, 7, "bluebox");

/** 가로로 먼저 간 뒤 세로로 가는 이동 경로. */
const route = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  t: number
): Dot =>
  t < 0.45
    ? [lerp(x0, x1, t / 0.45), y0]
    : [x1, lerp(y0, y1, (t - 0.45) / 0.55)];

const old = ["A", "B", "C"];
const grown = ["X", "A", "B", "C"];
const dotXa = 210;
const dotXb = 540;

/** key 가 없으면 상태는 같은 위치의 항목에, 있으면 같은 key 의 항목에 붙는다. */
export const stateOwner = (
  keyed: boolean,
  before: string[],
  after: string[],
  target: string
) => (keyed ? target : after[before.indexOf(target)]);

const before: Item[] = old.map((id, i) => ({ id, y: ry(i), op: 1 }));

/** 맨 위에 X 가 끼어드는 장면. X 는 A 가 내려간 뒤에 나타난다. */
function insert(f: number): Item[] {
  return [
    { id: "X", y: ry(0), op: clamp01((f - 0.8) / 0.2) },
    ...old.map((id, i) => ({ id, y: lerp(ry(i), ry(i + 1), f), op: 1 })),
  ];
}

const dotAt = (keyed: boolean) =>
  ry(grown.indexOf(stateOwner(keyed, old, grown, "B"))) + 17;

type Link = { a: number; b: number; p: number };
type Mark = { side: "old" | "new"; at: number; label: string; op: number };

function diffFrame(
  title: string,
  oldL: string[],
  newL: string[],
  links: Link[],
  marks: Mark[],
  note = ""
) {
  const hot = (side: Mark["side"], i: number) =>
    marks.some(m => m.side === side && m.at === i && m.op > 0);
  let g =
    text(340, 18, title, "h") +
    text(170, 44, "이전 목록", "b") +
    text(500, 44, "새 목록", "b");
  oldL.forEach(
    (id, i) =>
      (g += chip(110, ry(i) - 4, 120, 34, id, hot("old", i) ? "cmp" : "box"))
  );
  newL.forEach(
    (id, i) =>
      (g += chip(440, ry(i) - 4, 120, 34, id, hot("new", i) ? "cmp" : "box"))
  );
  for (const l of links)
    g += line(
      232,
      ry(l.a) + 13,
      lerp(232, 438, l.p),
      lerp(ry(l.a) + 13, ry(l.b) + 13, l.p),
      "wire blue"
    );
  for (const m of marks)
    g += chip(
      m.side === "old" ? 24 : 585,
      ry(m.at) - 4,
      70,
      34,
      m.label,
      "act",
      6,
      m.op
    );
  return g + (note ? text(340, 285, note, "sm blue") : "");
}

export const viz: NetViz = {
  title: "목록이 바뀔 때 항목을 어떻게 이어 붙이는가",
  label:
    "key 가 없으면 remember 상태가 위치에 남고 key 가 있으면 항목을 따라가며, DiffUtil 은 areItemsTheSame 이 같다고 본 항목을 짝지어 삽입과 이동 연산을 만들지만 Compose 는 연산 없이 key 로 항목을 잇고, animateItem 은 이동과 등장 사라짐에 애니메이션을 입히는 과정",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 90,
      caption,
    });
    const dot0 = ry(old.indexOf("B")) + 17;
    const s1 = tween(6, f =>
      frameKey(
        before,
        before,
        route(270, 285, dotXa, dot0, f),
        route(270, 285, dotXb, dot0, f)
      )
    );
    const s2 = tween(7, f =>
      frameKey(
        insert(f),
        insert(f),
        [dotXa, lerp(dot0, dotAt(false), f)],
        [dotXb, lerp(dot0, dotAt(true), f)]
      )
    );
    const s3 = tween(6, f =>
      diffFrame(
        "DiffUtil 계산",
        old,
        grown,
        [0, 1, 2].map(a => ({ a, b: a + 1, p: clamp01(f / 0.7) })),
        [{ side: "new", at: 0, label: "삽입 X", op: clamp01((f - 0.7) / 0.3) }]
      )
    );
    const s4 = tween(10, f => {
      const fade = clamp01((f - 0.55) / 0.15);
      return diffFrame(
        "DiffUtil 계산",
        ["A", "B", "C", "D"],
        ["A", "C", "D", "B"],
        [
          { a: 0, b: 0, p: clamp01(f / 0.4) },
          { a: 2, b: 1, p: clamp01(f / 0.4) },
          { a: 3, b: 2, p: clamp01(f / 0.4) },
          { a: 1, b: 3, p: clamp01((f - 0.55) / 0.35) },
        ],
        f < 0.4
          ? []
          : [
              {
                side: "old",
                at: 1,
                label: "삭제 B",
                op: f < 0.55 ? 1 : 1 - fade,
              },
              {
                side: "new",
                at: 3,
                label: "삽입 B",
                op: f < 0.55 ? 1 : 1 - fade,
              },
              {
                side: "new",
                at: 3,
                label: "이동 B",
                op: clamp01((f - 0.85) / 0.15),
              },
            ]
      );
    });
    const sC = tween(6, f =>
      diffFrame(
        "LazyColumn 새 목록",
        old,
        grown,
        [0, 1, 2].map(a => ({ a, b: a + 1, p: clamp01(f / 0.8) })),
        [],
        "key 가 같은 항목끼리 이어짐"
      )
    );
    const anim = (items: Item[]) =>
      text(340, 18, "LazyColumn + animateItem", "h") +
      rect(190, 34, 300, 250, "panel", 8) +
      items
        .map(it => chip(240, it.y, 200, 34, it.id, "box", 6, it.op))
        .join("");
    const a1 = tween(5, f =>
      anim([
        ...["A", "B", "C"].map((id, i) => ({
          id,
          y: lerp(ry(i), ry(i + 1), f),
          op: 1,
        })),
        { id: "X", y: ry(0), op: clamp01((f - 0.8) / 0.2) },
      ])
    );
    const a2 = tween(3, f =>
      anim([
        { id: "X", y: ry(0), op: 1 },
        { id: "A", y: ry(1), op: 1 },
        { id: "B", y: ry(2), op: 1 },
        { id: "C", y: ry(3), op: 1 - f },
      ])
    );
    return [
      sc(s1, "B 항목이 remember 로 체크 상태를 기억합니다."),
      sc(
        s2,
        "위에 X 가 끼어들면 key 없는 쪽은 상태가 자리에 남아 A 로 옮겨 갑니다."
      ),
      sc(
        s3,
        "DiffUtil 은 areItemsTheSame 이 같다고 본 항목을 짝지어 X 삽입 하나를 갱신 연산으로 남깁니다."
      ),
      sc(
        s4,
        "Myers 알고리즘은 이동을 삭제와 삽입으로 보고, 두 번째 패스에서 B 이동으로 합칩니다."
      ),
      sc(
        sC,
        "Compose 는 갱신 연산 없이 같은 key 의 항목을 이어 주고 새 항목 X 만 남습니다."
      ),
      sc(
        [...a1, ...a2],
        "key 가 있으면 animateItem 이 이동은 슬라이드로, 등장과 사라짐은 페이드로 보여 줍니다."
      ),
    ];
  },
};
