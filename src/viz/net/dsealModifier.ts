import {
  arrow,
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { badge } from "./dsealKit.ts";

export type Mod = "base" | "interface";
export type Rel = "extends" | "implements";
export type Verdict = "wall" | "subtype" | "ok";

/** 라이브러리 바깥 클래스의 관계가 어디서 막히는지. subtype 은 하위 클래스에 modifier 가 없어 막히는 경우. */
export const verdict = (mod: Mod, rel: Rel, tagged: boolean): Verdict =>
  mod === "base"
    ? rel === "implements"
      ? "wall"
      : tagged
        ? "ok"
        : "subtype"
    : rel === "extends"
      ? "wall"
      : "ok";

const STEPS = 100;
const WALL = 246;
const CHIP = { x: 120, y: 106, w: 70 };
const FROM: [number, number] = [157, 106];
const TO: [number, number] = [381, 90];
const T_WALL = 0.36;
const pt = (t: number): [number, number] => [
  lerp(FROM[0], TO[0], t),
  lerp(FROM[1], TO[1], t),
];

type F = {
  mod: Mod;
  chip?: string;
  tag?: string;
  wall?: boolean;
  msg?: string;
  dot?: [number, number];
  dotCls?: string;
  gc?: { cls: string; tag?: boolean };
  down?: [number, number];
  impl?: boolean;
  ok?: boolean;
};

function frame(f: F): string {
  const iface = f.mod === "interface";
  let g =
    rect(250, 30, 400, 190, "panel", 8) +
    text(450, 50, "같은 라이브러리", "h") +
    (f.wall ? rect(WALL, 30, 8, 190, "act", 2) : "") +
    arrow(FROM[0], FROM[1], TO[0], TO[1], "wire faint");
  if (f.gc) g += arrow(CHIP.x, 179, CHIP.x, 119, "wire faint");
  g +=
    rect(385, 62, 130, 32, "box", 6) +
    text(450, 83, iface ? "interface Repository" : "base Vehicle", "sm b");
  if (iface)
    g +=
      rect(385, 140, 130, 30, f.impl ? "bluebox" : "box", 6) +
      text(450, 160, "라이브러리 구현", "sm b" + (f.impl ? " inv" : "")) +
      text(466, 122, "this 호출", "sm mut", "start");
  const cls = f.chip ?? "box";
  g +=
    rect(CHIP.x - CHIP.w / 2, CHIP.y - 11, CHIP.w, 22, cls, 6) +
    text(
      CHIP.x,
      CHIP.y + 4,
      "바깥 클래스",
      "sm b" + (cls === "act" ? " inv" : "")
    );
  if (f.tag) g += rect(95, 66, 50, 20, "cmp", 5) + text(120, 80, f.tag, "sm b");
  if (f.gc) {
    g +=
      rect(CHIP.x - 35, 179, 70, 22, f.gc.cls, 6) +
      text(
        CHIP.x,
        194,
        "손자 클래스",
        "sm b" + (f.gc.cls === "act" ? " inv" : "")
      );
    g += f.gc.tag
      ? rect(165, 179, 50, 22, "cmp", 5) + text(190, 194, "final", "sm b")
      : text(165, 194, "modifier 필요", "sm b hot", "start");
  }
  if (f.msg) g += text(130, 52, f.msg, "sm b hot");
  if (f.dot) g += circle(f.dot[0], f.dot[1], 5, f.dotCls ?? "bluebox");
  if (f.down) g += circle(f.down[0], f.down[1], 5, "bluebox");
  if (f.ok !== undefined) g += badge(556, 38, f.ok);
  return g;
}

const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEPS,
  caption,
});

/** 점이 바깥 클래스에서 대상으로 가다 verdict 가 막는 곳에서 되돌아오는 프레임들. */
function attempt(mod: Mod, rel: Rel, tagged: boolean, base: F): string[] {
  const v = verdict(mod, rel, tagged);
  const end = v === "wall" ? T_WALL : 0.97;
  const out: string[] = [];
  moveAlong([pt(0), pt(end)], 5, (x, y) =>
    out.push(frame({ ...base, dot: [x, y] }))
  );
  if (v === "ok") {
    out.push(frame({ ...base, dot: pt(end), ok: true }));
    return out;
  }
  const hit: F = {
    ...base,
    wall: v === "wall",
    chip: "act",
    msg: v === "wall" ? rel + " 불가" : "modifier 필요",
    dotCls: "act",
  };
  out.push(frame({ ...hit, dot: pt(end) }));
  moveAlong([pt(end), pt(end - 0.22)], 2, (x, y) =>
    out.push(frame({ ...hit, dot: [x, y] }))
  );
  out.push(frame(hit));
  return out;
}

export const viz: NetViz = {
  title: "modifier 가 바깥 클래스의 상속·구현을 막는 자리",
  label:
    "base Vehicle 은 바깥 implements 와 modifier 없는 하위 클래스의 extends 가 막히고 base 가 아래 하위 클래스로 이어지며, interface 는 바깥 extends 가 막혀 this 호출이 라이브러리 구현에 닿는다",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    const B: F = { mod: "base" };

    scenes.push(
      sc(
        attempt("base", "implements", false, B),
        "바깥 클래스의 implements 점이 경계에 닿자마자 튕겨 나옵니다."
      )
    );

    scenes.push(
      sc(
        attempt("base", "extends", false, B),
        "modifier 없는 바깥 클래스의 extends 점은 경계를 지나 base Vehicle 앞에서 튕깁니다."
      )
    );

    scenes.push(
      sc(
        attempt("base", "extends", true, { ...B, tag: "base", chip: "cmp" }),
        "base 가 붙은 바깥 클래스의 extends 점은 base Vehicle 에 닿아 통과합니다."
      )
    );

    const s4: string[] = [];
    const T: F = { ...B, tag: "base", chip: "cmp" };
    moveAlong([TO, FROM], 4, (x, y) =>
      s4.push(frame({ ...T, gc: { cls: "box" }, down: [x, y] }))
    );
    moveAlong([FROM, [CHIP.x, 119], [CHIP.x, 176]], 4, (x, y) =>
      s4.push(frame({ ...T, gc: { cls: "box" }, down: [x, y] }))
    );
    s4.push(frame({ ...T, gc: { cls: "act" } }));
    s4.push(frame({ ...T, gc: { cls: "act" } }));
    s4.push(frame({ ...T, gc: { cls: "cmp", tag: true } }));
    scenes.push(
      sc(
        s4,
        "base 의 점이 하위 클래스를 따라 내려가 손자 클래스에도 modifier 가 붙어야 색이 이어집니다."
      )
    );

    const s5: string[] = [];
    const I: F = { mod: "interface" };
    s5.push(...attempt("interface", "extends", false, I));
    moveAlong(
      [
        [450, 98],
        [450, 136],
      ],
      6,
      (x, y) => s5.push(frame({ ...I, down: [x, y] }))
    );
    s5.push(frame({ ...I, impl: true }));
    scenes.push(
      sc(
        s5,
        "interface 는 바깥 extends 점이 튕기고, this 호출 점은 라이브러리 구현에만 닿습니다."
      )
    );
    return scenes;
  },
};
