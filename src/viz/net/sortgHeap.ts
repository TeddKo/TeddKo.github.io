import { heapFrames } from "../sort/heapFrames.ts";
import { circle, line, lerp, text, tween, type NetViz } from "./svg.ts";
import {
  INPUT6,
  W,
  fillOf,
  fit,
  legend,
  numCls,
  scene,
  head,
  type Role,
  type SF,
} from "./sortgKit.ts";

export const frames = () => heapFrames(INPUT6);
const LG: [Role, string][] = [
  ["cmp", "비교"],
  ["move", "교환"],
  ["sorted", "확정"],
];
const TP: [number, number][] = [
  [340, 62],
  [200, 114],
  [480, 114],
  [130, 166],
  [270, 166],
  [410, 166],
];
const AY = 226;
const AS: [number, number][] = TP.map((_, k) => [340 + (k - 2.5) * 78, AY]);
const R = 17;

type Tok = { v: number; x: number; y: number; role: Role };
const rd = (n: number) => Math.round(n * 10) / 10;

/** 값이 가장 큰 루트가 뒤로 빠지는 교환인지: 앞 프레임과 0 번 칸과 q 번 칸이 달라지고 다음 프레임에서 q 번 칸이 확정된다. */
function tailOf(fs: SF[], f: number): number {
  const prev = fs[f - 1];
  const d = prev
    ? fs[f].values.flatMap((v, i) => (v !== prev.values[i] ? [i] : []))
    : [];
  const nx = fs[f + 1];
  const src =
    d.length === 2 &&
    d[0] === 0 &&
    nx &&
    nx.roles[d[1]] === "sorted" &&
    fs[f].roles[d[1]] !== "sorted"
      ? nx
      : fs[f];
  const i = src.roles.indexOf("sorted");
  return i < 0 ? fs[f].values.length : i;
}

function toks(fs: SF[], f: number): { items: Tok[]; tail: number } {
  const cur = fs[f];
  const tail = tailOf(fs, f);
  const items = cur.values.map((v, k): Tok => {
    if (k >= tail) return { v, x: AS[k][0], y: AS[k][1], role: "sorted" };
    const r = cur.roles[k];
    return {
      v,
      x: TP[k][0],
      y: TP[k][1],
      role: r === "compare" ? "cmp" : r === "swap" ? "move" : "idle",
    };
  });
  return { items, tail };
}

function drawTree(items: Tok[], tail: number, h: string): string {
  let g = head(h);
  g +=
    text(20, 66, "힙", "sm mut", "start") +
    text(20, AY + 4, "확정 칸", "sm mut", "start");
  for (let k = 1; k < tail; k++) {
    const p = (k - 1) >> 1;
    g += line(TP[p][0], TP[p][1], TP[k][0], TP[k][1], "wire");
  }
  g += AS.map(
    ([x, y]) =>
      `<rect x="${x - 23}" y="${y - 15}" width="46" height="30" rx="4" class="soft" />`
  ).join("");
  const flying = (t: Tok) => t.role !== "sorted";
  const order = [...items].sort(
    (a, b) => Number(flying(a)) - Number(flying(b))
  );
  for (const t of order) {
    g += flying(t)
      ? circle(
          rd(t.x),
          rd(t.y),
          R,
          t.role === "cmp" ? "cmp" : t.role === "move" ? "bluebox" : "box"
        ) + text(rd(t.x), rd(t.y + 4), t.v, numCls(t.role))
      : fillOf(rd(t.x - 23), rd(t.y - 15), 46, 30, "sorted") +
        text(rd(t.x), rd(t.y + 4), t.v, numCls("sorted"));
  }
  return g + legend(LG, 264);
}

const RANGES: [number, number, string][] = [
  [0, 5, "트리에서 5 가 2 와 자리를 바꿔 루트 6 이 가장 큰 힙이 됩니다"],
  [6, 12, "루트 6 이 확정 칸으로 가고 3 이 큰 자식 5 와 자리를 바꿉니다"],
  [13, 17, "루트 5 가 확정 칸으로 가고 2 가 큰 자식 4 와 자리를 바꿉니다"],
  [18, 22, "루트 4 가 확정 칸으로 가고 1 이 큰 자식 3 과 자리를 바꿉니다"],
  [23, 28, "남은 값도 하나씩 확정 칸으로 내려가 정렬이 끝납니다"],
];

export const viz: NetViz = {
  title: "힙 정렬: 최대 힙의 루트를 맨 뒤로",
  label: "숫자 6개 [6, 2, 4, 1, 5, 3] 을 힙 정렬하는 과정",
  W: 680,
  H: 276,
  scenes() {
    const fs = frames();
    const h = (f: SF) => "비교 " + f.compares + " · 교환 " + f.swaps;
    return fit(
      RANGES.map(([a, b, caption]) => {
        const out: string[] = [];
        for (let k = a; k <= b; k++) {
          const cur = toks(fs, k);
          const prev = k > 0 ? toks(fs, k - 1) : null;
          const was = (t: Tok) => prev!.items.find(x => x.v === t.v)!;
          const mv = prev
            ? cur.items.filter(t => t.x !== was(t).x || t.y !== was(t).y)
            : [];
          if (!prev || !mv.length) {
            out.push(drawTree(cur.items, cur.tail, h(fs[k])));
            continue;
          }
          const far = Math.max(
            ...mv.map(t => Math.hypot(t.x - was(t).x, t.y - was(t).y))
          );
          const n = far >= 300 ? 5 : far >= 170 ? 4 : 3;
          const pair = mv.length === 2 && cur.tail === prev.tail;
          tween(n, u => {
            const items = cur.items.map(t => {
              const p = was(t);
              if (t.x === p.x && t.y === p.y) return t;
              let x = lerp(p.x, t.x, u);
              let y = lerp(p.y, t.y, u);
              if (pair) {
                const dx = t.x - p.x;
                const dy = t.y - p.y;
                const len = Math.hypot(dx, dy) || 1;
                const s = Math.sin(Math.PI * u) * 20;
                x += (-dy / len) * s;
                y += (dx / len) * s;
              }
              return { ...t, x, y, role: u < 1 ? ("move" as Role) : t.role };
            });
            out.push(drawTree(items, cur.tail, h(fs[k])));
          });
        }
        return scene(out, caption);
      })
    );
  },
};
