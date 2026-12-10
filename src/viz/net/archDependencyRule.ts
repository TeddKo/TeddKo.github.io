import {
  arrow,
  circle,
  lerp,
  line,
  moveAlong,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

/** 안쪽에서 바깥 순서. */
export const RINGS = [
  ["Entities"],
  ["Use Cases"],
  ["Interface Adapters"],
  ["Frameworks and Drivers"],
] as const;

const CX = 250;
const CY = 140;
const R4 = [28, 62, 98, 134];
const R5 = [24, 52, 80, 108, 134];
const MID4 = [14, 45, 80, 116];
const MID5 = [12, 38, 66, 94, 121];
const LX = CX + 150;
const DY = [-10, -34, -58, -82, -106];
const NAMES4: string[] = RINGS.map(([n]) => n);
const NAMES5 = [NAMES4[0], NAMES4[1], "새 원", NAMES4[2], NAMES4[3]];

const sc = (steps: string[], caption: string, stepMs = 140): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

type St = {
  r: number[];
  names: string[];
  show?: number;
  hl?: number;
  extra?: string;
  dot?: [number, number];
};

function draw(s: St): string {
  let g = text(16, 24, "의존성 규칙", "h", "start");
  for (let i = s.r.length - 1; i >= 0; i--)
    if (s.r[i] > 0.5) g += circle(CX, CY, s.r[i], s.hl === i ? "cmp" : "box");
  s.names.slice(0, s.show ?? s.names.length).forEach((n, i) => {
    const mid = ((i ? s.r[i - 1] : 0) + s.r[i]) / 2;
    const py = Math.max(DY[i], -mid * 0.9);
    const px = CX + Math.sqrt(Math.max(0, mid * mid - py * py));
    const on = s.hl === i;
    g += line(px, CY + py, LX - 6, CY + DY[i], "wire faint");
    g += circle(px, CY + py, 3, on ? "cmp" : "box");
    g += text(LX, CY + DY[i] + 4, n, "b sm" + (on ? " hot" : ""), "start");
  });
  g += s.extra ?? "";
  if (s.dot) g += circle(s.dot[0], s.dot[1], 6, "act");
  return g;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const grow = tween(10, t => {
  const u = t * 4;
  return draw({
    r: R4.map((v, k) => lerp(k ? R4[k - 1] : 0, v, clamp(u - k))),
    names: NAMES4,
    show: Math.min(4, Math.floor(u + 0.5)),
    hl: Math.min(3, Math.ceil(u - 1e-9) - 1),
  });
});

const inward = (mid: number[], names: string[], r: number[], n: number) => {
  const xs = mid.map(m => CX + m).reverse();
  const wires = xs
    .slice(1)
    .map((x, i) => arrow(xs[i] - 4, CY, x + 4, CY, "wire hot"))
    .join("");
  return moveAlong(
    [
      [xs[0], CY],
      [xs[xs.length - 1], CY],
    ],
    n,
    (x, y) =>
      draw({
        r,
        names,
        hl: r.findIndex(v => x - CX <= v),
        extra: wires,
        dot: [x, y],
      })
  );
};
const flowIn = inward(MID4, NAMES4, R4, 9);

const BX = CX + R4[1];
const X0 = CX + 32;
const X1 = BX - 7;
const cross =
  line(BX - 5, CY - 5, BX + 5, CY + 5, "wire hot") +
  line(BX - 5, CY + 5, BX + 5, CY - 5, "wire hot");
const attempt = arrow(X0, CY + 14, BX - 4, CY + 14, "wire hot dash");
const hit = (x: number, on: boolean) =>
  draw({
    r: R4,
    names: NAMES4,
    hl: 1,
    extra: attempt + (on ? cross : ""),
    dot: [x, CY],
  });
const bounce = [
  ...tween(6, t => hit(lerp(X0, X1, t), t >= 0.66)),
  ...tween(2, () => hit(X1, true)),
  ...tween(5, t => hit(lerp(X1, X0, t), t <= 0.2)),
];

const addRing = [
  ...tween(6, f => {
    const r = R4.map((v, k) => lerp(v, R5[k < 2 ? k : k + 1], f));
    r.splice(2, 0, lerp(R4[1], R5[2], f));
    return draw({ r, names: NAMES5, hl: 2 });
  }),
  ...inward(MID5, NAMES5, R5, 9).slice(1),
];

export const viz: NetViz = {
  title: "클린 아키텍처의 원과 의존성 규칙",
  label:
    "클린 아키텍처의 네 원 Entities, Use Cases, Interface Adapters, Frameworks and Drivers 와 소스 코드 의존성이 안쪽으로만 향하는 규칙",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [
      sc(grow, "안쪽에서 바깥으로 네 개의 원이 차례로 놓입니다."),
      sc(flowIn, "의존은 바깥 원에서 안쪽 원으로만 향합니다."),
      sc(bounce, "안쪽 원에서 바깥 원으로 향하는 의존은 막힙니다."),
      sc(addRing, "새 원이 더 생겨도 의존은 여전히 안쪽을 향합니다."),
    ];
  },
};
