import {
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import {
  R,
  at,
  edge,
  node,
  scene,
  toward,
  type NodeSt,
  type P,
} from "./treesCommon.ts";

export const KIDS: Record<string, string[]> = {
  A: ["B", "C"],
  B: ["D", "E"],
  C: ["F"],
  D: [],
  E: ["G"],
  F: [],
  G: [],
};
const PARENT: Record<string, string> = {
  B: "A",
  C: "A",
  D: "B",
  E: "B",
  F: "C",
  G: "E",
};

/** 루트에서 n 까지 내려온 간선 수. */
export const depth = (n: string): number =>
  PARENT[n] ? depth(PARENT[n]) + 1 : 0;
/** n 에서 가장 깊은 리프까지의 간선 수. */
export const height = (n: string): number =>
  KIDS[n].length ? 1 + Math.max(...KIDS[n].map(height)) : 0;
export const degree = (n: string) => KIDS[n].length;
export const treeDegree = () => Math.max(...Object.keys(KIDS).map(degree));

const OX = 90;
const POS: Record<string, P> = {
  A: [215 + OX, 45],
  B: [130 + OX, 110],
  C: [300 + OX, 110],
  D: [80 + OX, 175],
  E: [180 + OX, 175],
  F: [300 + OX, 175],
  G: [180 + OX, 240],
};
const NAMES = Object.keys(KIDS);
const Y = [45, 110, 175, 240];

type St = {
  cls?: Record<string, NodeSt>;
  hot?: string[];
  dots?: P[];
  under?: string;
  over?: string;
  badges?: Record<string, number>;
};

function draw(s: St = {}): string {
  let g = s.under ?? "";
  for (const p of NAMES)
    for (const c of KIDS[p])
      g += edge(POS[p], POS[c], s.hot?.includes(p + c) ? "wire hot" : "wire");
  for (const n of NAMES) g += node(POS[n], n, s.cls?.[n] ?? "box");
  for (const [n, v] of Object.entries(s.badges ?? {})) {
    const [x, y] = POS[n];
    g += circle(x + 14, y - 14, 8, "box") + text(x + 14, y - 10.5, v, "sm b");
  }
  for (const d of s.dots ?? []) g += circle(d[0], d[1], 5, "act");
  return g + (s.over ?? "");
}

const lab = (
  x: number,
  y: number,
  s: string,
  a: "start" | "middle" | "end" = "middle"
) => text(x, y, s, "sm b mut", a);

const big = (x: number, y: number, v: number | string) =>
  `<text x="${x}" y="${y}" text-anchor="middle" style="font-size:34px;font-weight:700">${v}</text>`;

const run = (a: string, b: string): P[] => [
  toward(POS[a], POS[b], R + 5),
  toward(POS[b], POS[a], R + 5),
];

export const viz: NetViz = {
  title: "트리 용어: 관계, 리프, 깊이, 높이, 차수, 서브트리",
  label:
    "A 가 루트인 트리에서 자식, 형제, 리프, 깊이, 높이, 차수, 서브트리를 차례로 표시하는 애니메이션",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const out: Scene[] = [];

    // 1 관계
    {
      const ab = run("A", "B");
      const ac = run("A", "C");
      const rel = (cls: Record<string, NodeSt>, over: string) =>
        draw({
          cls,
          over: over + lab(POS.A[0] - 24, POS.A[1] + 4, "루트", "end"),
        });
      const f: string[] = tween(6, t =>
        draw({
          cls: { A: "act" },
          dots: [at(ab, t), at(ac, t)],
          over: lab(POS.A[0] - 24, POS.A[1] + 4, "루트", "end"),
        })
      );
      const sib =
        line(
          POS.B[0] + R + 6,
          POS.B[1],
          POS.C[0] - R - 6,
          POS.C[1],
          "wire dash"
        ) +
        lab(215 + OX, 104, "형제") +
        lab(POS.B[0] - 22, POS.B[1] + 4, "자식", "end") +
        lab(POS.C[0] + 22, POS.C[1] + 4, "자식", "start");
      f.push(rel({ A: "act", B: "cmp", C: "cmp" }, ""));
      f.push(rel({ A: "act", B: "cmp", C: "cmp" }, sib));
      out.push(scene(f, "A 의 자식 B, C 는 서로 형제입니다."));
    }

    // 2 리프
    {
      /** 노드를 지날 때는 노드 옆으로 돌아 지나간다. */
      const route = (ns: string[]): P[] => {
        const pts: P[] = [toward(POS.A, POS[ns[0]], R + 5)];
        ns.forEach((n, i) => {
          const c = POS[n];
          const e = toward(c, i ? POS[ns[i - 1]] : POS.A, R + 5);
          const x = ns[i + 1] ? toward(c, POS[ns[i + 1]], R + 5) : e;
          if (i) pts.push(e);
          if (ns[i + 1]) {
            const m = [e[0] + x[0] - 2 * c[0], e[1] + x[1] - 2 * c[1]];
            const d = Math.hypot(m[0], m[1]);
            const u =
              d > 8
                ? [m[0] / d, m[1] / d]
                : [-(x[1] - e[1]), x[0] - e[0]].map(
                    v => v / Math.hypot(x[0] - e[0], x[1] - e[1])
                  );
            pts.push([c[0] + u[0] * (R + 7), c[1] + u[1] * (R + 7)], x);
          }
        });
        return pts;
      };
      const rs = [route(["B", "D"]), route(["B", "E", "G"]), route(["C", "F"])];
      const f: string[] = tween(8, t =>
        draw({ cls: { A: "act" }, dots: rs.map(r => at(r, t)) })
      );
      const cls: Record<string, NodeSt> = {
        A: "act",
        D: "blue",
        G: "blue",
        F: "blue",
      };
      const labels =
        lab(POS.D[0] - 22, POS.D[1] + 4, "리프", "end") +
        lab(POS.G[0] + 22, POS.G[1] + 4, "리프", "start") +
        lab(POS.F[0] + 22, POS.F[1] + 4, "리프", "start");
      f.push(draw({ cls }));
      f.push(draw({ cls, over: labels }));
      out.push(scene(f, "자식이 없는 D, G, F 가 리프입니다."));
    }

    // 3 깊이
    {
      const f: string[] = [];
      const band = (yc: number) => {
        const cls: Record<string, NodeSt> = {};
        for (const n of NAMES)
          if (Math.abs(POS[n][1] - yc) < 20) cls[n] = "act";
        const axis = Y.map((y, d) =>
          text(
            450 + OX,
            y + 4,
            "깊이 " + d,
            Math.abs(y - yc) < 20 ? "b hot" : "sm mut",
            "start"
          )
        ).join("");
        return draw({
          cls,
          under: rect(30 + OX, yc - 24, 400, 48, "cmp", 8),
          over: axis,
        });
      };
      f.push(band(Y[0]));
      for (let d = 0; d < 3; d++)
        tween(4, t => Y[d] + (Y[d + 1] - Y[d]) * t).forEach(yc =>
          f.push(band(yc))
        );
      out.push(scene(f, "층마다 깊이 0, 1, 2, 3 이 매겨집니다."));
    }

    // 4 높이
    {
      const path = ["A", "B", "E", "G"];
      const f: string[] = [];
      const frame = (k: number, t: number, over = "") => {
        const hot: string[] = [];
        const cls: Record<string, NodeSt> = {};
        for (let i = 0; i < k; i++) hot.push(path[i] + path[i + 1]);
        for (let i = 0; i <= k; i++) cls[path[i]] = "cmp";
        cls[path[k]] = "act";
        const pts: P[] =
          k < 3
            ? [
                toward(POS[path[k]], POS[path[k + 1]], R + 5),
                toward(POS[path[k + 1]], POS[path[k]], R + 5),
              ]
            : [];
        return draw({
          cls,
          hot,
          dots: pts.length && t > 0 ? [at(pts, t)] : [],
          over: lab(540 + OX, 110, "간선 수") + big(540 + OX, 160, k) + over,
        });
      };
      f.push(frame(0, 0));
      for (let k = 0; k < 3; k++) {
        tween(3, t => t).forEach(t => f.push(frame(k, t)));
        f.push(frame(k + 1, 0));
      }
      f.push(frame(3, 0, lab(540 + OX, 190, "A 의 높이")));
      out.push(scene(f, "A 에서 G 까지 간선이 3 개라 높이는 3 입니다."));
    }

    // 5 차수
    {
      const parents = ["A", "B", "C", "E"];
      const f: string[] = [];
      const badges: Record<string, number> = {};
      f.push(draw());
      for (const p of parents) {
        const rs = KIDS[p].map(c => run(p, c));
        tween(3, t => t).forEach(t =>
          f.push(
            draw({
              cls: { [p]: "act" },
              badges: { ...badges },
              dots: rs.map(r => at(r, t)),
            })
          )
        );
        badges[p] = KIDS[p].length;
        f.push(draw({ cls: { [p]: "act" }, badges: { ...badges } }));
      }
      for (const n of NAMES) badges[n] = degree(n);
      f.push(draw({ badges: { ...badges } }));
      const cls: Record<string, NodeSt> = {};
      for (const n of NAMES) if (degree(n) === treeDegree()) cls[n] = "act";
      f.push(
        draw({
          cls,
          badges: { ...badges },
          over:
            lab(540 + OX, 110, "트리 차수") + big(540 + OX, 160, treeDegree()),
        })
      );
      out.push(scene(f, "자식 수가 차수이고 최댓값 2 가 트리 차수입니다."));
    }

    // 6 서브트리
    {
      const sub = ["B", "D", "E", "G"];
      const f: string[] = [];
      const box = (t: number) =>
        rect(
          POS.B[0] - 18 + (50 + OX - POS.B[0] + 18) * t,
          POS.B[1] - 18 + (84 - POS.B[1] + 18) * t,
          36 + (160 - 36) * t,
          36 + (186 - 36) * t,
          "soft",
          10
        );
      const cls: Record<string, NodeSt> = {};
      sub.forEach(n => (cls[n] = "cmp"));
      f.push(draw());
      tween(8, t => t).forEach(t =>
        f.push(draw({ cls: t > 0.5 ? cls : {}, under: box(t) }))
      );
      f.push(
        draw({ cls, under: box(1), over: lab(130 + OX, 282, "B 의 서브트리") })
      );
      out.push(scene(f, "B 와 그 아래를 묶으면 서브트리입니다."));
    }
    return out;
  },
};
