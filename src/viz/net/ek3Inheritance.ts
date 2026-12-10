import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";
import { at, chip, dot, head, scene, seg, type Pt } from "./ek3Scene.ts";

export const BASE = ["로깅", "권한", "분석"];
/** 화면별로 실제 쓰는 기능의 BASE 인덱스. */
export const NEED = [1, 2];

const BX = [280, 340, 400];
const BY = 84;
const KID = [180, 500];
const KY = 205;
const kidSlot = (k: number, i: number): Pt => [KID[k] + (i - 1) * 65, KY];

const baseBox = (label: string, tint: number[] = []) => {
  let g = rect(230, 30, 220, 80, "box", 8) + text(340, 50, label, "h");
  BASE.forEach(
    (b, i) =>
      (g += chip(
        BX[i],
        BY,
        60,
        24,
        b,
        tint.includes(i) ? "act" : "box",
        tint.includes(i) ? "sm b inv" : "sm b"
      ))
  );
  return g;
};
const kidBox = (k: number, title: string, note: string) =>
  rect(KID[k] - 110, 170, 220, 80, "box", 8) +
  text(KID[k], 240, title, "h") +
  text(KID[k], 268, note, "sm mut");

const tree = (h: string) =>
  head(h) +
  arrow(180, 170, 300, 112, "wire") +
  arrow(500, 170, 380, 112, "wire");

const inherit = (t: number) => {
  const sort = t > 0.75;
  let g =
    tree("상속") +
    baseBox("BaseActivity") +
    kidBox(0, "ScreenA", "권한만 필요") +
    kidBox(1, "ScreenB", "분석만 필요");
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 3; i++) {
      const used = NEED[k] === i;
      const cls = !sort ? "box" : used ? "cmp" : "off";
      const tc = !sort ? "sm b" : used ? "sm b hot" : "sm mut";
      const fly = seg(t, i * 0.1, 0.5 + i * 0.1);
      const p = fly < 1 ? at([[BX[i], BY], kidSlot(k, i)], fly) : kidSlot(k, i);
      g += chip(p[0], p[1], 60, 24, BASE[i], cls, tc);
    }
  return g;
};

const ripple = (t: number) => {
  const hit = seg(t, 0, 0.25);
  const go = seg(t, 0.3, 0.8);
  let g =
    tree("부모 구현 변경") +
    baseBox("BaseActivity", hit > 0.5 ? [1] : []) +
    kidBox(0, "ScreenA", "권한만 필요") +
    kidBox(1, "ScreenB", "분석만 필요");
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 3; i++) {
      const used = NEED[k] === i;
      const changed = i === 1 && go >= 1;
      g += chip(
        ...kidSlot(k, i),
        60,
        24,
        BASE[i],
        changed ? "act" : used ? "cmp" : "off",
        changed ? "sm b inv" : used ? "sm b hot" : "sm mut"
      );
    }
  if (go > 0 && go < 1)
    for (let k = 0; k < 2; k++) g += dot(at([[BX[1], BY], kidSlot(k, 1)], go));
  return g;
};

const POOL = [250, 340, 430];
export const HAS = NEED.map(i => [i]);

const compose = (t: number) => {
  const fly = seg(t, 0, 0.8);
  let g =
    head("합성") +
    rect(200, 35, 280, 70, "panel", 8) +
    text(340, 52, "객체", "sm mut");
  POOL.forEach(
    (x, i) => (g += chip(x, 80, 60, 24, BASE[i], "bluebox", "sm b inv"))
  );
  g +=
    kidBox(0, "ScreenA", "필요한 객체만 보관") +
    kidBox(1, "ScreenB", "필요한 객체만 보관");
  for (let k = 0; k < 2; k++)
    HAS[k].forEach(src => {
      const dest: Pt = [KID[k], KY];
      const p = fly < 1 ? at([[POOL[src], 80], dest], fly) : dest;
      g += chip(
        p[0],
        p[1],
        60,
        24,
        BASE[src],
        fly < 1 ? "bluebox" : "cmp",
        fly < 1 ? "sm b inv" : "sm b hot"
      );
    });
  return g;
};

const REPO: Pt = [180, 170];
const delegate = (t: number) => {
  const out = seg(t, 0, 0.5);
  const hit = seg(t, 0.5, 0.6);
  const back = seg(t, 0.6, 1);
  const way: Pt[] = [[75, 134], REPO, [230, KY]];
  let g =
    head("Cache by cache") +
    chip(60, 120, 60, 28, "호출자") +
    rect(70, 170, 220, 80, "box", 8) +
    text(180, 240, "Repo : Cache", "h") +
    chip(130, KY, 60, 24, "logger", "box", "sm b") +
    chip(
      230,
      KY,
      60,
      24,
      "cache",
      hit > 0 && back < 1 ? "cmp" : "box",
      "sm b"
    ) +
    text(180, 268, "get 호출을 내부 객체에 넘김", "sm mut");
  if (out < 1) g += dot(at(way, out), "bluebox");
  else if (back > 0 && back < 1) g += dot(at([...way].reverse(), back), "act");
  return g;
};

export const viz: NetViz = {
  title: "상속과 합성",
  label:
    "상속은 부모 멤버를 전부 물려받고 부모 변경이 자식에 전해지는 반면 합성은 필요한 객체만 보관하고 위임하는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [
      scene(
        "BaseActivity 의 멤버가 전부 내려와 ScreenA 는 권한만, ScreenB 는 분석만 쓰고 나머지는 군더더기가 됩니다.",
        12,
        inherit,
        110
      ),
      scene(
        "부모의 권한 구현이 바뀌면 물려받은 두 화면의 동작도 함께 달라집니다.",
        14,
        ripple,
        110
      ),
      scene(
        "각 화면은 쓰는 객체 하나만 가져와 서로 영향이 없습니다.",
        12,
        compose,
        110
      ),
      scene(
        "Cache 를 구현한 Repo 는 get 호출을 내부 cache 객체에 위임해 처리합니다.",
        12,
        delegate,
        110
      ),
    ];
  },
};
