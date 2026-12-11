import { lerp, rect, text, tween, type Scene } from "./svg.ts";
import type { BubbleFrame } from "../sort/bubbleFrames.ts";

/** 여섯 알고리즘이 함께 쓰는 입력. 값이 1~6 이고 모두 다르다. */
export const INPUT6 = [6, 2, 4, 1, 5, 3];
export const W = 680;

export type Role = "idle" | "cmp" | "move" | "pivot" | "sorted" | "dim" | "key";
/** x 는 막대 중심 픽셀, dy 는 기준선에서 아래로 뗀 거리(음수면 위로 든 것). */
export type Bar = { v: number; x: number; dy: number; role: Role };
export type Geo = {
  unit: number;
  base: number;
  barW: number;
  legendY?: number;
};
export const GEO: Geo = { unit: 16, base: 200, barW: 56, legendY: 262 };
/** 멀리 떨어진 칸끼리 바꾸는 알고리즘용. 큰 막대는 가장 긴 막대 위로, 작은 막대는 기준선 아래로 지나가도록 위아래 여유를 둔다. */
export const GEO_FAR: Geo = { unit: 16, base: 246, barW: 56, legendY: 366 };

const CLS: Record<Role, [string, string]> = {
  idle: ["box", "b"],
  cmp: ["cmp", "b"],
  move: ["bluebox", "b inv"],
  pivot: ["box", "b inv"],
  sorted: ["box", "b inv"],
  dim: ["panel", "b mut"],
  key: ["act", "b inv"],
};
const INLINE: Partial<Record<Role, string>> = {
  pivot: "fill:var(--viz-ink);stroke:var(--viz-ink)",
  sorted: "fill:var(--viz-muted);stroke:var(--viz-muted)",
};

