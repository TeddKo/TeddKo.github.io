import { arrow, lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { at, chip, dot, head, scene, seg, type Pt } from "./ek3Scene.ts";

/** 멤버는 객체의 실제 타입(런타임), 확장은 변수의 선언 타입(컴파일 시점)으로 고른다. */
export const pick = (
  kind: "member" | "extension",
  declared: string,
  actual: string
) => (kind === "member" ? actual : declared);

const VAR = () =>
  rect(30, 95, 110, 56, "box", 8) +
  text(85, 118, "val a", "b") +
  text(85, 138, "타입 A", "sm b hot");
const OBJ = (dim = false) =>
  rect(280, 120, 150, 56, dim ? "panel" : "box", 8) +
  text(355, 150, "객체", "sm mut") +
  text(355, 168, "실제 타입 B", dim ? "sm mut" : "b");
const CALL = () => chip(85, 35, 70, 26, "a.hi()", "box", "sm b mono");
const FN = (x: number, y: number, label: string, cls = "box", tc = "b") =>
  chip(x, y, 130, 40, label, cls, tc);
const FA: Pt = [585, 70];
const FB: Pt = [585, 190];

/** a 상자 안(이름표 위)에서는 점을 감춘다. */
const adot = (p: Pt) =>
  p[0] > 28 && p[0] < 142 && p[1] > 93 && p[1] < 153 ? "" : dot(p);

const link = (t: number) => {
  const m = seg(t, 0, 0.35);
  const u = seg(t, 0.45, 0.95);
  let g = head("A 변수에 B 객체") + VAR();
  if (m >= 1) g += OBJ();
  else
    g += chip(
      ...at(
        [
          [355, 45],
          [355, 148],
        ],
        m
      ),
      60,
      24,
      "B()",
      "act",
      "sm b inv mono"
    );
  if (u > 0)
    g += arrow(140, 123, lerp(140, 278, u), lerp(123, 128, u), "wire hot");
  return g;
};

const member = (t: number) => {
  const u = seg(t, 0, 0.85);
  return (
    head("멤버였다면") +
    VAR() +
    OBJ() +
    CALL() +
    arrow(140, 123, 278, 128, "wire faint") +
    FN(...FA, "A.hi") +
    FN(...FB, "B.hi", u >= 1 ? "cmp" : "box", u >= 1 ? "b hot" : "b") +
    (u >= 1
      ? text(585, 222, "결과 " + pick("member", "A", "B"), "h hot")
      : adot(
          at(
            [
              [85, 50],
              [85, 123],
              [280, 128],
              [355, 128],
              [520, 190],
            ],
            u
          )
        ))
  );
};

const ext = (t: number) => {
  const u = seg(t, 0, 0.8);
  return (
    head("확장 함수 호출") +
    VAR() +
    OBJ(true) +
    CALL() +
    FN(...FA, "A.hi", u >= 1 ? "cmp" : "box", u >= 1 ? "b hot" : "b") +
    FN(...FB, "B.hi") +
    (u >= 1
      ? text(585, 112, "결과 " + pick("extension", "A", "B"), "h hot")
      : adot(
          at(
            [
              [85, 50],
              [85, 123],
              [520, 70],
            ],
            u
          )
        ))
  );
};

const first = (t: number) => {
  const u = seg(t, 0, 0.8);
  return (
    head("이름이 같을 때") +
    VAR() +
    CALL() +
    FN(...FA, "멤버 hi", u >= 1 ? "cmp" : "box", u >= 1 ? "b hot" : "b") +
    FN(...FB, "확장 hi", u >= 1 ? "off" : "box", u >= 1 ? "sm mut" : "b") +
    (u >= 1
      ? text(585, 112, "멤버가 먼저", "h hot")
      : adot(
          at(
            [
              [85, 50],
              [85, 123],
              [520, 70],
            ],
            u
          )
        ))
  );
};

export const viz: NetViz = {
  title: "확장 함수는 선언 타입으로 정해진다",
  label:
    "A 타입 변수가 B 객체를 가리킬 때 멤버는 실제 타입으로, 확장은 선언 타입으로 호출 대상이 정해지고 멤버가 먼저 선택되는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      scene(
        "변수 a 의 선언 타입은 A 이고 실제로 가리키는 객체는 B 입니다.",
        12,
        link,
        110
      ),
      scene(
        "멤버 함수였다면 호출이 객체를 따라가 실제 타입 B 의 함수를 고릅니다.",
        12,
        member,
        110
      ),
      scene("확장 호출은 변수의 선언 타입 A 의 hi 로 갑니다.", 12, ext, 110),
      scene("이름이 같으면 호출은 멤버 hi 로 갑니다.", 12, first, 110),
    ];
  },
};
