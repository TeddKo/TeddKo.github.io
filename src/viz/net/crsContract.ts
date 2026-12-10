import {
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
} from "./svg.ts";
import { hold, node, sc, type Pt } from "./crsKit.ts";

const CX = 50;
const UX = 430;
const CY = 92;
const CELLS = ["A", "B"];

/** Cart 의 items 에 add 한 뒤 비교 결과와 화면의 칸 수. */
export function cartRun() {
  const cart = { id: 1, items: ["A"] };
  const stored = cart.id;
  const ui = [...cart.items];
  cart.items.push("B");
  return {
    skipped: stored === cart.id,
    data: cart.items.length,
    ui: ui.length,
  };
}

type S = {
  data: number;
  grow: number;
  ui: number;
  dot: Pt | null;
  node: "" | "idle" | "run";
  chips: Pt[];
  skip: boolean;
  ghost: "" | "soft" | "cmp";
  add: boolean;
};
const s = (o: Partial<S> = {}): S => ({
  data: 1,
  grow: 0,
  ui: 0,
  dot: null,
  node: "",
  chips: [],
  skip: false,
  ghost: "",
  add: false,
  ...o,
});

function draw(a: S): string {
  let g =
    rect(30, 50, 240, 120, "panel", 8) +
    text(46, 72, "Cart #1", "b", "start") +
    text(254, 72, "@Immutable", "mono sm mut", "end") +
    rect(UX - 20, 50, 240, 120, a.skip ? "off" : "panel", 8) +
    text(UX - 4, 72, "화면", a.skip ? "b mut" : "b", "start");
  for (let k = 0; k < a.data; k++)
    g +=
      rect(CX + k * 52, CY, 44, 40, "box", 6) +
      text(CX + 22 + k * 52, CY + 25, CELLS[k], "b");
  if (a.grow > 0) {
    const w = 44 * a.grow;
    g += rect(CX + a.data * 52, CY, w, 40, "cmp", 6);
    if (a.grow >= 1)
      g += text(CX + a.data * 52 + 22, CY + 25, CELLS[a.data], "b hot");
  }
  for (let k = 0; k < a.ui; k++)
    g +=
      rect(UX + k * 52, CY, 44, 40, "box", 6) +
      text(UX + 22 + k * 52, CY + 25, CELLS[k], "b");
  if (a.ghost)
    g +=
      rect(UX + 52, CY, 44, 40, a.ghost === "cmp" ? "cmp" : "soft", 6) +
      text(UX + 74, CY + 25, "?", "b hot") +
      text(UX + 74, CY + 62, "불일치", "sm b hot");
  if (a.add) g += text(CX, 150, "items.add(B)", "mono sm hot", "start");
  if (a.node)
    g +=
      a.node === "run"
        ? node(300, 85, 80, 50, "=", "run", "같음")
        : node(300, 85, 80, 50, "비교");
  a.chips.forEach(c => {
    g +=
      rect(c[0] - 14, c[1] - 9, 28, 18, "cmp", 4) +
      text(c[0], c[1] + 4, "#1", "sm b");
  });
  if (a.dot) g += circle(a.dot[0], a.dot[1], 6, "act");
  return g;
}

const mv = (pts: Pt[], n: number) => moveAlong(pts, n, (x, y) => [x, y] as Pt);

export const viz: NetViz = {
  title: "@Immutable 계약을 어기면 화면이 데이터와 달라집니다",
  label:
    "@Immutable 을 붙인 Cart 의 MutableList 에 같은 인스턴스로 항목을 추가하면 인자 비교가 같은 객체로 판단해 화면이 갱신되지 않는 과정",
  W: 680,
  H: 220,
  scenes() {
    const s1 = [
      ...mv(
        [
          [262, CY + 20],
          [UX, CY + 20],
        ],
        8
      ).map(p => draw(s({ dot: p }))),
      ...hold(draw(s({ ui: 1 })), 3),
    ];
    const s2 = [
      ...tween(5, t =>
        draw(
          s({
            ui: 1,
            add: true,
            dot: [lerp(CX + 20, CX + 52 + 22, t), lerp(150, CY + 20, t)],
          })
        )
      ),
      ...tween(4, t => draw(s({ ui: 1, add: true, grow: t }))),
      ...hold(draw(s({ ui: 1, add: true, grow: 1 })), 2),
    ];
    const b = { data: 1, grow: 1, ui: 1 };
    const s3 = [
      ...tween(6, t =>
        draw(
          s({
            ...b,
            node: "idle",
            chips: [
              [lerp(262, 322, t), CY + 20],
              [lerp(404, 358, t), CY + 20],
            ],
          })
        )
      ),
      draw(s({ ...b, node: "run" })),
      draw(s({ ...b, node: "idle" })),
      ...hold(draw(s({ ...b, node: "run" })), 2),
      ...hold(draw(s({ ...b, node: "run", skip: true })), 3),
    ];
    const s4 = [0, 1, 2, 3, 4].map(k =>
      draw(s({ ...b, node: "run", skip: true, ghost: k % 2 ? "cmp" : "soft" }))
    );
    return [
      sc("Cart #1 의 항목 A 가 화면에 그려집니다.", s1, 120),
      sc("같은 Cart #1 안의 목록에 항목 B 를 추가합니다.", s2, 120),
      sc(
        "재구성 때 비교는 지난 값과 같은 객체 #1 이라 같다고 판단합니다.",
        s3,
        120
      ),
      sc(
        "화면 갱신이 건너뛰어져 데이터는 A, B 인데 화면에는 A 만 남습니다.",
        s4,
        400
      ),
    ];
  },
};
