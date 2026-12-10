import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  path,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const REQS = ["GET /api/orders", "GET /img/logo.png", "POST /api/pay"];
export const L4_NAMES = ["서버 A", "서버 B", "서버 C"];
export const L4_PICK = 1;
export const L7_NAMES = ["api-1", "api-2", "static-1"];
const API_POOL = ["api-1", "api-2"];
const CHIP = ["주문", "로고", "결제"];

/** L4 는 연결 단위로 서버를 고르므로 그 연결 위 요청은 전부 같은 서버로 간다. */
export const routeL4 = (reqs: string[]): string[] =>
  reqs.map(() => L4_NAMES[L4_PICK]);

/** L7 은 요청마다 경로를 읽고, API 풀 안에서는 번갈아 보낸다. */
export function routeL7(reqs: string[]): string[] {
  let api = 0;
  return reqs.map(r =>
    r.split(" ")[1].startsWith("/api/")
      ? API_POOL[api++ % API_POOL.length]
      : "static-1"
  );
}

type Chip = { x: number; y: number; k: number };
type Opt = {
  pipe: boolean;
  tls: boolean;
  route: number;
  hl: number;
  cnt: number[];
  chip: Chip | null;
  dot: [number, number] | null;
  skew: boolean;
};

const SY = [36, 80, 124];
const LB_X = 340;
const BAR = 26;
const lock = (cx: number, cy: number, open: boolean) =>
  rect(cx - 6, cy, 12, 9, open ? "cmp" : "box", 2) +
  path(
    "M" + (cx - 3.5) + " " + cy + "v-3.5a3.5 3.5 0 0 1 7 0v" + (open ? 1 : 3.5),
    "wire"
  );

function half(l7: boolean, o: Opt): string {
  const oy = l7 ? 174 : 0;
  const c = oy + 96;
  const names = l7 ? L7_NAMES : L4_NAMES;
  let g = rect(4, oy + 2, 672, 160, "panel", 8);
  g += text(
    16,
    oy + 22,
    l7 ? "L7 · 요청 단위" : "L4 · 연결 단위",
    "h",
    "start"
  );
  g +=
    line(84, c, 260, c, "wire faint") +
    line(420, c, 480, c, "wire faint") +
    line(480, oy + SY[0] + 17, 480, oy + SY[2] + 17, "wire faint");
  for (let i = 0; i < 3; i++) {
    const top = oy + SY[i];
    g += line(480, top + 17, 540, top + 17, "wire faint");
    g += rect(540, top, 120, 34, o.hl === i ? "cmp" : "box", 6);
    g += text(548, top + 14, names[i], "b", "start");
    g += rect(548, top + 21, BAR * 3, 8, "panel", 3);
    if (o.cnt[i] > 0.05)
      g += rect(
        548,
        top + 21,
        o.cnt[i] * BAR,
        8,
        o.skew && o.cnt[i] > 2 ? "act" : "bluebox",
        3
      );
    g += text(652, top + 29, Math.round(o.cnt[i]), "sm b", "end");
  }
  g +=
    rect(12, oy + 78, 72, 36, "box", 6) + text(48, oy + 100, "클라이언트", "b");
  g += rect(260, oy + 66, 160, 60, o.pipe ? "cmp" : "box", 8);
  g += text(LB_X, oy + 84, l7 ? "L7 LB" : "L4 LB", "b");
  g += text(LB_X, oy + 118, l7 ? "TLS 종료" : "TLS 통과", "sm mut");
  if (o.pipe) g += arrow(84, c, 260, c, "wire hot");
  if (o.route >= 0) {
    const ty = oy + SY[o.route] + 17;
    g += line(420, c, 480, c, "wire hot");
    if (ty !== c) g += line(480, c, 480, ty, "wire hot");
    g += arrow(480, ty, 540, ty, "wire hot");
  }
  if (o.tls) g += lock(172, oy + 76, false) + lock(450, oy + 76, l7);
  if (l7 && (o.chip || o.cnt.some(n => n > 0)))
    g += text(LB_X, oy + 154, "X-Forwarded-For 추가", "sm hot");
  if (o.dot) g += circle(o.dot[0], o.dot[1], 5, "act");
  if (o.chip) {
    const { x, y, k } = o.chip;
    if (l7 && x > LB_X)
      g +=
        rect(x - 42, y - 8, 22, 16, "cmp", 4) +
        text(x - 31, y + 4, "IP", "sm b hot");
    g +=
      rect(x - 20, y - 8, 40, 16, k === 1 ? "bluebox" : "act", 4) +
      text(x, y + 4, CHIP[k], "sm b inv");
  }
  return g;
}

const draw = (a: Opt, b: Opt) => half(false, a) + half(true, b);

const idle = (cnt = [0, 0, 0]): Opt => ({
  pipe: false,
  tls: false,
  route: -1,
  hl: -1,
  cnt,
  chip: null,
  dot: null,
  skew: false,
});

