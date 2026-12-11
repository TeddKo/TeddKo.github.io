import { circle, lerp, rect, text } from "./svg.ts";

export type P = { x: number; y: number };

export const NW = 56;
export const NH = 34;

export const node = (c: P, label: string | number, cls = "box") =>
  rect(c.x - NW / 2, c.y - NH / 2, NW, NH, cls, 6) +
  text(c.x, c.y + 5, label, cls === "off" ? "b mut" : "b");

export const outR = (c: P): P => ({ x: c.x + NW / 2, y: c.y });
export const inL = (c: P): P => ({ x: c.x - NW / 2, y: c.y });

const marker = (cls: string) =>
  "url(#net-ah" +
  (cls.includes("hot") ? "-hot" : cls.includes("blue") ? "-blue" : "") +
  ")";

/** a 에서 b 로 가는 화살표. bend 만큼 중간 제어점을 세로로 밀어 휘게 한다. */
export const link = (a: P, b: P, cls = "wire", bend = 0) =>
  `<path d="M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + bend} ${b.x} ${b.y}" class="${cls}" marker-end="${marker(cls)}" />`;

export const nullBox = (c: P) =>
  rect(c.x - 22, c.y - 13, 44, 26, "off", 6) +
  text(c.x, c.y + 4, "null", "sm mut");

export const nullStub = (a: P) =>
  `<line x1="${a.x}" y1="${a.y}" x2="${a.x + 26}" y2="${a.y}" class="wire" />` +
  text(a.x + 32, a.y + 4, "null", "sm mut", "start");

export const dot = (p: P) => circle(p.x, p.y, 7, "act");

/** 방문 순서 배지: 노드 아래. */
export const badge = (c: P, n: number) =>
  circle(c.x, c.y + 30, 9, "bluebox") + text(c.x, c.y + 34, n, "sm b inv");

export const hop = (c: P, dy = -26): P => ({ x: c.x, y: c.y + dy });

export const chip = (c: P, label: string, cls: string) =>
  rect(c.x - 22, c.y - 9, 44, 18, cls, 9) +
  text(
    c.x,
    c.y + 4,
    label,
    cls === "bluebox" || cls === "act" ? "sm b inv" : "sm b"
  );

export const mixP = (a: P, b: P, t: number): P => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});

/** 점이 path 를 따라 구간마다 per 걸음 이동. draw 는 점 위치와 도착한 꼭짓점 번호를 받는다. */
export function walk<T>(
  path: P[],
  per: number,
  draw: (d: P, reached: number) => T
): T[] {
  const out = [draw(path[0], 0)];
  for (let k = 0; k < path.length - 1; k++)
    for (let i = 1; i <= per; i++)
      out.push(
        draw(mixP(path[k], path[k + 1], i / per), i === per ? k + 1 : k)
      );
  return out;
}

export const frames = <T>(n: number, f: (t: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => f((i + 1) / n));
