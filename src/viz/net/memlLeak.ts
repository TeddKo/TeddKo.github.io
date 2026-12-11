import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Node = { k: string; x: number; y: number };
export const NODES: Node[] = [
  { k: "A", x: 300, y: 112 },
  { k: "B", x: 460, y: 88 },
  { k: "C", x: 300, y: 192 },
  { k: "D", x: 460, y: 192 },
  { k: "E", x: 380, y: 258 },
  { k: "F", x: 540, y: 258 },
];
/** 참조. 출발은 루트(R1, R2) 또는 노드. */
export const EDGES: [string, string][] = [
  ["R1", "A"],
  ["A", "B"],
  ["R2", "C"],
  ["C", "D"],
  ["E", "F"],
];
const ROOTS: Record<string, { x: number; y: number; t: string }> = {
  R1: { x: 20, y: 100, t: "지역 변수" },
  R2: { x: 20, y: 180, t: "정적 필드" },
};
const NR = 20;

/** 루트에서 참조를 따라 닿는 노드. */
export function reachable(): string[] {
  const seen = new Set<string>();
  const stack = EDGES.filter(e => e[0].startsWith("R")).map(e => e[1]);
  while (stack.length) {
    const k = stack.pop()!;
    if (seen.has(k)) continue;
    seen.add(k);
    for (const [a, b] of EDGES) if (a === k) stack.push(b);
  }
  return [...seen].sort();
}

const node = (k: string) => NODES.find(n => n.k === k)!;
const rootPt = (k: string) => ({ x: ROOTS[k].x + 110, y: ROOTS[k].y + 15 });
const pt = (k: string) => (k.startsWith("R") ? rootPt(k) : node(k));
/** 노드 가장자리까지만 닿는 끝점. */
function edgeEnds(a: string, b: string): [number, number, number, number] {
  const p = pt(a);
  const q = pt(b);
  const d = Math.hypot(q.x - p.x, q.y - p.y);
  const ux = (q.x - p.x) / d;
  const uy = (q.y - p.y) / d;
  const s = a.startsWith("R") ? 2 : NR + 2;
  return [p.x + ux * s, p.y + uy * s, q.x - ux * (NR + 3), q.y - uy * (NR + 3)];
}

type GSt = {
  marked: string[];
  off?: boolean;
  shrink?: number;
  dot?: [number, number];
  note?: boolean;
};

function drawG(st: GSt): string {
  let g =
    rect(180, 36, 460, 256, "panel", 8) + text(196, 58, "힙", "h", "start");
  g += text(75, 84, "GC 루트", "h");
  for (const k of Object.keys(ROOTS))
    g +=
      rect(ROOTS[k].x, ROOTS[k].y, 110, 30, "box", 6) +
      text(ROOTS[k].x + 55, ROOTS[k].y + 19, ROOTS[k].t, "b");
  for (const [a, b] of EDGES) {
    if (st.shrink !== undefined && st.shrink >= 0.5 && !reachable().includes(b))
      continue;
    const [x1, y1, x2, y2] = edgeEnds(a, b);
    g += arrow(x1, y1, x2, y2, "wire");
  }
  for (const n of NODES) {
    const live = st.marked.includes(n.k);
    const dead = !reachable().includes(n.k);
    const r = dead && st.shrink !== undefined ? NR * (1 - st.shrink) : NR;
    if (r <= 0.5) continue;
    const cls = live ? "act" : dead && st.off ? "off" : "box";
    g += circle(n.x, n.y, r, cls);
    if (r === NR) g += text(n.x, n.y + 4, n.k, "b" + (live ? " inv" : ""));
  }
  if (st.note) g += text(460, 262, "회수", "b hot");
  if (st.dot) g += circle(st.dot[0], st.dot[1], 5, "act");
  return g;
}