const trail = (l7: boolean, tgt: number): [number, number][] => {
  const c = (l7 ? 174 : 0) + 96;
  const ty = (l7 ? 174 : 0) + SY[tgt] + 17;
  return [
    [124, c],
    [480, c],
    [480, ty],
    [520, ty],
  ];
};

const L4_TGT = L4_NAMES.indexOf(routeL4(REQS)[0]);
const L7_TGT = routeL7(REQS).map(n => L7_NAMES.indexOf(n));
const MOVE = 10;
const FILL = 3;

/** 연결 점이 LB 로 가고, L4 는 B 로 이어지는 선이 굳고 L7 은 LB 에서 멈춘다. */
function connect(): string[] {
  const t4 = trail(false, L4_TGT);
  const t7: [number, number][] = [
    [124, 270],
    [LB_X, 270],
  ];
  const a = moveAlong(t4, MOVE, (x, y) => [x, y] as [number, number]);
  const b = moveAlong(t7, MOVE, (x, y) => [x, y] as [number, number]);
  const frames = a.map((p, i) =>
    draw(
      {
        ...idle(),
        dot: p,
        pipe: p[0] >= 260,
        route: p[0] >= LB_X ? L4_TGT : -1,
      },
      { ...idle(), dot: b[i], pipe: b[i][0] >= 260 }
    )
  );
  const done = (tls: boolean) =>
    draw(
      { ...idle(), pipe: true, route: L4_TGT, hl: L4_TGT, tls },
      { ...idle(), pipe: true, tls }
    );
  return [...frames, done(false), done(true)];
}

/** 요청 칩 하나가 두 방식에서 각자 서버로 날아가고 막대가 찬다. */
function request(k: number, prevA: number[], prevB: number[]): string[] {
  const nextA = prevA.map((n, i) => (i === L4_TGT ? n + 1 : n));
  const nextB = prevB.map((n, i) => (i === L7_TGT[k] ? n + 1 : n));
  const a = moveAlong(trail(false, L4_TGT), MOVE, (x, y) => ({ x, y, k }));
  const b = moveAlong(trail(true, L7_TGT[k]), MOVE, (x, y) => ({ x, y, k }));
  const base: Partial<Opt> = { pipe: true, tls: true };
  const moving = a.map((p, i) =>
    draw(
      {
        ...idle(prevA),
        ...base,
        route: p.x >= LB_X ? L4_TGT : -1,
        chip: p,
        hl: -1,
      },
      {
        ...idle(prevB),
        ...base,
        route: b[i].x >= LB_X ? L7_TGT[k] : -1,
        chip: b[i],
      }
    )
  );
  const mix = (x: number[], y: number[], f: number) =>
    x.map((v, i) => lerp(v, y[i], f));
  const filling = tween(FILL, f =>
    draw(
      {
        ...idle(mix(prevA, nextA, f)),
        ...base,
        route: L4_TGT,
        hl: L4_TGT,
      },
      {
        ...idle(mix(prevB, nextB, f)),
        ...base,
        route: L7_TGT[k],
        hl: L7_TGT[k],
      }
    )
  );
  return [...moving, ...filling];
}

export const viz: NetViz = {
  title: "L4 는 연결을, L7 은 요청을 나눈다",
  label:
    "L4 로드 밸런서는 TCP 연결 단위로, L7 로드 밸런서는 HTTP 요청 단위로 서버를 고르는 과정",
  W: 680,
  H: 340,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    const add = (steps: string[], caption: string) =>
      scenes.push({
        svg: steps[steps.length - 1],
        steps,
        stepMs: 90,
        caption,
      });
    add(
      connect(),
      "연결이 맺어지면 L4 는 서버 B 를 고르고, L7 은 LB 에서 TLS 를 끝냅니다."
    );
    let a = [0, 0, 0];
    let b = [0, 0, 0];
    const caps = [
      "GET /api/orders: L4 는 B, L7 은 api-1 로 갑니다.",
      "GET /img/logo.png: L4 는 또 B, L7 은 static-1 로 갑니다.",
      "POST /api/pay: L4 는 계속 B, L7 은 api-2 로 갑니다.",
    ];
    for (let k = 0; k < REQS.length; k++) {
      add(request(k, a, b), caps[k]);
      a = a.map((n, i) => (i === L4_TGT ? n + 1 : n));
      b = b.map((n, i) => (i === L7_TGT[k] ? n + 1 : n));
    }
    scenes.push({
      svg: draw(
        {
          ...idle(a),
          pipe: true,
          tls: true,
          route: L4_TGT,
          hl: L4_TGT,
          skew: true,
        },
        { ...idle(b), pipe: true, tls: true }
      ),
      caption: "요청 셋이 L4 는 한 서버로 쏠리고, L7 은 경로대로 나뉩니다.",
    });
    return scenes;
  },
};
