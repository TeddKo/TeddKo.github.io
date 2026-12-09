import { arrow, rect, text } from "./svg.ts";

export const head = (s: string) => text(16, 24, s, "h", "start");

/** 왼쪽 정렬 설명 줄. hot 번째 줄만 강조한다. */
export const notes = (y: number, lines: string[], hot = -1) =>
  lines
    .map((s, i) => text(24, y + i * 22, s, i === hot ? "b hot" : "", "start"))
    .join("");

/** 제목 한 줄과 작은 설명 줄들을 가진 박스. */
export const card = (
  x: number,
  y: number,
  w: number,
  h: number,
  cls: string,
  title: string,
  lines: string[] = [],
  titleCls = "b"
) =>
  rect(x, y, w, h, cls, 6) +
  text(x + w / 2, y + 24, title, titleCls) +
  lines.map((s, i) => text(x + w / 2, y + 44 + i * 18, s, "sm mut")).join("");

export type Node = { name: string; sub?: string; cls?: string; tcls?: string };

/** 가로 한 줄 체인. 가운데 정렬하고 사이를 화살표로 잇는다. */
export function chain(
  nodes: Node[],
  y: number,
  bw: number,
  gap: number
): string {
  const total = nodes.length * bw + (nodes.length - 1) * gap;
  const x0 = (680 - total) / 2;
  let g = "";
  nodes.forEach((n, i) => {
    const x = x0 + i * (bw + gap);
    g += card(
      x,
      y,
      bw,
      56,
      n.cls ?? "box",
      n.name,
      n.sub ? [n.sub] : [],
      n.tcls
    );
    if (i < nodes.length - 1) g += arrow(x + bw, y + 28, x + bw + gap, y + 28);
  });
  return g;
}
