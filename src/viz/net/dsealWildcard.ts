import {
  arrow,
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { badge, glyph, type Kind } from "./dsealKit.ts";

export const WILDCARD = "_";

/** 케이스에 없는 하위 타입. 와일드카드가 있으면 검사가 꺼져 아무것도 보고하지 않는다. */
export const unhandled = (types: Kind[], cases: string[]) =>
  cases.includes(WILDCARD) ? [] : types.filter(t => !cases.includes(t));

/** 완전성 검사 스위치. 와일드카드 케이스가 있으면 꺼진다. */
export const checking = (cases: string[]) => !cases.includes(WILDCARD);

const SX = 350;
const SW = 270;
const SRC: [number, number] = [70, 140];
const STEPS = 120;
const T3: Kind[] = ["Circle", "Square", "Triangle"];
const T4: Kind[] = [...T3, "Pentagon"];

type Slot = { name: string; chips: Kind[]; miss?: boolean };
type F = {
  slots: Slot[];
  types: Kind[];
  on?: number;
  src?: { k: Kind; r?: number };
  mv?: { k: Kind; x: number; y: number };
  verdict?: boolean;
};

const rows = (n: number) => (n === 3 ? [85, 140, 195] : [78, 118, 158, 198]);

const dest = (n: number, row: number, k: number): [number, number] => [
  SX + 18 + k * 24,
  rows(n)[row],
];

function frame(f: F): string {
  const n = f.slots.length;
  const ys = rows(n);
  const h = n === 3 ? 34 : 30;
  const names = f.slots.filter(s => !s.miss).map(s => s.name);
  const on = f.on ?? (checking(names) ? 1 : 0);
  let g =
    text(70, 52, "Shape 하위 타입", "h") +
    text(346, 52, "switch", "h", "start") +
    rect(330, 30, 310, 190, "panel", 8);
  ys.forEach(c => (g += arrow(100, 140, 348, c, "wire faint")));
  f.slots.forEach((s, i) => {
    const c = ys[i];
    g += rect(
      SX,
      c - h / 2,
      SW,
      h,
      s.miss ? "off" : s.chips.length ? "cmp" : "box",
      6
    );
    s.chips.forEach((k, j) => (g += glyph(k, dest(n, i, j)[0], c)));
    g += s.miss
      ? text(SX + 28, c + 4, "(케이스 없음)", "mut", "start")
      : text(
          SX + 74,
          c + 4,
          s.name === WILDCARD ? "_ (나머지 전부)" : s.name,
          "b",
          "start"
        );
  });
  if (f.src) {
    g += glyph(f.src.k, SRC[0], SRC[1], f.src.r ?? 9);
    g += text(SRC[0], SRC[1] + 30, f.src.k, "b");
  }
  if (f.mv) g += glyph(f.mv.k, f.mv.x, f.mv.y);
  g +=
    text(70, 203, "완전성 검사", "sm mut") +
    rect(45, 210, 50, 20, on > 0.5 ? "bluebox" : "off", 10) +
    circle(lerp(56, 84, on), 220, 7, "box") +
    text(104, 224, on > 0.5 ? "ON" : "OFF", "sm b", "start");
  if (f.verdict) g += badge(540, 38, unhandled(f.types, names).length === 0);
  return g;
}

const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEPS,
  caption,
});

const slot = (name: string, chips: Kind[] = [], miss = false): Slot => ({
  name,
  chips,
  miss,
});

const fly = (n: number, row: number, k: number): [number, number][] => [
  SRC,
  [330, rows(n)[row]],
  dest(n, row, k),
];

