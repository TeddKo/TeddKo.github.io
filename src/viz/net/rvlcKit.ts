import { rect, text } from "./svg.ts";

export const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

export const fade = (s: string, o: number) =>
  o >= 0.99 ? s : o <= 0.02 ? "" : `<g opacity="${o.toFixed(2)}">${s}</g>`;

/** 글자가 가운데 놓인 칩. act, bluebox 는 반전 글자. */
export const chip = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  rx = 6,
  op = 1
) =>
  fade(
    rect(x, y, w, h, cls, rx) +
      text(
        x + w / 2,
        y + h / 2 + 4,
        label,
        /act|bluebox/.test(cls) ? "b inv" : "b"
      ),
    op
  );
