import {
  H as _H,
  speed,
  dots,
  head,
  legend,
  scene,
  type Pt,
} from "./rvsCommon.ts";
import { line, moveAlong, rect, text, type NetViz } from "./svg.ts";

const LANE_H = 70;
const TY = [28, 104, 180];
const NAME = ["React", "Vue, Svelte", "Angular, SolidJS"];
const SUB = ["새 값 넣기", "값 직접 변경", "읽을 때 기록"];
const A_X = 210;
const B_X = 262;
const T_X = 520;

type K = "box" | "cmp" | "off";
type Lane = {
  a: K;
  an: number;
  bx: number | null;
  hit: boolean;
  target: "box" | "act";
  wire: "none" | "dash" | "hot";
  tag: string;
};
type St = { lanes: Lane[]; dots: Pt[] };

const lane0 = (): Lane => ({
  a: "box",
  an: 0,
  bx: null,
  hit: false,
  target: "box",
  wire: "none",
  tag: "",
});
const init = (): St => ({
  lanes: [lane0(), { ...lane0(), wire: "dash" }, lane0()],
  dots: [],
});
const put = (s: St, i: number, p: Partial<Lane>, d: Pt[] = []): St => ({
  lanes: s.lanes.map((l, k) => (k === i ? { ...l, ...p } : l)),
  dots: d,
});
const cy = (i: number) => TY[i] + 44;

function draw(s: St, h: string): string {
  let g = head(h);
  s.lanes.forEach((l, i) => {
    const y = cy(i);
    g += rect(10, TY[i], 660, LANE_H, "panel", 8);
    g +=
      text(24, TY[i] + 28, NAME[i], "h", "start") +
      text(24, TY[i] + 46, SUB[i], "sm mut", "start");
    if (l.wire !== "none") {
      const x0 = (i === 0 ? B_X : A_X) + 22;
      g += line(
        x0,
        y,
        T_X,
        y,
        l.wire === "hot" ? "wire hot dash" : "wire dash"
      );
      if (l.wire === "dash")
        g += text((x0 + T_X) / 2, y - 8, "추적 시스템", "sm mut");
    }
    g += rect(
      A_X - 20,
      y - 13,
      40,
      26,
      l.a === "box" && l.hit ? "cmp" : l.a,
      6
    );
    g += text(A_X, y + 4, l.an, l.a === "off" ? "b mut" : "b");
    if (l.bx !== null) {
      g +=
        rect(l.bx - 20, y - 13, 40, 26, "cmp", 6) + text(l.bx, y + 4, 1, "b");
    }
    g += rect(T_X, y - 17, 120, 34, l.target, 6);
    g += text(
      T_X + 60,
      y + 4,
      i === 2 ? "count() 읽는 쪽" : "갱신 대상",
      l.target === "act" ? "b inv" : "b"
    );
    if (l.tag)
      g += text(
        i === 0 ? B_X : A_X,
        TY[i] + 16,
        l.tag,
        l.tag === "값 변경" ? "sm hot" : "sm hot mono"
      );
  });
  return g + dots(s.dots) + legend("run", "hit", "old");
}
const pts = (p: Pt[], n: number) => moveAlong(p, n, (x, y): Pt => [x, y]);

export const viz: NetViz = {
  title: "갱신 대상을 아는 세 가지 방식",
  label:
    "React 는 새 값으로 교체하고 Vue 와 Svelte 는 값을 직접 바꾸며 Angular 와 SolidJS 는 읽는 쪽을 기록해 갱신을 알리는 과정",
  W: 680,
  H: _H,
  scenes() {
    const H1 = "React: 새 값 넣기";
    const s0 = init();
    const a1 = put(s0, 0, { tag: "setCount(1)" });
    const mv = pts(
      [
        [330, cy(0)],
        [B_X, cy(0)],
      ],
      4
    );
    const f1 = [
      draw(s0, H1),
      draw(a1, H1),
      ...mv.map(([x]) => draw(put(a1, 0, { bx: x }), H1)),
    ];
    const b1 = put(a1, 0, { bx: B_X, a: "off" });
    const note = pts(
      [
        [B_X + 24, cy(0)],
        [T_X - 8, cy(0)],
      ],
      6
    );
    f1.push(
      draw(b1, H1),
      ...note.map(p => draw({ ...b1, dots: [p] }, H1)),
      draw(put(b1, 0, { target: "act", wire: "none" }), H1)
    );
    const e1 = put(b1, 0, { target: "act" });

    const H2 = "Vue, Svelte: 값 직접 변경";
    const a2 = put(e1, 1, { tag: "count++" });
    const b2 = put(a2, 1, { an: 1, hit: true, wire: "dash" });
    const note2 = pts(
      [
        [A_X + 24, cy(1)],
        [T_X - 8, cy(1)],
      ],
      8
    );
    const f2 = [
      draw(e1, H2),
      draw(a2, H2),
      draw(put(a2, 1, { an: 1, hit: true }), H2),
      draw(b2, H2),
      ...note2.map(p => draw({ ...b2, dots: [p] }, H2)),
      draw(put(b2, 1, { target: "act" }), H2),
    ];
    const e2 = put(b2, 1, { target: "act" });

    const H3 = "Angular, SolidJS: 읽을 때 기록";
    const read = pts(
      [
        [T_X - 8, cy(2)],
        [A_X + 24, cy(2)],
      ],
      9
    );
    const f3 = [draw(e2, H3), ...read.map(p => draw({ ...e2, dots: [p] }, H3))];
    const r3 = put(e2, 2, { wire: "hot" });
    f3.push(draw(r3, H3));
    const H4 = "Angular, SolidJS: 값 바뀜";
    const a4 = put(r3, 2, { tag: "값 변경", an: 1, hit: true });
    const note4 = pts(
      [
        [A_X + 24, cy(2)],
        [T_X - 8, cy(2)],
      ],
      8
    );
    const f4 = [
      draw(put(r3, 2, { tag: "값 변경" }), H4),
      draw(a4, H4),
      ...note4.map(p => draw({ ...a4, dots: [p] }, H4)),
      draw(put(a4, 2, { target: "act" }), H4),
    ];
    return speed(
      [
        scene(
          f1,
          "React 는 setCount 로 불변 값을 새로 넣어 옛 값을 교체합니다."
        ),
        scene(
          f2,
          "Vue 와 Svelte 는 값을 직접 바꾸면 추적 시스템이 갱신 대상을 압니다."
        ),
        scene(
          f3,
          "Angular 와 SolidJS 는 count() 를 읽는 순간 읽는 쪽이 기록됩니다.",
          90
        ),
        scene(f4, "값이 바뀌면 기록된 읽는 쪽으로 갱신이 전달됩니다."),
      ],
      100
    );
  },
};
