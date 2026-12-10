import { line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, dot, node, play, seg, type Pt } from "./honoKit.ts";

const FW = [
  { n: "Hono", x: 20, w: 100 },
  { n: "Elysia", x: 130, w: 100 },
  { n: "Express", x: 250, w: 100 },
  { n: "Fastify", x: 360, w: 100 },
  { n: "NestJS", x: 480, w: 180 },
];
const LAYER = [
  { n: "Web Standard", x: 20, w: 210 },
  { n: "Node http", x: 250, w: 210 },
  { n: "어댑터", x: 480, w: 180 },
];
const RT = [
  { n: "Bun", x: 20, w: 70 },
  { n: "Deno", x: 100, w: 70 },
  { n: "Cloudflare Workers", x: 180, w: 130 },
  { n: "Node.js", x: 500, w: 160 },
];
const FY = 36;
const LY = 108;
const RY = 180;
const H = 34;
const mid = (b: { x: number; w: number }) => b.x + b.w / 2;
const lane = (b: { x: number; w: number }) => b.x + b.w * 0.8;

/** 프레임워크 점이 계층으로 내려가고, 계층에서 런타임으로 갈라진다. */
function stack(
  caption: string,
  fw: number[],
  layer: number,
  to: number[],
  detour = -1
): Scene {
  const L = LAYER[layer];
  const bend: Pt[] = [
    [lane(L), LY + H],
    [lane(L), 164],
    [mid(RT[Math.max(detour, 0)]), 164],
    [mid(RT[Math.max(detour, 0)]), RY],
  ];
  return play(caption, 9, t => {
    let g = "";
    RT.forEach((r, j) => {
      if (layer === 0 || j === 3)
        g += line(lane(L), LY + H, mid(r), RY, "wire faint");
    });
    if (detour >= 0)
      bend
        .slice(1)
        .forEach(
          (q, k) => (g += line(bend[k][0], bend[k][1], q[0], q[1], "wire dash"))
        );
    LAYER.forEach(
      l =>
        (g += node(l.x, LY, l.w, H, "", l === L && t > 0.4 ? "cmp" : "panel"))
    );
    FW.forEach(
      (f, i) =>
        (g += node(f.x, FY, f.w, H, f.n, fw.includes(i) ? "cmp" : "box"))
    );
    RT.forEach((r, j) => {
      const hit = to.includes(j) && t > 0.95;
      const late = j === detour && t > 0.95;
      g += node(
        r.x,
        RY,
        r.w,
        H,
        r.n + (layer === 0 && j === 3 ? " 어댑터" : ""),
        hit ? "cmp" : late ? "soft" : "box"
      );
    });
    const paths: Pt[][] = fw.map(i => [
      [mid(FW[i]), FY + H],
      [lane(L), LY],
      [lane(L), LY + H],
    ]);
    for (const p of paths) g += dot(along(p, seg(t, 0, 0.4)));
    for (const j of to) {
      const p = along(
        [
          [lane(L), LY + H],
          [mid(RT[j]), RY],
        ],
        seg(t, 0.4, 1)
      );
      if (t > 0.4) g += dot(p);
    }
    if (detour >= 0 && t > 0.4) g += dot(along(bend, seg(t, 0.4, 1)), "off");
    LAYER.forEach(
      l =>
        (g += text(
          l.x + 12,
          LY + H / 2 + 4,
          l.n,
          l === L ? "b" : "b mut",
          "start"
        ))
    );
    if (layer === 2)
      g += text(
        L.x + L.w - 8,
        LY + H / 2 + 4,
        "Express · Fastify · Node",
        "sm mut",
        "end"
      );
    if (detour >= 0) g += text(mid(RT[detour]) + 60, 158, "우회", "sm mut");
    return g;
  });
}

const HONO_ENVS = [
  "Cloudflare Workers",
  "Fastly Compute",
  "Deno",
  "Bun",
  "Vercel",
  "Netlify",
  "AWS Lambda",
  "Lambda@Edge",
  "Node.js",
];

