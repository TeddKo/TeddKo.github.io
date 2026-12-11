import { arrow, path, rect, text } from "./svg.ts";
import { chip } from "./stqKit.ts";

export const CELL = 38;
export const X0 = 36;
export const cellX = (i: number) => X0 + i * CELL + CELL / 2;

export type CellCls = "box" | "off" | "cmp" | "act";

/** 배열 칸 한 줄. 칸 아래에 인덱스를 작게 붙인다. */
export function row(
  vals: number[],
  y: number,
  cls: (i: number) => CellCls
): string {
  const rects = vals
    .map((_, i) => rect(X0 + i * CELL + 2, y, CELL - 4, 34, cls(i), 5))
    .join("");
  const nums = vals
    .map((v, i) => {
      const c = cls(i);
      const k = c === "act" ? "b inv" : c === "off" ? "mut" : "b";
      return text(cellX(i), y + 22, v, k) + text(cellX(i), y + 50, i, "sm mut");
    })
    .join("");
  return rects + nums;
}

/** 위쪽 표시줄: 이름표 하나와 값 칩. */
export const tag = (
  x: number,
  label: string,
  w: number,
  v: string | number,
  cls = "box"
) =>
  text(x, 34, label, "sm mut", "start") + chip(x + w + 24, 30, v, cls, 48, 26);

/** 아래에서 위로 향하는 포인터. */
export const pointer = (
  x: number,
  tip: number,
  tail: number,
  cls = "wire hot"
) => arrow(x, tail, x, tip, cls);

export const bracket = (xl: number, xr: number, y0: number, y1: number) =>
  path(`M${xl} ${y1}V${y0}H${xr}V${y1}`, "wire hot");
