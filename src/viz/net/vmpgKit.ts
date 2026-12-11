import { rect, text } from "./svg.ts";

export type Kind = "box" | "act" | "bluebox" | "cmp" | "off";
export type Chip = {
  x: number;
  y: number;
  w: number;
  label: string | number;
  kind?: Kind;
  tag?: string;
  h?: number;
};

/** 불투명 칩. 이름표(tag)는 칩 위에 작게 붙는다. */
export function chip(c: Chip): string {
  const k = c.kind ?? "box";
  const h = c.h ?? 24;
  const cls =
    "mono sm b" +
    (k === "act" || k === "bluebox" ? " inv" : k === "off" ? " mut" : "");
  return (
    rect(c.x - c.w / 2, c.y - h / 2, c.w, h, k, 6) +
    text(c.x, c.y + 4, c.label, cls) +
    (c.tag ? text(c.x, c.y - h / 2 - 5, c.tag, "sm mut") : "")
  );
}

export const hold = (n: number, s: string): string[] =>
  Array<string>(n).fill(s);

export const hex = (n: number, w: number) =>
  "0x" + n.toString(16).toUpperCase().padStart(w, "0");
