import { circle, rect, text, tween } from "./svg.ts";

export type Pt = [number, number];
export const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
export const last = <T>(a: T[]): T => a[a.length - 1];

/** 상태 s 에서 t = 1/n … 1 로 n 걸음 진행한 상태 목록. */
export const go = <S>(s: S, n: number, f: (t: number) => Partial<S>): S[] =>
  tween(n, t => ({ ...s, ...f(t) }));

/** 두 패널의 상태 목록을 같은 길이로 맞춘다. 짧은 쪽은 마지막 상태를 유지한다. */
export function both<A, B>(a: A[], b: B[], ia: A, ib: B): [A, B][] {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => [
    a[Math.min(i, a.length - 1)] ?? ia,
    b[Math.min(i, b.length - 1)] ?? ib,
  ]);
}

/** 반지름 r 의 커밋 점. k 가 1 미만이면 자라는 중이라 글자를 뺀다. */
export const node = (
  x: number,
  y: number,
  label: string,
  cls = "box",
  r = 15,
  k = 1
) =>
  k <= 0.02
    ? ""
    : circle(x, y, r * k, cls) +
      (k >= 1
        ? text(
            x,
            y + 4,
            label,
            cls === "act" || cls === "bluebox" ? "b inv" : "b"
          )
        : "");

export const tagBox = (
  x: number,
  y: number,
  w: number,
  label: string,
  cls = "cmp"
) => rect(x - w / 2, y - 12, w, 24, cls, 6) + text(x, y + 4, label, "b sm");

export const panelBox = (
  x: number,
  y: number,
  w: number,
  h: number,
  title: string
) => rect(x, y, w, h, "panel", 8) + text(x + w / 2, y + 22, title, "h");

export const chip = (c: [number, number, number] | null, cls = "act") =>
  c ? circle(c[0], c[1], c[2], cls) : "";

export const scene = (caption: string, steps: string[], stepMs: number) => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});
