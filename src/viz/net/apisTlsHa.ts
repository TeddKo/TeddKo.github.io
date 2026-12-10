import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type XY = [number, number];
type Kind = "tls" | "http";

const LANE = 118;
const chip = (x: number, y: number, kind: Kind) =>
  rect(x - 18, y - 9, 36, 18, kind === "tls" ? "act" : "bluebox", 5) +
  text(x, y + 4, kind === "tls" ? "TLS" : "HTTP", "inv b sm");

const dot = (x: number, y: number) => circle(x, y, 6, "act");

const named = (x: number, y: number, w: number, label: string, cls: string) =>
  rect(x, y, w, 44, cls, 6) + text(x + w / 2, y - 6, label, "b");

type Pipe = {
  lb: [string, string];
  srv: [string, string];
  w2: string;
  at: XY;
  kind: Kind;
};

function pipe(p: Pipe): string {
  const [x, y] = p.at;
  return (
    text(340, 18, "TLS 종료 위치", "sm mut") +
    named(16, 96, 90, "클라이언트", "box") +
    named(250, 96, 140, "로드 밸런서", p.lb[0]) +
    named(540, 96, 120, "서버", p.srv[0]) +
    text(320, 160, p.lb[1], "sm") +
    text(600, 160, p.srv[1], "sm") +
    arrow(108, LANE, 248, LANE, "wire hot") +
    arrow(392, LANE, 538, LANE, p.w2) +
    chip(x, y, p.kind) +
    chip(280, 208, "tls") +
    text(304, 212, "암호화", "sm mut", "start") +
    chip(400, 208, "http") +
    text(424, 212, "평문", "sm mut", "start")
  );
}

const run = (
  lb: [string, string],
  srv: [string, string],
  w2: string,
  kindAt: (x: number) => Kind,
  n = 6
) =>
  moveAlong(
    [
      [61, LANE],
      [600, LANE],
    ],
    n,
    (x, y) => pipe({ lb, srv, w2, at: [x, y], kind: kindAt(x) })
  );

type Ha = {
  a: [string, string];
  b: [string, string];
  route: 0 | 1;
  req?: XY;
  hb?: XY;
  vip: 0 | XY;
};

const AY = 78;
const BY = 158;
const VX = 346;

function ha(s: Ha): string {
  const laneY = s.route === 0 ? AY : BY;
  const vip = s.vip === 0 ? [VX, 58] : s.vip;
  return (
    rect(150, 8, 320, 198, "soft", 8) +
    text(310, 24, "가상 IP · keepalived (VRRP)", "sm mut") +
    named(16, 96, 90, "클라이언트", "box") +
    named(520, 96, 130, "서버 풀", "box") +
    rect(190, 46, 180, 64, s.a[0], 6) +
    text(280, 62, "로드 밸런서 A", "b") +
    text(280, 102, s.a[1], "sm") +
    rect(190, 126, 180, 64, s.b[0], 6) +
    text(280, 142, "로드 밸런서 B", "b") +
    text(280, 182, s.b[1], "sm") +
    line(370, 98, 396, 98, "wire faint dash") +
    line(396, 98, 396, 134, "wire faint dash") +
    line(396, 134, 370, 134, "wire faint dash") +
    text(404, 120, "응답 확인", "sm mut", "start") +
    arrow(108, LANE, 188, laneY, "wire hot") +
    arrow(372, laneY, 518, LANE, "wire hot") +
    rect(vip[0] - 17, vip[1] - 8, 34, 16, "act", 5) +
    text(vip[0], vip[1] + 4, "VIP", "inv b sm") +
    (s.hb ? circle(s.hb[0], s.hb[1], 4, "bluebox") : "") +
    (s.req ? dot(s.req[0], s.req[1]) : "")
  );
}

const ON: [string, string] = ["cmp", "활성"];
const WAIT: [string, string] = ["box", "대기"];
const route = (y: number): XY[] => [
  [61, LANE],
  [188, y],
  [372, y],
  [585, LANE],
];

type Geo = {
  head: string;
  dns: boolean;
  q: [XY, XY] | null;
  ans: [XY, XY] | null;
  req: [XY, XY] | null;
  arrived: boolean;
  same: boolean;
};

const C1 = 48;
const C2 = 186;

function geo(g: Geo): string {
  let s =
    text(340, 18, g.head, "b hot") +
    named(16, C1 - 18, 80, "클라이언트", "box") +
    named(16, C2 - 18, 80, "클라이언트", "box") +
    named(540, C1 - 18, 110, "지역 A", g.arrived ? "cmp" : "box") +
    named(540, C2 - 18, 110, "지역 B", g.arrived ? "cmp" : "box") +
    line(98, C1, 538, C1, "wire faint") +
    line(98, C2, 538, C2, "wire faint");
  if (g.dns) {
    s +=
      named(270, 96, 100, "DNS (GSLB)", "cmp") +
      line(98, C1 + 8, 268, 104, "wire faint") +
      line(98, C2 - 8, 268, 132, "wire faint");
  } else {
    s +=
      line(98, C1 + 8, 538, C2 - 8, "wire faint dash") +
      line(98, C2 - 8, 538, C1 + 8, "wire faint dash");
  }
  if (g.same)
    s +=
      rect(573, C1 + 38, 44, 16, "act", 5) +
      text(595, C1 + 50, "같은 IP", "inv b sm") +
      rect(573, C2 + 38, 44, 16, "act", 5) +
      text(595, C2 + 50, "같은 IP", "inv b sm");
  const pair = (p: [XY, XY], f: (x: number, y: number, i: number) => string) =>
    f(p[0][0], p[0][1], 0) + f(p[1][0], p[1][1], 1);
  if (g.q) s += pair(g.q, (x, y) => circle(x, y, 5, "bluebox"));
  if (g.ans)
    s += pair(
      g.ans,
      (x, y, i) =>
        rect(x - 23, y - 9, 46, 18, "act", 5) +
        text(x, y + 4, i ? "주소 B" : "주소 A", "inv b sm")
    );
  if (g.req) s += pair(g.req, (x, y) => dot(x, y));
  return s;
}

