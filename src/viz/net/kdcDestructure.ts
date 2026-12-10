import {
  lerp,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, fly, scene } from "./kdcKit.ts";

/** componentN 은 선언 순서대로 값을 꺼내므로 분해는 이름이 아니라 위치로 짝을 맞춘다. */
export const destructure = (order: string[], values: Record<string, number>) =>
  order.slice(0, 2).map(k => values[k]);

const V = { x: 3, y: 4 };
const R1 = destructure(["x", "y"], V);
const R2 = destructure(["y", "x"], V);

const ROW = [100, 150];
const VX = 560;

type S = {
  y?: [number, number];
  dx?: number;
  vars?: [string, string];
  cls?: string;
  note?: string;
  over?: string;
};
function draw(s: S): string {
  const {
    y = [100, 150],
    dx = 0,
    vars = ["x", "y"],
    cls = "soft",
    note = "",
    over = "",
  } = s;
  let g =
    rect(20, 30, 270, 190, "panel", 8) +
    text(155, 50, "P", "h") +
    text(30, ROW[0] + 4, "component1()", "sm mut mono", "start") +
    text(30, ROW[1] + 4, "component2()", "sm mut mono", "start") +
    line(290, ROW[0], 510, ROW[0], "wire faint") +
    line(290, ROW[1], 510, ROW[1], "wire faint") +
    text(VX, 62, "val (x, y)", "b mono");
  g +=
    chip(205 + dx, y[0], 80, "x = " + V.x) +
    chip(205 - dx, y[1], 80, "y = " + V.y);
  g +=
    chip(VX, ROW[0], 100, vars[0], cls) + chip(VX, ROW[1], 100, vars[1], cls);
  if (note) g += text(155, 208, note, "sm hot");
  return g + over;
}
const num = (p: [number, number], v: number) =>
  chip(p[0], p[1], 34, String(v), "act");

export const viz: NetViz = {
  title: "프로퍼티 선언 순서를 바꾸면 분해 결과가 뒤바뀝니다",
  label:
    "data class P 의 component1, component2 값이 첫째, 둘째 변수로 들어가고, 프로퍼티 선언 순서를 바꾸면 오류 없이 값이 뒤바뀌는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const pass = (
      vals: number[],
      y: [number, number],
      dx: number,
      note: string
    ) => {
      const a = fly([270, ROW[0]], [510, ROW[0]], 5);
      const b = fly([270, ROW[1]], [510, ROW[1]], 5);
      return [
        draw({ y, dx, note }),
        ...a.map((p, i) =>
          draw({ y, dx, note, over: num(p, vals[0]) + num(b[i], vals[1]) })
        ),
      ];
    };
    const s1 = [
      ...pass(R1, [100, 150], 0, ""),
      draw({ vars: ["x = " + R1[0], "y = " + R1[1]], cls: "cmp" }),
    ];
    const swap = tween(6, f => {
      const s = 40 * Math.sin(Math.PI * f);
      return draw({ y: [lerp(100, 150, f), lerp(150, 100, f)], dx: s });
    });
    const s3 = [
      ...pass(R2, [150, 100], 0, "선언 순서 변경"),
      draw({
        y: [150, 100],
        vars: ["x = " + R2[0], "y = " + R2[1]],
        cls: "cmp",
        note: "선언 순서 변경",
      }),
    ];
    const s4 = [true, false, true, false, true, false].map(on =>
      draw({
        y: [150, 100],
        vars: ["x = " + R2[0], "y = " + R2[1]],
        cls: on ? "cmp" : "box",
        note: "컴파일 오류 없음",
      })
    );
    return [
      scene(
        "component1 의 값이 첫째 변수로, component2 의 값이 둘째 변수로 들어갑니다.",
        s1,
        220
      ),
      scene(
        "프로퍼티 선언 순서를 바꾸면 두 값의 자리가 서로 바뀝니다.",
        [...swap, draw({ y: [150, 100], note: "선언 순서 변경" })],
        220
      ),
      scene("같은 분해 코드인데 x 에는 4, y 에는 3 이 들어갑니다.", s3, 220),
      scene("값이 뒤바뀌어도 컴파일 오류 없이 그대로 실행됩니다.", s4, 220),
    ];
  },
};
