import { lerp, rect, text, tween, type Scene } from "./svg.ts";

/** 장면 하나: draw(t) 를 n 걸음으로 펼친다. 마지막 걸음이 장면 svg 와 같다. */
export const sc = (
  n: number,
  draw: (t: number) => string,
  caption: string,
  stepMs = 100
): Scene => ({ svg: draw(1), steps: tween(n, draw), stepMs, caption });

/** t 가 a~b 구간에서 0~1 로 오른다. */
export const seg = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

export const at = (
  a: [number, number],
  b: [number, number],
  t: number
): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** 이름표 칩. 중심 좌표 기준. */
export const chip = (cx: number, cy: number, label: string, cls = "box") => {
  const w = Math.round(label.length * 6.6 + 14);
  const dark = cls === "act" || cls === "bluebox";
  return (
    rect(cx - w / 2, cy - 11, w, 22, cls, 11) +
    text(cx, cy + 4, label, dark ? "b sm inv" : "b sm")
  );
};

/** 이름표가 있는 노드 상자. */
export const node = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box"
) => rect(x, y, w, h, cls, 6) + text(x + w / 2, y + 17, label, "b");