export const viz: NetViz = {
  title: "와일드카드 케이스가 완전성 검사에 하는 일",
  label:
    "switch 에서 Triangle 케이스를 _ 로 바꾸면 완전성 검사가 꺼지고 Triangle 과 새 하위 타입 Pentagon 이 _ 로 들어가며, 하위 타입을 모두 나열하면 Pentagon 케이스가 없어 컴파일 오류가 난다",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    const cs: Kind[][] = [["Circle"], ["Square"]];
    const base = (last: Slot): Slot[] => [
      slot("Circle", cs[0]),
      slot("Square", cs[1]),
      last,
    ];

    const s1: string[] = [];
    s1.push(frame({ slots: base(slot("Triangle")), types: T3 }));
    tween(3, t =>
      s1.push(
        frame({
          slots: base(slot(t < 0.5 ? "Triangle" : WILDCARD)),
          types: T3,
          on: 1 - t,
        })
      )
    );
    const pre = base(slot(WILDCARD));
    moveAlong(fly(3, 2, 0), 5, (x, y) =>
      s1.push(frame({ slots: pre, types: T3, mv: { k: "Triangle", x, y } }))
    );
    const post = base(slot(WILDCARD, ["Triangle"]));
    s1.push(frame({ slots: post, types: T3, verdict: true }));
    scenes.push(
      sc(
        s1,
        "Triangle 칸이 _ 로 바뀌는 순간 검사 스위치가 꺼지고, Triangle 칩이 _ 칸으로 들어갑니다."
      )
    );

    const s2: string[] = [];
    tween(3, t =>
      s2.push(
        frame({ slots: post, types: T4, src: { k: "Pentagon", r: 2 + 7 * t } })
      )
    );
    moveAlong(fly(3, 2, 1), 5, (x, y) =>
      s2.push(frame({ slots: post, types: T4, mv: { k: "Pentagon", x, y } }))
    );
    s2.push(
      frame({
        slots: base(slot(WILDCARD, ["Triangle", "Pentagon"])),
        types: T4,
        verdict: true,
      })
    );
    scenes.push(
      sc(
        s2,
        "새 하위 타입 Pentagon 이 _ 칸으로 들어가고 오류 표시는 나오지 않습니다."
      )
    );

    const s3: string[] = [];
    const four = (pent: Slot): Slot[] => [
      slot("Circle", cs[0]),
      slot("Square", cs[1]),
      slot("Triangle", ["Triangle"]),
      pent,
    ];
    const open = four(slot("Pentagon"));
    const miss = four(slot("Pentagon", [], true));
    tween(3, t =>
      s3.push(
        frame({ slots: open, types: T4, src: { k: "Pentagon", r: 2 + 7 * t } })
      )
    );
    s3.push(
      frame({ slots: miss, types: T4, src: { k: "Pentagon" }, verdict: true })
    );
    moveAlong([SRC, [300, rows(4)[3]], [322, rows(4)[3]]], 4, (x, y) =>
      s3.push(
        frame({
          slots: miss,
          types: T4,
          mv: { k: "Pentagon", x, y },
          verdict: true,
        })
      )
    );
    [296, 322, 298].forEach(x =>
      s3.push(
        frame({
          slots: miss,
          types: T4,
          mv: { k: "Pentagon", x, y: rows(4)[3] },
          verdict: true,
        })
      )
    );
    scenes.push(
      sc(
        s3,
        "하위 타입을 모두 나열한 switch 에서는 Pentagon 케이스가 비어 있어 오류가 뜨고 칩이 튕깁니다."
      )
    );

    const s4: string[] = [];
    s4.push(frame({ slots: open, types: T4, src: { k: "Pentagon" } }));
    moveAlong(fly(4, 3, 0), 5, (x, y) =>
      s4.push(frame({ slots: open, types: T4, mv: { k: "Pentagon", x, y } }))
    );
    s4.push(
      frame({
        slots: four(slot("Pentagon", ["Pentagon"])),
        types: T4,
        verdict: true,
      })
    );
    scenes.push(
      sc(
        s4,
        "Pentagon 케이스를 하나 더 적으면 칩이 들어가고 검사는 켜진 채 통과합니다."
      )
    );
    return scenes;
  },
};
