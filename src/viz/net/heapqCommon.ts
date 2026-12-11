import { circle, lerp, line, rect, text, tween } from "./svg.ts";

export type Pt = [number, number];
export type Arr = (number | null)[];
export type Item = { v: number; t: Pt; a: Pt | null; cls: string };

export const W = 680;
export const H = 300;
export const PRE = 2;
export const SW = 7;
const AX = 140;
const AY = 252;

const FINAL = new Set([0, 1, 3, 6, 7, 8]);
/** 숫자 뒤 조사: 받침 있으면 a, 없으면 b (일·삼·육·칠·팔·영·십 은 받침). */
export const jo = (n: number, a: string, b: string) =>
  FINAL.has(n % 10) ? a : b;

export const level = (i: number) => Math.floor(Math.log2(i + 1));
export const treePos = (i: number): Pt => {
  const L = level(i);
  return [20 + (i + 1 - 2 ** L + 0.5) * (640 / 2 ** L), 50 + L * 48];
};
export const arrPos = (i: number): Pt => [AX + i * 50 + 23, AY];
export const at = (i: number, v: number, cls = "box"): Item => ({
  v,
  t: treePos(i),
  a: arrPos(i),
  cls,
});
export const itemsOf = (a: Arr, cls: Record<number, string> = {}): Item[] =>
  a.flatMap((v, i) => (v === null ? [] : [at(i, v, cls[i] ?? "box")]));
export const size = (a: Arr) => a.filter(v => v !== null).length;

export const glide = (
  p: Item,
  q: Item,
  f: number,
  bump = 0,
  cls = q.cls,
  abump = bump
): Item => {
  const s = Math.sin(Math.PI * f) * bump;
  const sa = Math.sin(Math.PI * f) * abump;
  return {
    v: p.v,
    cls,
    t: [lerp(p.t[0], q.t[0], f) + s, lerp(p.t[1], q.t[1], f)],
    a:
      p.a && q.a
        ? [lerp(p.a[0], q.a[0], f), lerp(p.a[1], q.a[1], f) + sa]
        : q.a,
  };
};

export type Opts = { hot?: number[]; ghost?: number[]; band?: number };

const face = (cls: string) =>
  cls === "act" || cls === "bluebox" ? "b inv" : cls === "off" ? "b mut" : "b";

/** 선 → 빈 칸 → 칩(강조 칩이 위) → extra(점·이름표) 순서. len 은 살아 있는 칸 수. */
export function view(
  items: Item[],
  len: number,
  o: Opts = {},
  extra = ""
): string {
  let g = "";
  if (o.band !== undefined)
    g += rect(8, 50 + o.band * 48 - 24, 664, 48, "cmp", 8);
  const hot = o.hot ?? [];
  for (const h of [false, true])
    for (let i = 1; i < len; i++) {
      if (hot.includes(i) !== h) continue;
      const [x1, y1] = treePos((i - 1) >> 1);
      const [x2, y2] = treePos(i);
      g += line(x1, y1, x2, y2, h ? "wire hot" : "wire");
    }
  for (const i of o.ghost ?? [])
    g += circle(treePos(i)[0], treePos(i)[1], 16, "soft");
  for (let i = 0; i < 8; i++) {
    g += rect(AX + i * 50, AY - 14, 46, 28, i < len ? "panel" : "soft", 4);
    g += text(AX + i * 50 + 23, AY + 32, i, "sm mut");
  }
  const sorted = [...items].sort(
    (p, q) => Number(p.cls !== "box") - Number(q.cls !== "box")
  );
  for (const it of sorted) {
    g += circle(it.t[0], it.t[1], 16, "box");
    if (it.cls !== "box") g += circle(it.t[0], it.t[1], 16, it.cls);
    g += text(it.t[0], it.t[1] + 4, it.v, face(it.cls));
    if (it.a) {
      g += rect(it.a[0] - 23, it.a[1] - 14, 46, 28, "box", 4);
      if (it.cls !== "box")
        g += rect(it.a[0] - 23, it.a[1] - 14, 46, 28, it.cls, 4);
      g += text(it.a[0], it.a[1] + 4, it.v, face(it.cls));
    }
  }
  return g + extra;
}

/** 두 칩이 서로 자리를 바꾸는 n 프레임. 앞 칩(i)은 act, 뒤 칩(j)은 cmp 에서 box 로 돌아온다. */
export function swapSteps(
  a: Arr,
  i: number,
  j: number,
  n: number,
  len: number,
  extra: (f: number, mover: Item) => string = () => "",
  o: Opts = {},
  rc: Record<number, string> = {}
): string[] {
  const rest = a.map((v, k) => (k === i || k === j ? null : v));
  return tween(n, f => {
    const m = glide(at(i, a[i]!), at(j, a[i]!), f, -12, "act", -30);
    const other = glide(
      at(j, a[j]!),
      at(i, a[j]!),
      f,
      12,
      f < 1 ? "cmp" : "box",
      -60
    );
    return view([...itemsOf(rest, rc), m, other], len, o, extra(f, m));
  });
}

/** 점이 from → to 로 이동. 끝점은 칩 중심이 아니라 가장자리(반지름 18). */
export const dot = (p: Pt, q: Pt, f: number) => {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const k = 18 / d;
  const s: Pt = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  const e: Pt = [lerp(p[0], q[0], 1 - k), lerp(p[1], q[1], 1 - k)];
  return circle(lerp(s[0], e[0], f), lerp(s[1], e[1], f), 5, "act");
};
