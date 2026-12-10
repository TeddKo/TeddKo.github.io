import {
  arrow,
  circle,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

/** d: c 는 클라이언트 → 서버, s 는 서버 → 클라이언트. x0 는 출발, x1 은 도착 위치. */
export type Msg = {
  d: "c" | "s";
  x0: number;
  x1: number;
  step: number;
  trailer?: boolean;
};
export type Row = { name: string; sig: string; msgs: Msg[] };

const c = (x0: number, x1: number, step: number): Msg => ({
  d: "c",
  x0,
  x1,
  step,
});
const s = (x0: number, x1: number, step: number): Msg => ({
  d: "s",
  x0,
  x1,
  step,
});
const t = (x0: number, x1: number, step: number): Msg => ({
  d: "s",
  x0,
  x1,
  step,
  trailer: true,
});

export const ROWS: Row[] = [
  {
    name: "Unary",
    sig: "rpc GetUser(UserReq) returns (User)",
    msgs: [c(90, 150, 0), s(170, 230, 1), t(200, 260, 1)],
  },
  {
    name: "Server streaming",
    sig: "rpc ListOrders(OrderReq) returns (stream Order)",
    msgs: [
      c(90, 150, 0),
      s(170, 230, 1),
      s(210, 270, 2),
      s(250, 310, 2),
      t(280, 340, 2),
    ],
  },
  {
    name: "Client streaming",
    sig: "rpc Upload(stream Chunk) returns (UploadSummary)",
    msgs: [
      c(90, 150, 0),
      c(130, 190, 1),
      c(170, 230, 1),
      s(250, 310, 2),
      t(280, 340, 2),
    ],
  },
  {
    name: "Bidirectional streaming",
    sig: "rpc Chat(stream ChatMsg) returns (stream ChatMsg)",
    msgs: [
      c(90, 150, 0),
      c(150, 210, 1),
      s(160, 220, 1),
      c(200, 260, 2),
      s(220, 280, 2),
      s(270, 330, 2),
      t(300, 360, 2),
    ],
  },
];

/** 각 행의 마지막 메시지는 트레일러(grpc-status: 0) 여야 한다. */
export const trailerOk = (r: Row) => r.msgs[r.msgs.length - 1].trailer === true;
export const clientCount = (r: Row) => r.msgs.filter(m => m.d === "c").length;
export const serverCount = (r: Row) =>
  r.msgs.filter(m => m.d === "s" && !m.trailer).length;

const A = 130;
const B = 550;
const YC = 104;
const YS = 152;
const M = 4;
const GAP = 2;
const SP = 16;
const SM = 80;

type Slot = { m: Msg; start: number };

/** 이전 단계 메시지가 다 도착한 뒤 다음 단계가 출발하고, 트레일러는 마지막에 간다. */
function schedule(r: Row): Slot[] {
  const out: Slot[] = [];
  let step = -1;
  let base = 0;
  let idx = 0;
  for (const m of r.msgs.filter(x => !x.trailer)) {
    if (m.step !== step) {
      step = m.step;
      base = out.length ? Math.max(...out.map(s => s.start)) + M : 0;
      idx = 0;
    }
    out.push({ m, start: base + idx++ * GAP });
  }
  const t = r.msgs.find(x => x.trailer)!;
  out.push({ m: t, start: Math.max(...out.map(s => s.start)) + M });
  return out;
}

const total = (r: Row) => Math.max(...schedule(r).map(s => s.start)) + M;

const stage = (head: string, name: string, over: string, on = false) =>
  text(20, 24, head, "mono sm", "start") +
  text(660, 24, name, "b hot", "end") +
  rect(20, 72, 90, 110, "box", 8) +
  text(65, 132, "클라이언트", "b") +
  rect(570, 72, 90, 110, "box", 8) +
  text(615, 132, "서버", "b") +
  rect(A - 10, 78, B - A + 20, 98, on ? "cmp" : "panel", 8) +
  text(340, 196, "HTTP/2 스트림 1개", "sm mut") +
  arrow(A, YC, B, YC, "wire faint") +
  arrow(B, YS, A, YS, "wire faint") +
  over;

/** 프레임 f 에서 메시지 점이 날아가는 중이거나 도착해 쌓인 모습. */
function frameAt(r: Row, name: string, f: number): string {
  const sl = schedule(r);
  let g = "";
  let kc = 0;
  let ks = 0;
  for (const { m, start } of sl) {
    const t = Math.min(1, Math.max(0, (f - start + 1) / M));
    if (f < start) {
      if (!m.trailer) m.d === "c" ? kc++ : ks++;
      continue;
    }
    if (m.trailer) {
      const x1 = A + SP * ks + 64;
      const x = B + (x1 - B) * t;
      g +=
        rect(x - 52, YS - 13, 104, 26, "off", 6) +
        text(x, YS + 4, "grpc-status: 0", "mono sm");
    } else if (m.d === "c") {
      const x = A + (B - SP * kc - A) * t;
      g += circle(x, YC, 6, "act");
      kc++;
    } else {
      const x = B + (A + SP * ks - B) * t;
      g += circle(x, YS, 6, "bluebox");
      ks++;
    }
  }
  return stage(r.sig, name, g);
}

const legend = () =>
  circle(40, 232, 6, "act") +
  text(52, 236, "요청 메시지", "sm mut", "start") +
  circle(160, 232, 6, "bluebox") +
  text(172, 236, "응답 메시지", "sm mut", "start") +
  rect(280, 221, 44, 22, "off", 6) +
  text(332, 236, "트레일러", "sm mut", "start");

const CAPS = [
  "요청 하나에 응답 하나가 오고 트레일러로 끝납니다.",
  "요청 하나에 응답이 여러 개 이어지고 트레일러로 끝납니다.",
  "청크를 여러 개 보내면 보통 다 받은 뒤 응답 하나가 옵니다.",
  "양쪽이 서로 독립적으로 보내다 트레일러로 끝납니다.",
];

function call(i: number): Scene {
  const r = ROWS[i];
  const steps = Array.from(
    { length: total(r) },
    (_, k) => frameAt(r, r.name, k) + legend()
  );
  return {
    svg: steps[steps.length - 1],
    steps,
    stepMs: SM,
    caption: CAPS[i],
  };
}

function wrap(): Scene {
  const tags: [string, number][] = [
    ["헤더", 200],
    ["메시지들", 340],
    ["트레일러", 480],
  ];
  const draw = (x: number) => {
    let g = "";
    for (const [s, cx] of tags)
      g +=
        rect(cx - 45, 114, 90, 24, x >= cx - 6 ? "cmp" : "box", 6) +
        text(cx, 131, s, "b");
    return stage(
      "HTTP/2 연결",
      "호출 하나",
      g + rect(A + 10, 148, x - A - 10, 6, "cmp", 3),
      true
    );
  };
  const steps = moveAlong(
    [
      [A + 10, YC],
      [B - 10, YC],
    ],
    9,
    x => draw(x)
  );
  return {
    svg: steps[steps.length - 1],
    steps,
    stepMs: SM,
    caption:
      "네 가지 모두 스트림 하나 위의 헤더, 메시지, 트레일러가 차례로 흐릅니다.",
  };
}

export const viz: NetViz = {
  title: "gRPC 호출 네 가지",
  label:
    "gRPC 의 Unary, Server streaming, Client streaming, Bidirectional streaming 호출에서 메시지가 오가는 순서",
  W: 680,
  H: 256,
  scenes(): Scene[] {
    return [...ROWS.map((_, i) => call(i)), wrap()];
  },
};
