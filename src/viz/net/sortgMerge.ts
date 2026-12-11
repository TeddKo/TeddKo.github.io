import { mergeFrames } from "../sort/mergeFrames.ts";
import { lerp, rect, tween, type NetViz, type Scene } from "./svg.ts";
import {
  INPUT6,
  W,
  drawPic,
  fit,
  scene,
  type Bar,
  type Geo,
  type Pic,
  type Role,
} from "./sortgKit.ts";

export const frames = () => mergeFrames(INPUT6);
const G: Geo = { unit: 16, base: 132, barW: 52, legendY: 278 };
const DY = 112;
const SLOT = 84;
const LG: [Role, string][] = [
  ["cmp", "비교"],
  ["move", "이동"],
  ["sorted", "확정"],
];

export type Pick = { v: number; fromLeft: boolean; compare: boolean };
export type Merge = {
  lo: number;
  hi: number;
  left: number[];
  right: number[];
  picks: Pick[];
  level: number;
};

/** 모델 프레임에서 병합마다 두 구간과 '결과 칸에 기록된 값' 순서를 읽는다. 기록 직전 프레임에 비교가 있었으면 compare. */
export function merges(): Merge[] {
  const fs = frames();
  const out: Merge[] = [];
  let seen = false;
  fs.slice(0, -1).forEach(f => {
    if (f.roles.every(r => r === "idle")) {
      const lo = f.dim.indexOf(false);
      const hi = f.dim.lastIndexOf(false);
      const mid = lo + ((hi - lo + 1) >> 1) - 1;
      const inner = out.filter(m => m.lo >= lo && m.hi <= hi);
      out.push({
        lo,
        hi,
        left: f.values.slice(lo, mid + 1),
        right: f.values.slice(mid + 1, hi + 1),
        picks: [],
        level: 1 + Math.max(0, ...inner.map(m => m.level)),
      });
      seen = false;
    } else if (f.roles.includes("compare")) seen = true;
    else {
      const v = f.values[f.roles.indexOf("swap")];
      const m = out[out.length - 1];
      m.picks.push({ v, fromLeft: m.left.includes(v), compare: seen });
      seen = false;
    }
  });
  return out;
}

const OFF = [
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 40, 40, 40],
  [0, 16, 16, 56, 72, 72],
  [0, 16, 24, 64, 80, 88],
];
const X = (k: number, off: number[]) =>
  W / 2 + (k - 2.5) * SLOT + off[k] - off[5] / 2;

type It = Bar;

export const viz: NetViz = {
  title: "병합 정렬: 나눈 뒤 아래 줄에서 작은 쪽부터 올리기",
  label: "숫자 6개 [6, 2, 4, 1, 5, 3] 을 병합 정렬하는 과정",
  W: 680,
  H: 292,
  scenes() {
    const ms = merges();
    let st: It[] = INPUT6.map((v, k) => ({
      v,
      x: X(k, OFF[0]),
      dy: 0,
      role: "idle" as Role,
    }));
    let c = 0;
    let w = 0;
    let label = "6";
    let empty = new Set<number>();
    const pic = (items: It[]): Pic => ({
      bars: items,
      head: label,
      under: [...empty]
        .map(k =>
          rect(
            X(k, OFF[3]) - G.barW / 2,
            G.base - 6 * G.unit,
            G.barW,
            6 * G.unit,
            "soft",
            4
          )
        )
        .join(""),
    });
    const draw = (items: It[]) => drawPic(pic(items), LG, G);
    type To = { v: number; x?: number; dy?: number; role?: Role; mid?: Role };
    /** to 에 적힌 막대만 n 걸음에 걸쳐 옮기고, 끝나면 st 를 갱신한다. */
    const glide = (to: To[], n: number): string[] => {
      const from = st;
      const f = tween(n, t =>
        draw(
          from.map(it => {
            const g = to.find(x => x.v === it.v);
            if (!g) return it;
            return {
              v: it.v,
              x: lerp(it.x, g.x ?? it.x, t),
              dy: lerp(it.dy, g.dy ?? it.dy, t),
              role: t < 1 ? (g.mid ?? it.role) : (g.role ?? it.role),
            };
          })
        )
      );
      st = from.map(it => {
        const g = to.find(x => x.v === it.v);
        return g
          ? {
              v: it.v,
              x: g.x ?? it.x,
              dy: g.dy ?? it.dy,
              role: g.role ?? it.role,
            }
          : it;
      });
      return f;
    };
    const order = [...INPUT6].sort((a, b) => a - b);
    const scenes: Scene[] = [];

    const split: string[] = [draw(st)];
    const heads = ["6 → 3 · 3", "3 → 1 · 2", "2 → 1 · 1"];
    for (let s = 1; s < OFF.length; s++) {
      label = heads[s - 1];
      split.push(
        ...glide(
          INPUT6.map((v, k) => ({ v, x: X(k, OFF[s]) })),
          2
        )
      );
    }
    scenes.push(scene(split, "6개를 반으로 가르고 또 갈라 낱개 6개가 됩니다"));

    const level = (L: number, caption: string, last = false) => {
      const group = ms.filter(m => m.level === L);
      const frames: string[] = [];
      label = "비교 " + c + " · 기록 " + w;
      const range = group.flatMap(m => [...m.left, ...m.right]);
      group.forEach(m => {
        for (let k = m.lo; k <= m.hi; k++) empty.add(k);
      });
      frames.push(
        ...glide(
          range.map(v => ({
            v,
            dy: DY,
            mid: "move" as Role,
            role: "idle" as Role,
          })),
          3
        )
      );
      const rem = group.map(m => ({ l: [...m.left], r: [...m.right] }));
      const steps = Math.max(...group.map(m => m.picks.length));
      for (let j = 0; j < steps; j++) {
        const to: To[] = [];
        let dist = 0;
        group.forEach((m, gi) => {
          const p = m.picks[j];
          if (!p) return;
          const k = m.lo + j;
          const it = st.find(x => x.v === p.v)!;
          const tx = X(k, OFF[3]);
          dist = Math.max(dist, Math.hypot(tx - it.x, it.dy));
          const loser = p.fromLeft ? rem[gi].r[0] : rem[gi].l[0];
          if (p.compare && loser !== undefined)
            to.push({ v: loser, mid: "cmp", role: "idle" });
          to.push({ v: p.v, x: tx, dy: 0, mid: "move", role: "idle" });
          (p.fromLeft ? rem[gi].l : rem[gi].r).shift();
          if (p.compare) c++;
          w++;
          empty.delete(k);
        });
        label = "비교 " + c + " · 기록 " + w;
        frames.push(...glide(to, dist >= 300 ? 5 : dist >= 170 ? 4 : 3));
      }
      if (last) {
        label = "비교 " + c + " · 기록 " + w;
        frames.push(
          ...glide(
            st.map(it => ({
              v: it.v,
              x: X(order.indexOf(it.v), OFF[0]),
              role: "sorted" as Role,
            })),
            3
          )
        );
      }
      scenes.push(scene(frames, caption));
    };
    level(1, "낱개 둘이 아래 줄로 내려갔다가 작은 쪽부터 올라옵니다");
    level(2, "정렬된 두 묶음도 아래로 내려가 같은 식으로 올라옵니다");
    level(3, "마지막 두 묶음이 합쳐져 정렬이 끝납니다", true);
    return fit(scenes);
  },
};