const SLOT = (s: number) => 230 + s * 140;
const AW = 120;
const AY = 80;
const IC = { x: 196, y: 212, w: 444, h: 34 };
const RT = { x: 20, y: 212, w: 120, h: 34 };
type Act = { n: number; slot: number; cls: string; h: number };
type AS = {
  acts: Act[];
  refs: Act[];
  usage?: boolean;
  spin?: boolean;
  dot?: [number, number];
};
const route = (slot: number): [number, number][] => [
  [SLOT(slot) + AW / 2, AY + 106],
  [SLOT(slot) + AW / 2, IC.y],
];

function drawA(st: AS): string {
  let g = rect(180, 36, 480, 256, "panel", 8) + text(644, 58, "힙", "h", "end");
  g += text(80, 204, "GC 루트", "h");
  g +=
    rect(RT.x, RT.y, RT.w, RT.h, "box", 6) +
    text(RT.x + RT.w / 2, RT.y + 22, "정적 필드", "b");
  g += rect(IC.x, IC.y, IC.w, IC.h, "box", 6);
  g += arrow(
    RT.x + RT.w + 2,
    IC.y + IC.h / 2,
    IC.x - 2,
    IC.y + IC.h / 2,
    "wire"
  );
  let used = 0.15;
  for (const a of st.acts) {
    used += 0.2 * a.h;
    const x = SLOT(a.slot);
    g += rect(x, AY, AW, 100 * a.h, a.cls, 8);
    if (a.h >= 1) {
      const m = a.cls === "off" ? " mut" : "";
      g += text(x + AW / 2, AY + 20, "Activity " + a.n, "b" + m);
      g +=
        rect(x + 12, AY + 40, 40, 22, a.cls === "off" ? "off" : "box", 4) +
        text(x + 32, AY + 55, "뷰", "sm");
      g +=
        rect(x + 58, AY + 40, 52, 22, a.cls === "off" ? "off" : "box", 4) +
        text(x + 84, AY + 55, "비트맵", "sm");
    }
  }
  g += text(196, 264, "힙 사용", "sm mut", "start");
  g +=
    rect(196, 270, 430, 14, "panel", 3) +
    rect(196, 270, 430 * Math.min(used, 1), 14, "bluebox", 3);
  for (const a of st.refs) {
    const r = route(a.slot);
    g += arrow(r[1][0], r[1][1], r[0][0], r[0][1] - 2, "wire hot");
  }
  if (st.dot) g += circle(st.dot[0], st.dot[1], 5, "act");
  g +=
    text(IC.x + 12, IC.y + 22, "ImageCache", "b mono", "start") +
    text(
      IC.x + IC.w - 12,
      IC.y + 22,
      "owners " + st.refs.length,
      "sm mono mut",
      "end"
    );
  if (st.spin) g += text(196, 58, "화면 회전", "b hot", "start");
  return g;
}

const act = (n: number, slot: number, cls = "cmp", h = 1): Act => ({
  n,
  slot,
  cls,
  h,
});

