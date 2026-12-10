import { lerp, rect, text } from "./svg.ts";

export type Mode = "act" | "blue" | "off" | "box" | "cmp";

const CLS: Record<Mode, string> = {
  act: "act",
  blue: "bluebox",
  off: "off",
  box: "box",
  cmp: "cmp",
};

/** 불투명도를 줄여 나타나거나 사라지게 하는 그룹. */
export const fade = (o: number, s: string) =>
  o >= 1 ? s : `<g opacity="${Math.max(0, o).toFixed(2)}">${s}</g>`;

/** 이름표가 붙은 칩. act 와 blue 는 흰 글자. */
export const chip = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  mode: Mode = "box",
  mono = false
) =>
  rect(x, y, w, h, CLS[mode], 6) +
  text(
    x + w / 2,
    y + h / 2 + 4,
    label,
    (mode === "act" || mode === "blue"
      ? "inv b sm"
      : mode === "off"
        ? "mut sm"
        : "b sm") + (mono ? " mono" : "")
  );

export type P = [number, number];

export const at = (a: P, b: P, t: number): P => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];
