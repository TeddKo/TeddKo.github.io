import { path, rect, text, type Scene } from "./svg.ts";

export type St = "idle" | "inval" | "run" | "skip";
const BOX: Record<St, string> = {
  idle: "box",
  inval: "cmp",
  run: "act",
  skip: "off",
};

/** 이름표 박스. tag 는 박스 안 둘째 줄에 들어간다. */
export const node = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  st: St = "idle",
  tag = ""
) =>
  rect(x, y, w, h, BOX[st], 6) +
  text(
    x + w / 2,
    y + h / 2 + (tag ? -3 : 4),
    label,
    st === "run" ? "b inv" : st === "skip" ? "b mut" : "b"
  ) +
  (tag
    ? text(x + w / 2, y + h / 2 + 11, tag, st === "run" ? "sm inv" : "sm mut")
    : "");

export const poly = (pts: [number, number][], cls = "wire") =>
  path("M" + pts.map(p => p.join(" ")).join(" L"), cls);

export const sc = (caption: string, steps: string[], stepMs = 100): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

export const hold = (frame: string, n: number) =>
  Array.from({ length: n }, () => frame);

export type Pt = [number, number];
