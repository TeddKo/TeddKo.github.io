import { rect, text, path } from "./svg.ts";

/** 값 칩. 채운 색 클래스에는 반전 글자를 쓴다. */
export const chip = (
  cx: number,
  cy: number,
  label: string | number,
  cls = "box",
  w = 52,
  h = 26
) =>
  rect(cx - w / 2, cy - h / 2, w, h, cls, 5) +
  text(cx, cy + 4, label, /act|bluebox/.test(cls) ? "b inv" : "b");

/** 위가 열린 U 자 통. */
export const ushape = (cx: number, top: number, bottom: number, half: number) =>
  path(`M${cx - half} ${top}V${bottom}H${cx + half}V${top}`, "wire ink");
