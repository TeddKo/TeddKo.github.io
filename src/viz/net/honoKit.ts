import { arrow, rect, text } from "./svg.ts";

export type Chip = { t: string; s?: string[]; cls?: string };

const chip = (x: number, y: number, w: number, h: number, c: Chip) => {
  const n = 1 + (c.s?.length ?? 0);
  const y0 = y + h / 2 - (n * 16) / 2 + 12;
  let g = rect(x, y, w, h, c.cls ?? "box");
  g += text(x + w / 2, y0, c.t, "b");
  c.s?.forEach(
    (s, i) => (g += text(x + w / 2, y0 + 16 * (i + 1), s, "sm mut"))
  );
  return g;
};

/** 칩을 가로로 균등 배치한다. */
export const row = (
  y: number,
  items: Chip[],
  h = 44,
  x0 = 20,
  W = 640,
  gap = 10
) => {
  const w = (W - gap * (items.length - 1)) / items.length;
  return items.map((c, i) => chip(x0 + i * (w + gap), y, w, h, c)).join("");
};

/** 칩 사이에 화살표를 둔 가로 흐름. */
export const flow = (
  y: number,
  items: Chip[],
  h = 44,
  x0 = 20,
  W = 640,
  gap = 34
) => {
  const w = (W - gap * (items.length - 1)) / items.length;
  return items
    .map((c, i) => {
      const x = x0 + i * (w + gap);
      const a =
        i < items.length - 1
          ? arrow(x + w + 4, y + h / 2, x + w + gap - 4, y + h / 2, "wire hot")
          : "";
      return chip(x, y, w, h, c) + a;
    })
    .join("");
};

export const head = (s: string) => text(20, 22, s, "h", "start");

export const lines = (
  x: number,
  y: number,
  rows: string[],
  cls = "sm",
  dy = 18
) => rows.map((s, i) => text(x, y + dy * i, s, cls, "start")).join("");
