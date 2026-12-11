import {
  circle,
  line,
  path,
  rect,
  text,
  lerp,
  tween,
  type Scene,
} from "./svg.ts";

export type P = [number, number];
export type Parts = { lines?: string; nodes?: string; chips?: string };
export type Kind = "c" | "n" | "m" | "bug" | "off";

export const poly = (a: P[], cls = "wire ink") =>
  path("M" + a.map(p => p[0] + " " + p[1]).join(" L"), cls);

/** 꺾은선의 앞쪽 비율 f 만큼만 남긴 점들. */
export function upto(a: P[], f: number): P[] {
  const len = a
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - a[i][0], p[1] - a[i][1]));
  let d = Math.max(0, Math.min(1, f)) * len.reduce((s, v) => s + v, 0);
  const out: P[] = [a[0]];
  for (let k = 0; k < len.length; k++) {
    if (d >= len[k]) {
      out.push(a[k + 1]);
      d -= len[k];
    } else {
      const u = len[k] ? d / len[k] : 1;
      out.push([lerp(a[k][0], a[k + 1][0], u), lerp(a[k][1], a[k + 1][1], u)]);
      break;
    }
  }
  return out;
}

export const tip = (a: P[], f: number): P => {
  const u = upto(a, f);
  return u[u.length - 1];
};

/** 커밋 점. p 는 0 에서 1 로 커지는 등장 진행도. */
export function node(x: number, y: number, kind: Kind = "c", p = 1): string {
  const r = 8 * p;
  if (r < 0.5) return "";
  if (kind === "m") return rect(x - r, y - r, 2 * r, 2 * r, "box", 3);
  const cls = { c: "box", n: "bluebox", bug: "cmp", off: "off", m: "box" }[
    kind
  ];
  return circle(x, y, r, cls);
}

export const token = (x: number, y: number, r = 6) => circle(x, y, r, "act");

/** 브랜치 이름표(ref). 가운데 좌표 기준이고 off 면 지워지는 중의 회색. */
export const refChip = (x: number, y: number, name: string, off = false) => {
  const w =
    [...name].reduce((s, c) => s + (c.charCodeAt(0) > 127 ? 11 : 6.4), 0) + 12;
  return (
    rect(x - w / 2, y - 9, w, 18, off ? "off" : "box", 4) +
    text(x, y + 4, name, off ? "sm mut" : "sm b")
  );
};

/** 태그 이름표. p 가 0 에서 1 로 가며 위에서 내려앉는다. */
export const tagChip = (x: number, y: number, name: string, p = 1) =>
  p <= 0
    ? ""
    : rect(x - 24, y - 36 - 10 * (1 - p), 48, 18, "cmp", 4) +
      text(x, y - 23 - 10 * (1 - p), name, "sm b hot");

export const laneLine = (
  y: number,
  x1: number,
  x2: number,
  cls = "wire faint dash"
) => line(x1, y, x2, y, cls);

export const laneLabel = (y: number, name: string, sub = "", cls = "b") =>
  text(8, y + 4 - (sub ? 6 : 0), name, cls, "start") +
  (sub ? text(8, y + 12, sub, "sm mut", "start") : "");

/** 장면 사이에 남는 요소를 이름으로 들고, 프레임마다 일부만 바꿔 그린다. */
export class Board {
  items = new Map<string, Parts>();
  base: string;
  constructor(base: string) {
    this.base = base;
  }

  render(over: Record<string, Parts | null> = {}): string {
    const m = new Map(this.items);
    for (const [k, v] of Object.entries(over)) v ? m.set(k, v) : m.delete(k);
    const vs = [...m.values()];
    return (
      this.base +
      vs.map(v => v.lines ?? "").join("") +
      vs.map(v => v.nodes ?? "").join("") +
      vs.map(v => v.chips ?? "").join("")
    );
  }

  set(k: string, v: Parts) {
    this.items.set(k, v);
  }

  /** n 프레임을 그리고 마지막 상태를 남긴다. f(1) 이 null 이면 그 요소를 지운다. */
  play(
    n: number,
    f: (p: number, i: number) => Record<string, Parts | null>
  ): string[] {
    const out = tween(n, p => this.render(f(p, Math.round(p * n))));
    for (const [k, v] of Object.entries(f(1, n)))
      v ? this.items.set(k, v) : this.items.delete(k);
    return out;
  }
}

export const sceneOf = (
  caption: string,
  steps: string[],
  stepMs = 60
): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});
