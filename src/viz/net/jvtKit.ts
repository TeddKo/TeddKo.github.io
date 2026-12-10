import { lerp, rect, text, type Scene } from "./svg.ts";

export type Pt = [number, number];
export type St = "wait" | "run" | "io" | "end";
export type Place = {
  at: Pt;
  st: St;
  via?: { at: Pt; st: St };
  d?: number;
  bar?: number | ((p: number) => number);
  tag?: string;
  endAt?: number;
};
export type Lay = Record<string, Place>;

export const STEPS = 8;
export const cl = (x: number) => Math.max(0, Math.min(1, x));
export const seg = (p: number, s: number, e: number) => cl((p - s) / (e - s));
export const mv = (a: Pt, b: Pt, u: number): Pt => [
  lerp(a[0], b[0], u),
  lerp(a[1], b[1], u),
];

const CLS = { wait: "box", run: "bluebox", io: "off", end: "off" } as const;

/** 대기=흰색, 실행=파랑, 블로킹·종료=회색. */
export const chip = (x: number, y: number, label: string, st: St = "wait") =>
  rect(x - 17, y - 11, 34, 22, CLS[st], 5) +
  text(x, y + 4, label, st === "run" ? "sm b inv" : "sm b");

export const badge = (x: number, y: number, label: string) =>
  rect(x + 9, y - 19, 26, 13, "cmp", 4) +
  text(x + 22, y - 9, label, "sm b hot");

export const scene = (
  draw: (p: number) => string,
  caption: string,
  stepMs = 120
): Scene => {
  const steps = Array.from({ length: STEPS }, (_, i) => draw((i + 1) / STEPS));
  return { svg: steps[STEPS - 1], steps, stepMs, caption };
};

const val = (v: Place["bar"], p: number) =>
  typeof v === "function" ? v(p) : v;

/** a 배치에서 b 배치로 칩을 옮긴다. 상태 색은 이동 시점에 맞춰 바뀐다. */
export function chips(a: Lay, b: Lay, p: number, spawn: Pt = [0, 0]): string {
  let g = "";
  let rank = 0;
  Object.keys(b)
    .sort()
    .forEach((id, n) => {
      const B = b[id];
      const A = a[id];
      const stA: St = A ? A.st : "wait";
      const moved = !A || A.at[0] !== B.at[0] || A.at[1] !== B.at[1];
      const mount = stA === "wait" && B.st === "run";
      const quick = !A || mount;
      const d = B.d ?? (quick ? 0.1 * rank++ : 0.35 + 0.03 * (n % 4));
      const u = seg(p, d, Math.min(1, d + (quick ? 0.5 : 0.55)));
      if (!A && p < d) return;
      const from = A ? A.at : spawn;
      const via = B.via;
      const [x, y] = via
        ? u < 0.45
          ? mv(from, via.at, u / 0.45)
          : u < 0.6
            ? via.at
            : mv(via.at, B.at, (u - 0.6) / 0.4)
        : mv(from, B.at, u);
      let st: St = B.st;
      if (via) st = u < 0.45 ? stA : u < 0.6 ? via.st : B.st;
      else if (mount) st = u >= 1 ? "run" : "wait";
      else if (stA === "io" && B.st === "run")
        st = !moved
          ? p >= 0.5
            ? "run"
            : "io"
          : p < 0.25
            ? "io"
            : u >= 1
              ? "run"
              : "wait";
      else if (stA !== B.st) st = p < 0.25 ? stA : B.st;
      if (B.endAt !== undefined && p >= B.endAt) st = "end";
      g += chip(x, y, id, st);
      if (st === "io" && B.tag !== "") g += badge(x, y, B.tag ?? "I/O");
      if (st === "end") g += badge(x, y, "종료");
      const bb = val(B.bar, p);
      if (bb !== undefined) {
        const v =
          typeof B.bar === "function"
            ? bb
            : lerp((A ? val(A.bar, 1) : undefined) ?? bb, bb, p);
        g +=
          rect(x - 15, y + 14, 30, 3, "panel", 1) +
          rect(x - 15, y + 14, 30 * v, 3, "act", 1);
      }
    });
  return g;
}