export const viz: NetViz = {
  title: "GC 가 객체를 회수하는 기준과 Activity 누수",
  label:
    "GC 루트에서 참조를 따라 닿는 객체는 남고 나머지는 회수되며, 싱글톤이 Activity 를 붙잡으면 화면 회전마다 인스턴스가 쌓이고 참조를 해제하면 회수되는 과정",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const out: Scene[] = [];
    const scene = (steps: string[], caption: string) =>
      out.push({ svg: steps[steps.length - 1], steps, stepMs: 70, caption });

    const s1: string[] = [drawG({ marked: [] })];
    const marked: string[] = [];
    for (const [a, b] of [EDGES[0], EDGES[1], EDGES[2], EDGES[3]]) {
      const [x1, y1, x2, y2] = edgeEnds(a, b);
      moveAlong(
        [
          [x1, y1],
          [x2, y2],
        ],
        4,
        (x, y) => [x, y] as [number, number]
      ).forEach(([x, y], i, arr) => {
        if (i === arr.length - 1) marked.push(b);
        s1.push(
          drawG({
            marked: [...marked],
            dot: i === arr.length - 1 ? undefined : [x, y],
          })
        );
      });
    }
    scene(s1, "GC 루트에서 참조를 따라가며 닿는 객체에 표시가 붙습니다.");

    const m = reachable();
    const s2: string[] = [
      drawG({ marked: m, off: true }),
      drawG({ marked: m, off: true }),
    ];
    tween(4, f => f).forEach(f =>
      s2.push(drawG({ marked: m, off: true, shrink: f }))
    );
    s2.push(drawG({ marked: m, shrink: 1, note: true }));
    scene(s2, "루트에서 닿지 않는 객체는 회수 대상이 되어 공간이 비워집니다.");

    const s3: string[] = [drawA({ acts: [], refs: [] })];
    tween(3, f => f).forEach(f =>
      s3.push(drawA({ acts: [act(1, 0, "cmp", f)], refs: [] }))
    );
    tween(3, f => f).forEach(f =>
      s3.push(
        drawA({
          acts: [act(1, 0, "off"), act(2, 1, "cmp", f)],
          refs: [],
          spin: true,
        })
      )
    );
    tween(4, f => f).forEach(f =>
      s3.push(drawA({ acts: [act(1, 0, "off", 1 - f), act(2, 1)], refs: [] }))
    );
    scene(
      s3,
      "화면이 회전해 Activity 가 다시 만들어지면 참조가 없는 이전 인스턴스는 회수됩니다."
    );

    const s4: string[] = [];
    const a2 = act(2, 1);
    moveAlong(route(1), 6, (x, y) => [x, y] as [number, number]).forEach(d =>
      s4.push(drawA({ acts: [a2], refs: [], dot: d }))
    );
    s4.push(drawA({ acts: [a2], refs: [a2] }));
    const a2o = act(2, 1, "off");
    tween(3, f => f).forEach(f =>
      s4.push(
        drawA({ acts: [a2o, act(3, 2, "cmp", f)], refs: [a2], spin: true })
      )
    );
    const a3 = act(3, 2);
    moveAlong(route(2), 6, (x, y) => [x, y] as [number, number]).forEach(d =>
      s4.push(drawA({ acts: [a2o, a3], refs: [a2], dot: d }))
    );
    s4.push(drawA({ acts: [a2o, a3], refs: [a2, a3] }));
    const a3o = act(3, 2, "off");
    tween(3, f => f).forEach(f =>
      s4.push(
        drawA({
          acts: [a2o, a3o, act(4, 0, "cmp", f)],
          refs: [a2, a3],
          spin: true,
        })
      )
    );
    const a4 = act(4, 0);
    moveAlong(route(0), 6, (x, y) => [x, y] as [number, number]).forEach(d =>
      s4.push(drawA({ acts: [a2o, a3o, a4], refs: [a2, a3], dot: d }))
    );
    s4.push(drawA({ acts: [a2o, a3o, a4], refs: [a2, a3, a4] }));
    scene(
      s4,
      "회전할 때마다 새 Activity 가 생기고 owners 가 그 참조를 하나씩 더 쥐어 쌓여 갑니다."
    );

    const s5: string[] = [
      drawA({ acts: [a2o, a3o, a4], refs: [a2, a3, a4] }),
      drawA({ acts: [a2o, a3o, a4], refs: [a3, a4] }),
      drawA({ acts: [a2o, a3o, a4], refs: [a4] }),
    ];
    tween(4, f => f).forEach(f =>
      s5.push(
        drawA({
          acts: [{ ...a2o, h: 1 - f }, { ...a3o, h: 1 - f }, a4],
          refs: [a4],
        })
      )
    );
    scene(
      s5,
      "owners 에서 빠진 이전 인스턴스가 회수되고 힙 사용량이 줄어듭니다."
    );
    return out;
  },
};