function fanOut(): Scene {
  const pos = (i: number): [number, number, number] =>
    i < 5 ? [20 + i * 130, 110, 120] : [85 + (i - 5) * 130, 170, 120];
  return play(
    "Hono 문서에 나오는 실행 환경으로 같은 코드가 퍼지고, Node.js 는 어댑터를 거칩니다.",
    10,
    t => {
      let g = "";
      HONO_ENVS.forEach((n, i) => {
        const [x, y, w] = pos(i);
        const gap = 145 + (i - 5) * 130;
        const route: Pt[] =
          i < 5
            ? [
                [340, 70],
                [x + w / 2, y],
              ]
            : [
                [340, 70],
                [gap, 100],
                [gap, 152],
                [x + w / 2, y],
              ];
        const p = along(route, seg(t, 0.05 * i, 0.5 + 0.05 * i));
        const hit = t >= 0.5 + 0.05 * i;
        route
          .slice(1)
          .forEach(
            (q, k) =>
              (g += line(route[k][0], route[k][1], q[0], q[1], "wire faint"))
          );
        g += node(
          x,
          y,
          w,
          34,
          n + (i === 8 ? " 어댑터" : ""),
          hit ? "cmp" : i === 8 ? "soft" : "box"
        );
        if (!hit) g += dot(p);
      });
      return g + node(290, 36, 100, 34, "Hono", "cmp");
    }
  );
}

const NODE_MIN = [
  { n: "Express 5.3.0", v: 18 },
  { n: "NestJS 12", v: 20.19 },
  { n: "Elysia 2.0.0-rc.4", v: 22.18 },
];

function versions(): Scene {
  const X = (v: number) => 200 + (v - 16) * 55;
  return play(
    "필요한 최소 Node 버전은 Express 5.3.0 18, NestJS 12 20.19, Elysia 2.0.0-rc.4 22.18 입니다.",
    14,
    t => {
      let g = line(200, 190, 640, 190, "wire");
      for (let v = 16; v <= 24; v += 2)
        g += text(X(v), 210, String(v), "sm mono mut");
      NODE_MIN.forEach((r, i) => {
        const y = 24 + i * 50;
        const k = seg(t, 0.1 * i, 0.5 + 0.1 * i);
        const w = seg(t, 0.5 + 0.1 * i, 0.9 + 0.1 * i);
        g +=
          text(20, y + 22, r.n, "b", "start") +
          line(200, y + 17, X(r.v), y + 17, "wire dash") +
          rect(X(r.v), y, (640 - X(r.v)) * w, 34, "bluebox", 4);
        g += dot(
          along(
            [
              [200, y + 17],
              [X(r.v), y + 17],
            ],
            k
          ),
          "act",
          5
        );
        if (w > 0)
          g += text(X(r.v) + 8, y + 22, r.v + " 이상", "mono b inv", "start");
      });
      return g;
    }
  );
}

export const viz: NetViz = {
  title: "프레임워크 아래에는 Web Standard, Node http, 어댑터 중 하나가 있다",
  label:
    "Hono 와 Elysia 는 Web Standard 위, Express 와 Fastify 는 Node http 위, NestJS 는 어댑터 위에 놓이고 런타임 지원 범위와 필요한 Node 버전이 갈리는 과정",
  W: 680,
  H: 234,
  scenes(): Scene[] {
    return [
      stack(
        "Hono 와 Elysia 는 Web Standard 위에서 Bun, Deno, Workers 로 이어지고 Node.js 는 어댑터를 거칩니다.",
        [0, 1],
        0,
        [0, 1, 2, 3]
      ),
      stack(
        "Express 와 Fastify 는 Node http 위라서 Workers 에는 우회로를 거쳐 늦게 닿습니다.",
        [2, 3],
        1,
        [3],
        2
      ),
      stack(
        "NestJS 는 HTTP 계층을 어댑터에 맡기고 그 아래는 Node.js 입니다.",
        [4],
        2,
        [3]
      ),
      fanOut(),
      versions(),
    ];
  },
};
