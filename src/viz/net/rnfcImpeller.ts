import { clamp01, head, laneScene, onPath, type Lane } from "./rnfcKit.ts";
import {
  circle,
  line,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const CELLS = 8;
export const STALL_AT = 3;
export const STALL_COST = 4;
export const costs = (stall: boolean): number[] =>
  Array.from({ length: CELLS }, (_, i) =>
    stall && i === STALL_AT ? STALL_COST : 1
  );
export const total = (c: number[]) => c.reduce((a, b) => a + b, 0);

export type Engine = "Impeller" | "예전 OpenGL 렌더러";
export const ROUTES: { from: string; to: Engine }[] = [
  { from: "API 29 이상", to: "Impeller" },
  { from: "API 29 미만", to: "예전 OpenGL 렌더러" },
  { from: "Vulkan 없는 기기", to: "예전 OpenGL 렌더러" },
];

const CX = (i: number) => 120 + i * 68;
const CW = 60;
const RY = [110, 210];

/** 틱 tau 까지 지난 칸을 채우고, 비용이 큰 칸에서는 커서가 오래 머문다. */
function row(y: number, name: string, c: number[], tau: number | null): string {
  let g = text(14, y + 4, name, "b sm", "start");
  const cum = c.map((_, i) => total(c.slice(0, i)));
  const now = tau === null ? 0 : tau;
  c.forEach((cost, i) => {
    const f = clamp01((now - cum[i]) / cost);
    const hot = cost > 1;
    g += rect(CX(i), y - 15, CW, 30, "box", 4);
    if (f > 0) g += rect(CX(i), y - 15, CW * f, 30, hot ? "act" : "bluebox", 4);
    g += text(CX(i) + CW / 2, y + 4, i + 1, f > 0.5 ? "b inv" : "b");
    if (hot && f > 0) g += text(CX(i) + CW / 2, y + 30, "컴파일", "sm hot b");
  });
  if (tau !== null) {
    const k = cum.findIndex((s, j) => now < s + c[j]);
    const i = k < 0 ? CELLS - 1 : k;
    const f = clamp01((now - cum[i]) / c[i]);
    g += circle(lerp(CX(i), CX(i) + CW, f), y - 26, 5, "act");
  }
  return g;
}

const runScene = (
  title: string,
  caption: string,
  stallRow: number | null,
  n: number
): Scene => {
  const ca = costs(true);
  const cb = costs(false);
  const steps = tween(n, t => {
    const ta =
      stallRow === 0 ? t * total(ca) : stallRow === 1 ? total(ca) : null;
    const tb = stallRow === 1 ? t * total(cb) : null;
    return (
      head(title) +
      row(RY[0], "실행 중 컴파일", ca, ta) +
      row(RY[1], "엔진 빌드 시점", cb, tb)
    );
  });
  return { svg: steps[n - 1], steps, caption, stepMs: 150 };
};

const SY = [70, 135, 200];
const TY: Record<Engine, number> = {
  Impeller: 70,
  "예전 OpenGL 렌더러": 200,
};
const routePath = (i: number): [number, number][] => {
  const to = TY[ROUTES[i].to];
  return SY[i] === to
    ? [
        [192, SY[i]],
        [470, to],
      ]
    : [
        [192, SY[i]],
        [330, SY[i]],
        [330, to],
        [470, to],
      ];
};

const routeFrame = (t: number): string => {
  let wires = "";
  let dots = "";
  let boxes = "";
  let labels = "";
  const hit = new Set<Engine>();
  ROUTES.forEach((r, i) => {
    const q = clamp01(t * 1.5 - i * 0.15);
    const pts = routePath(i);
    for (let k = 0; k < pts.length - 1; k++)
      wires += line(...pts[k], ...pts[k + 1], "wire faint");
    const [x, y] = onPath(pts, q);
    dots += circle(x, y, 6, "act");
    if (q >= 1) hit.add(r.to);
    boxes += rect(20, SY[i] - 14, 170, 28, "box");
    labels += text(105, SY[i] + 4, r.from, "b");
  });
  (Object.keys(TY) as Engine[]).forEach(e => {
    boxes +=
      rect(470, TY[e] - 17, 180, 34, "box") +
      (hit.has(e) ? rect(470, TY[e] - 17, 180, 34, "cmp") : "");
    labels += text(560, TY[e] + 4, e, "b");
  });
  return head("Android 에서 고르는 렌더러") + wires + boxes + dots + labels;
};

const BUILD: Lane = {
  y: 125,
  name: "",
  dot: q => (q > 0.45 ? "bluebox" : "act"),
  nodes: [
    { x: 40, w: 100, label: "셰이더" },
    { x: 260, w: 110, label: "엔진 빌드" },
    { x: 470, w: 170, label: "미리 컴파일된 셰이더" },
  ],
};

export const viz: NetViz = {
  title: "Flutter Impeller 의 셰이더와 Android 렌더러",
  label:
    "셰이더를 엔진 빌드 시점에 미리 컴파일해 두면 실행 중 컴파일로 프레임이 끊기지 않고, Android 에서 API 29 미만이나 Vulkan 이 없는 기기는 예전 OpenGL 렌더러로 내려간다",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const stagger = (t: number) =>
      [0, 1, 2].map(k => clamp01(t * 1.6 - k * 0.3));
    const rt = tween(12, t => routeFrame(t));
    return [
      laneScene(
        "엔진 빌드 시점",
        "셰이더가 엔진 빌드에서 미리 컴파일됩니다.",
        [BUILD],
        t => [stagger(t)]
      ),
      runScene(
        "실행 중 컴파일",
        "새 셰이더를 만나는 프레임에서 커서가 멈춰 섭니다.",
        0,
        12
      ),
      runScene(
        "미리 컴파일",
        "미리 컴파일된 셰이더는 프레임이 고르게 지나갑니다.",
        1,
        8
      ),
      {
        svg: rt[rt.length - 1],
        steps: rt,
        caption:
          "API 29 미만과 Vulkan 이 없는 기기는 예전 OpenGL 렌더러로 내려갑니다.",
        stepMs: 150,
      },
    ];
  },
};
