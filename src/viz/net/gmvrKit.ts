import { circle, line, lerp, rect, text } from "./svg.ts";

export type P = [number, number];
export const R = 16;

/** 두 커밋 사이 선. 양 끝을 원 가장자리에 맞추고 t 만큼만 그린다. */
export function link(a: P, b: P, cls = "wire", t = 1): string {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / d;
  const uy = (b[1] - a[1]) / d;
  const x1 = a[0] + ux * R;
  const y1 = a[1] + uy * R;
  const x2 = lerp(x1, b[0] - ux * R, t);
  const y2 = lerp(y1, b[1] - uy * R, t);
  return line(x1, y1, x2, y2, cls);
}

/** 선 위를 가는 점의 위치. */
export const along = (a: P, b: P, t: number): P => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

/** 불투명 커밋 원. cmp 는 새 커밋, off 는 옛 커밋. */
export function commit(p: P, l: string, cls = "box"): string {
  const hot = cls === "cmp";
  const base =
    cls === "off" ? circle(p[0], p[1], R, "off") : circle(p[0], p[1], R, "box");
  return (
    base +
    (hot ? circle(p[0], p[1], R, "cmp") : "") +
    text(p[0], p[1] + 4, l, "b" + (hot ? " hot" : cls === "off" ? " mut" : ""))
  );
}

/** 이름표 상자 폭. 글자 수로 어림한다. */
export const tagW = (l: string): number =>
  [...l].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 11 : 6.5), 14);

/** 이름표 상자. */
export function tag(x: number, y: number, l: string, cls = "box"): string {
  const w = tagW(l);
  return (
    rect(x - w / 2, y - 10, w, 20, cls, 5) +
    text(
      x,
      y + 4,
      l,
      "sm b" + (cls === "cmp" ? " hot" : cls === "bluebox" ? " inv" : "")
    )
  );
}

export const legendDot = (
  x: number,
  y: number,
  l: string,
  cls: string
): string => circle(x, y, 6, cls) + text(x + 12, y + 4, l, "sm mut", "start");
