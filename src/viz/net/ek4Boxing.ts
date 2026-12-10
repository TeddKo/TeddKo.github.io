import { arrow, lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { at, chip, clamp, frames } from "./ek4Util.ts";

export const HEADER = 12;
export const INT = 4;
export const REF = 4;
const align8 = (n: number) => Math.ceil(n / 8) * 8;
export const OBJ = align8(HEADER + INT);
export const PER_BOXED = REF + OBJ;
export const sizes = (n: number) => ({ prim: n * INT, boxed: n * PER_BOXED });

/** 캐시되는 -128..127 밖의 값. 같은 값 300 도 칸마다 별개의 Integer 객체다. */
const VALUES = [200, 300, 500, 300];
const ONE = 500;
const N = VALUES.length;

/** 장면 바닥글에 그려지는 합계식. */
export const footers = () => ({
  plain: `${INT}B`,
  boxed: `${REF}B + ${OBJ}B = ${PER_BOXED}B`,
  intArray: `${N} × ${INT}B = ${sizes(N).prim}B`,
  boxedArray: `${N} × (${REF}B + ${OBJ}B) = ${sizes(N).boxed}B`,
});
const head = (s: string) => text(340, 24, s, "h");
const foot = (s: string, cls = "b hot") => text(340, 232, s, cls);

/** 기본형 Int: 값이 필드에 그대로 들어간다. */
function plain(t: number): string {
  const y = lerp(50, 122, clamp(t * 1.4));
  return (
    head("프로퍼티 best : Int") +
    rect(270, 100, 140, 44, "cmp") +
    text(340, 164, `필드 ${INT}B`, "sm mut") +
    chip(340, y, ONE, "act", 16) +
    (t >= 1 ? foot(footers().plain) : "")
  );
}

/** Int? : 값은 힙의 Integer 객체로 옮겨 가고 필드는 참조만 든다. */
function nullable(t: number): string {
  const slot = [150, 122] as [number, number];
  const val = [530, 122] as [number, number];
  const u = clamp(t / 0.6);
  const [x, y] = at([slot, [340, 70], val], u);
  const a = clamp((t - 0.6) / 0.4);
  let g =
    head("프로퍼티 best : Int?") +
    rect(90, 100, 120, 44, "cmp") +
    text(150, 90, "필드", "sm mut") +
    rect(400, 100, 120, 44, "panel") +
    rect(520, 100, 40, 44, "panel") +
    text(460, 164, `헤더 ${HEADER}B`, "sm mut") +
    text(540, 164, `값 ${INT}B`, "sm mut");
  if (a > 0) g += arrow(212, 122, lerp(212, 398, a), 122, "wire blue");
  if (t >= 1)
    g +=
      text(150, 164, `참조 ${REF}B`, "sm mut") +
      chip(540, 122, ONE, "act", 16) +
      foot(footers().boxed);
  else g += chip(x, y, ONE, "act", 16);
  return g;
}

/** IntArray: 값이 배열 칸에 바로 채워진다. */
function intArray(t: number): string {
  let g = head("IntArray(4)") + text(340, 80, `칸 ${INT}B`, "sm mut");
  VALUES.forEach((v, i) => {
    const x = 235 + i * 70;
    const u = clamp(t * 4 - i);
    g += rect(x - 30, 100, 60, 44, "cmp");
    if (u >= 1) g += chip(x, 122, v, "act", 15);
    else if (u > 0) g += chip(x, lerp(50, 122, u), v, "act", 15);
  });
  return g + (t >= 1 ? foot(footers().intArray) : "");
}

/** Array<Int>: 칸마다 참조가 있고 값은 칸마다 따로 Integer 객체가 된다. */
function boxedArray(t: number): string {
  let g =
    head("Array<Int>(4)") +
    text(70, 80, `참조 ${REF}B`, "sm mut", "start") +
    text(70, 160, `객체 ${OBJ}B`, "sm mut", "start");
  VALUES.forEach((v, i) => {
    const x = 235 + i * 70;
    const u = clamp(t * 4 - i);
    g += rect(x - 30, 90, 60, 30, "cmp");
    if (u > 0) g += rect(x - 30, 150, 60, 50, "panel");
    if (u > 0)
      g += arrow(x, 122, x, lerp(122, 148, clamp(u * 2 - 1)), "wire blue");
    if (u >= 1) g += chip(x, 175, v, "act", 15);
    else if (u > 0) g += chip(x, lerp(50, 175, clamp(u * 2)), v, "act", 15);
  });
  return g + (t >= 1 ? foot(footers().boxedArray) : "");
}

function compare(t: number): string {
  const px = 10;
  const prim = INT * 14 * t;
  const ref = REF * 14 * t;
  const obj = OBJ * 14 * t;
  return (
    head("원소 하나당") +
    text(150, 98, "IntArray", "b", "end") +
    rect(160, 82, prim, 24, "bluebox", 4) +
    text(150, 168, "Array<Int>", "b", "end") +
    rect(160, 152, ref, 24, "cmp", 4) +
    rect(160 + ref, 152, obj, 24, "act", 4) +
    (t >= 1
      ? text(160 + prim + 10, 99, footers().plain, "b", "start") +
        text(160 + ref + obj + 10, 169, footers().boxed, "b hot", "start") +
        text(px + 330, 214, `${PER_BOXED / INT}배`, "h hot")
      : "")
  );
}

export const viz: NetViz = {
  title: "값을 담는 방식에 따라 메모리가 달라집니다",
  label:
    "Int 와 Int? 의 저장 방식, IntArray 와 Array<Int> 의 원소당 메모리 사용량을 비교하는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const mk = (f: (t: number) => string, caption: string, n = 8): Scene => {
      const steps = frames(n, f);
      return { svg: steps[steps.length - 1], steps, stepMs: 140, caption };
    };
    return [
      mk(
        plain,
        "널 불가 Int 는 기본형 int 라서 값이 필드에 그대로 들어갑니다."
      ),
      mk(
        nullable,
        "Int? 는 null 일 수 있어 값이 Integer 객체로 감싸지고 필드에는 참조만 남습니다."
      ),
      mk(intArray, "IntArray 는 칸마다 기본형 값이 바로 들어갑니다."),
      mk(
        boxedArray,
        "Array<Int> 는 칸마다 참조가 있고 값은 칸마다 따로 Integer 객체가 됩니다.",
        12
      ),
      mk(compare, "두 막대의 길이를 비교합니다."),
    ];
  },
};
