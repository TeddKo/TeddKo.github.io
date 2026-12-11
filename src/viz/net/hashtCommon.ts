import { rect, text } from "./svg.ts";

export const CW = 40;
export const CH = 22;
export type Fill = "box" | "act" | "bluebox" | "cmp" | "off" | "soft";

const solid = (f: Fill) => f === "act" || f === "bluebox";

/** 번호표 칩. 색이 찬 칩은 글자를 반전한다. */
export const chip = (
  x: number,
  y: number,
  label: string | number,
  fill: Fill = "box",
  w = CW
) =>
  rect(x, y, w, CH, fill, 4) +
  text(x + w / 2, y + 15, label, solid(fill) ? "b inv" : "b");

export const faded = (opacity: number, body: string) =>
  opacity >= 1 ? body : `<g opacity="${opacity}">${body}</g>`;

/** 범례. 항목 폭은 글자 수로 잡는다. */
export function legend(x0: number, y: number, items: [Fill, string][]): string {
  let x = x0;
  let g = "";
  for (const [fill, label] of items) {
    g +=
      rect(x, y - 10, 16, 12, fill, 3) +
      text(x + 22, y + 1, label, "sm mut", "start");
    x += 36 + label.length * 11;
  }
  return g;
}
