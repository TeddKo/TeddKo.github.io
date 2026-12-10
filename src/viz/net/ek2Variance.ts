import {
  circle,
  arrow,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

export type Variance = "out" | "in" | "inv";
type Animal = "Animal" | "Dog" | "Cat";

const sub = (a: Animal, b: Animal) =>
  a === b || (b === "Animal" && (a === "Dog" || a === "Cat"));

/** out 은 같은 방향, in 은 반대 방향으로 하위 타입 관계가 이어지고 무변은 같은 타입만 대입된다. */
export const assignable = (v: Variance, from: Animal, to: Animal) =>
  v === "out" ? sub(from, to) : v === "in" ? sub(to, from) : from === to;

const sc = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs: 150,
  caption,
});

type Pt = [number, number];
const chip = (x: number, y: number, s: string, cls = "box") => {
  const w = s.length > 4 ? 58 : 34;
  return (
    rect(x - w / 2, y - 9, w, 18, cls, 5) +
    text(x, y + 4, s, "sm b" + (cls === "act" ? " inv" : ""))
  );
};
const ref = (x: number, y: number) => circle(x, y, 7, "act");

const legend = () =>
  chip(560, 30, "Dog") +
  arrow(577, 30, 597, 30, "wire") +
  chip(628, 30, "Animal") +
  text(587, 50, "Dog 는 Animal 의 하위", "sm mut");

const SRC = { x: 40, y: 90, w: 150, h: 70 };
const SLOT = { x: 400, y: 90, w: 170, h: 70 };

function box(
  r: { x: number; y: number; w: number; h: number },
  cls: string,
  name: string,
  items: string[],
  itemCls = "box"
) {
  let g =
    rect(r.x, r.y, r.w, r.h, cls) +
    text(r.x + r.w / 2, r.y + 20, name, "mono sm b");
  const n = items.length;
  items.forEach((s, i) => {
    g += chip(r.x + r.w / 2 + (i - (n - 1) / 2) * 40, r.y + 48, s, itemCls);
  });
  return g;
}

const A: Pt = [SRC.x + SRC.w, 125];
const B: Pt = [SLOT.x - 4, 125];
const link = () => line(A[0], 125, SLOT.x, 125, "wire");

function out(): Scene {
  const f = [
    ...moveAlong(
      [A, B],
      4,
      (x, y) =>
        legend() +
        link() +
        box(SRC, "box", "Box<Dog>", ["Dog"]) +
        box(SLOT, "soft", "Box<Animal>", []) +
        ref(x, y)
    ),
    ...moveAlong(
      [
        [115, 138],
        [290, 125],
        [485, 138],
        [635, 100],
      ],
      6,
      (x, y) =>
        legend() +
        link() +
        box(SRC, "box", "Box<Dog>", ["Dog"]) +
        box(SLOT, "cmp", "Box<Animal>", []) +
        chip(x, y, "Dog", "cmp")
    ),
    legend() +
      link() +
      box(SRC, "box", "Box<Dog>", ["Dog"]) +
      box(SLOT, "cmp", "Box<Animal>", []) +
      chip(635, 100, "Dog", "cmp") +
      text(635, 128, "Animal 로 읽음", "sm mut"),
  ];
  return sc(
    f,
    "읽기만 하는 out 은 Box<Dog> 를 Box<Animal> 로 받아도 꺼낸 Dog 가 Animal 이라 안전합니다."
  );
}

function inn(): Scene {
  const sink = (cls: string, items: string[]) =>
    legend() +
    link() +
    box(SRC, "box", "Sink<Animal>", items) +
    box(SLOT, cls, "Sink<Dog>", []);
  const f = [
    ...moveAlong([A, B], 4, (x, y) => sink("soft", []) + ref(x, y)),
    ...moveAlong(
      [
        [635, 100],
        [485, 138],
        [290, 125],
        [115, 138],
      ],
      6,
      (x, y) => sink("cmp", []) + chip(x, y, "Dog", "cmp")
    ),
    sink("cmp", ["Dog"]) + text(115, 178, "Animal 로 받음", "sm mut"),
  ];
  return sc(
    f,
    "받기만 하는 in 은 Sink<Dog> 로 들어온 Dog 를 같은 객체인 Sink<Animal> 이 받아 줍니다."
  );
}

function allowed(): Scene {
  const base = (cat: string, wire: boolean) =>
    legend() +
    text(340, 16, "가정", "b hot") +
    box(SRC, "box", "MutableList<Dog>", ["Dog", "Dog"]) +
    box(SLOT, wire ? "cmp" : "soft", "MutableList<Animal>", []) +
    (wire ? line(SLOT.x, 125, SRC.x + SRC.w, 125, "wire hot") : "") +
    cat;
  const f = [
    ...moveAlong([A, B], 3, (x, y) => base("", false) + ref(x, y)),
    base("", true),
    ...moveAlong(
      [
        [635, 125],
        [485, 125],
        [172, 138],
      ],
      6,
      (x, y) => base(chip(x, y, "Cat", "act"), true)
    ),
    legend() +
      text(340, 16, "가정", "b hot") +
      box(SRC, "box", "MutableList<Dog>", ["Dog", "Dog"]) +
      chip(172, 138, "Cat", "act") +
      box(SLOT, "cmp", "MutableList<Animal>", []) +
      line(SLOT.x, 125, SRC.x + SRC.w, 125, "wire hot") +
      text(115, 182, "Dog 리스트에 Cat", "sm b hot"),
  ];
  return sc(
    f,
    "가정: MutableList<Dog> 를 MutableList<Animal> 로 받으면 Cat 이 Dog 리스트에 들어갑니다."
  );
}

function blocked(): Scene {
  const ok = assignable("inv", "Dog", "Animal");
  const base = (cls: string) =>
    legend() +
    box(SRC, "box", "MutableList<Dog>", ["Dog", "Dog"]) +
    box(SLOT, cls, "MutableList<Animal>", []);
  const stop: Pt = [SLOT.x - 14, 125];
  const f = [
    ...moveAlong([A, stop], 3, (x, y) => base("soft") + ref(x, y)),
    ...moveAlong([stop, A], 3, (x, y) => base(ok ? "cmp" : "off") + ref(x, y)),
    base("off") + text(485, 138, "컴파일 오류", "sm b hot"),
  ];
  return sc(f, "읽고 쓰는 타입은 무변이라 대입 단계에서 컴파일러가 막습니다.");
}

export const viz: NetViz = {
  title: "out 과 in 은 한 방향만 쓰는 타입에서 대입이 가능하다",
  label:
    "out 은 Box<Dog> 를 Box<Animal> 에, in 은 Sink<Animal> 을 Sink<Dog> 에 대입할 수 있고, 읽고 쓰는 MutableList 는 대입하면 Cat 이 섞여 막히는 애니메이션",
  W: 680,
  H: 220,
  scenes(): Scene[] {
    return [out(), inn(), allowed(), blocked()];
  },
};