const frames = (a: XY, b: XY, n: number): [XY, XY][] =>
  moveAlong([a, b], n, (x, y) => [x, y] as XY).map(
    p => [p, [p[0], p[1]]] as [XY, XY]
  );

const pairMove = (a1: XY, a2: XY, b1: XY, b2: XY, n: number): [XY, XY][] => {
  const u = frames(a1, a2, n).map(p => p[0]);
  const v = frames(b1, b2, n).map(p => p[0]);
  return u.map((p, i) => [p, v[i]] as [XY, XY]);
};

const base: Geo = {
  head: "지역별 다른 주소",
  dns: true,
  q: null,
  ans: null,
  req: null,
  arrived: false,
  same: false,
};

export const viz: NetViz = {
  title: "TLS 종료 위치와 로드 밸런서 이중화",
  label:
    "L7 에서 TLS 를 종료하는 경우, 재암호화, L4 통과, 가상 IP 를 넘겨받는 active-passive 이중화, DNS GSLB 와 Anycast 로 지역을 나누는 과정",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    const mk = (steps: string[], caption: string, stepMs = 130): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs,
      caption,
    });

    const s1 = run(
      ["cmp", "TLS 종료 · 인증서 한곳"],
      ["box", "평문 수신"],
      "wire blue",
      x => (x < 300 ? "tls" : "http")
    );
    const s2 = run(
      ["cmp", "풀고 다시 암호화"],
      ["box", "TLS 수신"],
      "wire hot",
      x => (x < 300 || x > 390 ? "tls" : "http")
    );
    const s3 = run(
      ["box", "TCP 로 통과"],
      ["cmp", "TLS 종료"],
      "wire hot",
      x => (x < 590 ? "tls" : "http")
    );

    const s4 = tween(6, t => t).map((t, i) => {
      const req = moveAlong(route(AY), 6, (x, y) => [x, y] as XY)[i];
      const hb = moveAlong(
        [
          [370, 98],
          [396, 98],
          [396, 134],
          [370, 134],
          [396, 134],
          [396, 98],
          [370, 98],
        ],
        6,
        (x, y) => [x, y] as XY
      )[i];
      return ha({ a: ON, b: WAIT, route: 0, req, hb, vip: 0 });
    });

    const dead: [string, string] = ["off", "응답 없음"];
    const takeover: [string, string] = ["cmp", "가상 IP 인수"];
    const toB = moveAlong(
      [
        [VX, 58],
        [VX, 138],
      ],
      3,
      (x, y) => [x, y] as XY
    );
    const toB2 = moveAlong(route(BY), 3, (x, y) => [x, y] as XY);
    const s5 = [
      ha({ a: ON, b: WAIT, route: 0, req: [120, 100], vip: 0 }),
      ha({ a: dead, b: WAIT, route: 0, req: [186, AY], vip: 0 }),
      ha({ a: dead, b: WAIT, route: 0, req: [140, 96], vip: toB[0] }),
      ha({ a: dead, b: WAIT, route: 0, vip: toB[1] }),
      ha({ a: dead, b: takeover, route: 1, vip: toB[2] }),
      ...[0.3, 0.6, 1].map((_, i) =>
        ha({
          a: dead,
          b: takeover,
          route: 1,
          vip: [VX, 138],
          req: moveAlong(route(BY), 3, (x, y) => [x, y] as XY)[i],
        })
      ),
    ];
    void toB2;

    const c1: XY = [56, C1];
    const c2: XY = [56, C2];
    const d: XY = [320, 117];
    const r1: XY = [595, C1];
    const r2: XY = [595, C2];
    const q = pairMove(c1, d, c2, d, 3);
    const an = pairMove(d, c1, d, c2, 3);
    const rq = pairMove(c1, r1, c2, r2, 3);
    const rq2 = pairMove(c1, r1, c2, r2, 4);
    const s6 = [
      ...q.map(p => geo({ ...base, q: p })),
      ...an.map(p => geo({ ...base, ans: p })),
      ...rq.map((p, i) => geo({ ...base, req: p, arrived: i === 2 })),
      ...rq2.map((p, i) =>
        geo({
          ...base,
          head: "Anycast",
          dns: false,
          same: true,
          req: p,
          arrived: i === 3,
        })
      ),
    ];

    return [
      mk(s1, "TLS 가 LB 에서 풀려 서버에는 평문이 갑니다."),
      mk(s2, "LB 에서 풀린 뒤 서버로 다시 암호화됩니다."),
      mk(
        s3,
        "TLS 를 끝내지 않는 L4 는 암호화된 채 통과시키고 서버가 TLS 를 끝냅니다."
      ),
      mk(s4, "활성 LB 가 요청을 받고 대기 LB 가 지켜봅니다."),
      mk(s5, "활성이 멈추면 대기 LB 가 가상 IP 를 넘겨받습니다."),
      mk(
        s6,
        "DNS 는 지역별 주소를, Anycast 는 같은 IP 로 가까운 지역에 닿습니다.",
        110
      ),
    ];
  },
};