/** 역할별 채움. pivot 과 sorted 는 net.css 에 클래스가 없어 --viz-* 변수를 직접 쓴다. */
export function fillOf(
  x: number,
  y: number,
  w: number,
  h: number,
  role: Role,
  rx = 4
) {
  const s = INLINE[role];
  return s
    ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="box" style="${s}" />`
    : rect(x, y, w, h, CLS[role][0], rx);
}
export const numCls = (role: Role) => CLS[role][1];

const rd = (n: number) => Math.round(n * 10) / 10;

/** 들어 올린 막대가 나중에 그려지도록 dy 가 작은(위로 든) 것을 뒤로 보낸다. */
export function drawBars(bars: Bar[], g: Geo = GEO): string {
  return [...bars]
    .sort((a, b) => b.dy - a.dy)
    .map(b => {
      const h = b.v * g.unit;
      return (
        fillOf(rd(b.x - g.barW / 2), rd(g.base + b.dy - h), g.barW, h, b.role) +
        text(rd(b.x), rd(g.base + b.dy - 6), b.v, numCls(b.role))
      );
    })
    .join("");
}

export const legend = (items: [Role, string][], y: number) => {
  const w = items.map(([, s]) => 22 + s.length * 11 + 26);
  let x = (W - (w.reduce((a, b) => a + b, 0) - 26)) / 2;
  return items
    .map(([r, s], i) => {
      const out =
        fillOf(x, y - 10, 16, 12, r, 3) + text(x + 22, y, s, "sm mut", "start");
      x += w[i];
      return out;
    })
    .join("");
};

export const head = (s: string) => text(W / 2, 20, s, "b");

export type Pic = {
  bars: Bar[];
  head: string;
  tags?: [number, string][];
  under?: string;
};

export const slotX = (k: number, n = INPUT6.length, slot = 96) =>
  W / 2 + (k - (n - 1) / 2) * slot;

export const drawPic = (p: Pic, lg: [Role, string][], g: Geo = GEO) =>
  head(p.head) +
  (p.under ?? "") +
  drawBars(p.bars, g) +
  (p.tags ?? []).map(([x, s]) => text(rd(x), 54, s, "sm b")).join("") +
  legend(lg, g.legendY ?? g.base + 34);

export type SF = {
  values: number[];
  roles: ("idle" | "compare" | "swap" | "sorted" | "pivot")[];
  dim: boolean[];
  compares: number;
  swaps: number;
};

export function fromBubble(f: BubbleFrame): SF {
  const roles: SF["roles"] = f.values.map((_, i) =>
    i >= f.sortedFrom ? "sorted" : "idle"
  );
  if (f.active)
    for (const i of f.active) roles[i] = f.kind === "swap" ? "swap" : "compare";
  return {
    values: f.values,
    roles,
    dim: f.values.map(() => false),
    compares: f.compares,
    swaps: f.swaps,
  };
}

const roleOf = (f: SF, i: number): Role =>
  f.roles[i] === "sorted"
    ? "sorted"
    : f.dim[i]
      ? "dim"
      : f.roles[i] === "compare"
        ? "cmp"
        : f.roles[i] === "swap"
          ? "move"
          : f.roles[i] === "pivot"
            ? "pivot"
            : "idle";

export const barsOf = (f: SF): Bar[] =>
  f.values.map((v, k) => ({ v, x: slotX(k), dy: 0, role: roleOf(f, k) }));

/** 교환 중 큰 막대가 드는 높이. 작은 막대는 기준선 아래로 내려가 두 막대의 세로 구간이 겹치지 않는다. */
const UP = 56;

/**
 * 모델 프레임 a..b 를 그림으로 바꾼다. 앞 프레임과 값이 두 칸 달라지면 두 막대가 서로 자리를 바꾸는 이동 프레임을 먼저 넣는다.
 * 큰 막대는 위로, 작은 막대는 기준선 아래로 비켜 가 두 막대가 서로 가리지 않는다.
 */
export function play(
  fs: SF[],
  a: number,
  b: number,
  headOf: (f: SF) => string,
  tagOf: Partial<Record<Role, string>> = {},
  g: Geo = GEO
): Pic[] {
  const out: Pic[] = [];
  for (let k = a; k <= b; k++) {
    const cur = fs[k];
    const prev = fs[k - 1];
    const diff = prev
      ? cur.values.flatMap((v, i) => (v !== prev.values[i] ? [i] : []))
      : [];
    const bars = barsOf(cur);
    const tags = (skip: number[] = []): [number, string][] =>
      bars.flatMap((br, i) =>
        !skip.includes(i) && tagOf[br.role]
          ? [[br.x, tagOf[br.role]!] as [number, string]]
          : []
      );
    if (diff.length === 2) {
      const [p, q] = diff;
      const n = q - p > 2 ? 6 : 4;
      out.push(
        ...tween(n, t => {
          const s = Math.sin(Math.PI * t);
          const bs = bars.map(x => ({ ...x }));
          const hp = bs[p].v * g.unit;
          const hq = bs[q].v * g.unit;
          const far = q - p > 1;
          const up = far ? Math.max(...INPUT6) * g.unit + 20 : UP;
          const down = far
            ? Math.min(hp, hq) + 14
            : Math.max(0, Math.min(hp, hq) + 20 - UP);
          const dyOf = (h: number, other: number) =>
            Math.round((h > other ? -up : down) * s);
          bs[p] = {
            ...bs[p],
            x: lerp(slotX(q), slotX(p), t),
            dy: dyOf(hp, hq),
            role: "move",
          };
          bs[q] = {
            ...bs[q],
            x: lerp(slotX(p), slotX(q), t),
            dy: dyOf(hq, hp),
            role: "move",
          };
          return { bars: bs, head: headOf(cur), tags: tags([p, q]) };
        })
      );
    } else out.push({ bars, head: headOf(cur), tags: tags() });
  }
  return out;
}

/** 하위 프레임 묶음을 한 장면으로. */
export const scene = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  caption,
});

/** 렌더러의 장면 정지 시간(마지막 3.2초, 캡션 40자 초과 2.2초, 그 외 1.6초)을 빼고 한 번 재생이 target 초에 가깝도록 stepMs 를 정한다. */
export function fit(scenes: Scene[], target = 17): Scene[] {
  const hold = scenes.reduce(
    (s, sc, i) =>
      s + (i === scenes.length - 1 ? 3.2 : sc.caption.length > 40 ? 2.2 : 1.6),
    0
  );
  const moving = scenes.reduce((s, sc) => s + (sc.steps?.length ?? 1) - 1, 0);
  const ms = Math.max(
    60,
    Math.min(400, Math.round(((target - hold) * 1000) / (1.5 * moving)))
  );
  return scenes.map(sc => ({ ...sc, stepMs: ms }));
}
