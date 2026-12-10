import { lerp, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { chip, clamp01, fade } from "./rvlcKit.ts";

type H = {
  x: number;
  y: number;
  op: number;
  dead: boolean;
  b?: boolean;
};
type Hs = Record<string, H>;

const vs = (i: number, b = false): H => ({
  x: 40,
  y: 62 + i * 52,
  op: 1,
  dead: false,
  b,
});
const pl = (i: number): H => ({ x: 340, y: 64 + i * 48, op: 1, dead: false });
const trash = (): H => ({ x: 340, y: 202, op: 1, dead: true });

function holder(h: H, label = "ViewHolder"): string {
  return fade(
    rect(h.x, h.y, 230, 40, h.b ? "cmp" : "box", 6) +
      text(h.x + 10, h.y + 25, label, "sm mut", "start") +
      chip(
        h.x + 104,
        h.y + 7,
        116,
        26,
        h.dead ? "해제" : "composition",
        h.dead ? "off" : "bluebox",
        6
      ),
    h.op
  );
}

function frame(hs: Hs, note = "", frameOp = 0): string {
  const body =
    rect(20, 34, 270, 214, "panel", 8) +
    text(155, 52, "RecyclerView", "b") +
    rect(330, 34, 250, 136, "panel", 8) +
    text(455, 52, "RecycledViewPool", "b") +
    text(570, 52, "최대 2", "sm mut", "end") +
    rect(330, 190, 250, 58, "soft", 8) +
    text(600, 224, "폐기", "sm mut", "start");
  const win =
    frameOp > 0
      ? fade(
          rect(
            8 - 14 * (1 - frameOp),
            26 - 14 * (1 - frameOp),
            604,
            230,
            "soft",
            10
          ) +
            text(
              24 - 14 * (1 - frameOp),
              40 - 14 * (1 - frameOp),
              "창",
              "sm mut",
              "start"
            ),
          frameOp
        )
      : "";
  return (
    text(340, 18, note, "h hot") +
    win +
    body +
    Object.values(hs)
      .map(h => holder(h))
      .join("")
  );
}

/** 위치가 바뀌는 홀더를 나중에 그려 정지한 홀더와 라벨을 가리지 않게 한다. */
function mix(a: Hs, b: Hs, f: number): Hs {
  const ids = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  const rows = ids.map(id => {
    const ra = a[id] ?? { ...b[id], op: 0 };
    const rb = b[id] ?? { ...a[id], op: 0 };
    const moves = ra.x !== rb.x || ra.y !== rb.y;
    const h: H = {
      x: lerp(ra.x, rb.x, f),
      y: lerp(ra.y, rb.y, f),
      op: lerp(ra.op, rb.op, f),
      dead: f < 0.5 ? ra.dead : rb.dead,
      b: rb.b,
    };
    return { id, h, moves };
  });
  rows.sort((p, q) => Number(p.moves) - Number(q.moves));
  return Object.fromEntries(rows.map(r => [r.id, r.h]));
}

const T = "RecyclerView 항목의 ComposeView 수명";
const V0: Hs = { h1: vs(0), h2: vs(1), h3: vs(2) };
const V1: Hs = { h1: pl(0), h2: vs(0), h3: vs(1), h4: vs(2, true) };
const V2: Hs = {
  h1: pl(0),
  h2: pl(1),
  h3: vs(0),
  h4: vs(1, true),
  h5: vs(2, true),
};
const V3: Hs = {
  h1: pl(0),
  h2: pl(1),
  h3: trash(),
  h4: vs(0, true),
  h5: vs(1, true),
  h6: vs(2, true),
};
const V4: Hs = Object.fromEntries(
  Object.entries(V3).map(([id, h]) => [id, { ...h, dead: true }])
);

const win = (parentX: number, dead: boolean) =>
  text(340, 18, "일반 View 안의 ComposeView", "h") +
  rect(20, 34, 340, 214, "panel", 8) +
  text(40, 52, "창", "sm mut", "start") +
  rect(parentX, 80, 270, 130, "soft", 8) +
  text(parentX + 135, 100, "일반 View", "b") +
  holder({ x: parentX + 20, y: 130, op: 1, dead }, "ComposeView");

export const viz: NetViz = {
  title: T,
  label:
    "RecyclerView 항목의 ComposeView 는 풀에 들어가도 composition 이 유지되고, 풀이 가득 차 항목이 폐기되거나 RecyclerView 자체가 창에서 분리되면 해제되며, 풀링 컨테이너가 아닌 일반 View 안에서는 창에서 분리될 때 해제되는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 140,
      caption,
    });
    const s1 = tween(4, f => {
      const hs: Hs = {};
      Object.entries(V0).forEach(
        ([id, h], k) => (hs[id] = { ...h, op: clamp01(f * 3 - k * 0.8) })
      );
      return frame(hs);
    });
    const s2 = tween(5, f => frame(mix(V0, V1, f)));
    const s3 = [
      ...tween(2, f => frame(mix(V1, V2, f))),
      ...tween(3, f => frame(mix(V2, V3, f))),
    ];
    const s4 = tween(4, f =>
      frame(mix(V3, V4, clamp01((f - 0.2) / 0.8)), "창에서 분리", 1 - f)
    );
    const s5 = tween(5, f => {
      const x = lerp(50, 400, f);
      return win(x, x >= 360);
    });
    return [
      sc(
        s1,
        "RecyclerView 항목의 ComposeView 는 ViewHolder 안에서 composition 을 가집니다."
      ),
      sc(
        s2,
        "풀링 컨테이너 안이라 풀로 들어가도 composition 은 해제되지 않습니다."
      ),
      sc(
        s3,
        "viewType 이 다른 새 항목은 풀의 ViewHolder 를 못 써서, 풀이 가득 차면 항목이 폐기되고 그 composition 도 해제됩니다."
      ),
      sc(
        s4,
        "RecyclerView 컨테이너 자체가 창에서 분리되면 풀 안의 것까지 해제됩니다."
      ),
      sc(s5, "풀링 컨테이너가 아니면 창에서 분리될 때 해제됩니다."),
    ];
  },
};
