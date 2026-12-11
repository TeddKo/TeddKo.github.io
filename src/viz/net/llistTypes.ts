import { circle, text, type NetViz, type Scene } from "./svg.ts";
import {
  badge,
  dot,
  frames,
  hop,
  inL,
  link,
  mixP,
  node,
  nullStub,
  outR,
  walk,
  type P,
} from "./llistKit.ts";

export const VALUES = [10, 20, 30, 40];
/** 지울 노드의 인덱스. */
export const TARGET = 2;
/** 단일 연결 리스트에서 앞 노드에 닿으려고 head 부터 방문하는 노드 수. */
export const SINGLY_VISITS = TARGET;
/** 이중 연결 리스트에서 손에 든 노드의 앞 노드를 찾으려고 걷는 노드 수. */
export const DOUBLY_VISITS = 0;
export const RING = VALUES.length;

const Y = 130;
const R = (i: number): P => ({ x: 100 + 150 * i, y: Y });
const shift = (p: P, dy: number): P => ({ x: p.x, y: p.y + dy });

type Row = {
  head: string;
  dot: P | null;
  seen: number;
  nextTo: P;
  nextBend: number;
  backTo: P;
  backBend: number;
  dead: boolean;
  hot: boolean;
};

function row(s: Row, doubly: boolean): string {
  const f = doubly ? -9 : 0;
  const b = 9;
  const cls = s.hot ? "wire hot" : "wire";
  const fade = s.dead ? "wire faint" : "wire";
  let g = text(340, 20, s.head, "h");
  g += text(30, Y + 4, "head", "sm b") + link({ x: 50, y: Y }, inL(R(0)));
  g += link(shift(outR(R(0)), f), shift(inL(R(1)), f));
  g += link(shift(outR(R(1)), f), shift(s.nextTo, f), cls, s.nextBend);
  g += link(shift(outR(R(2)), f), shift(inL(R(3)), f), fade);
  g += nullStub(shift(outR(R(3)), f));
  if (doubly) {
    g += link(shift(inL(R(1)), b), shift(outR(R(0)), b));
    g += link(shift(inL(R(2)), b), shift(outR(R(1)), b), fade);
    g += link(shift(inL(R(3)), b), shift(s.backTo, b), cls, s.backBend);
  }
  VALUES.forEach(
    (v, i) => (g += node(R(i), v, i === TARGET && s.dead ? "off" : "box"))
  );
  g += text(
    R(TARGET).x,
    Y + (doubly ? 62 : 42),
    doubly ? "손에 든 노드" : "지울 노드",
    "sm b"
  );
  for (let k = 0; k < s.seen; k++) g += badge(R(k), k + 1);
  if (s.dot) g += dot(s.dot);
  return g;
}

const rowBase = (head: string): Row => ({
  head,
  dot: null,
  seen: 0,
  nextTo: inL(R(TARGET)),
  nextBend: 0,
  backTo: outR(R(TARGET)),
  backBend: 0,
  dead: false,
  hot: false,
});

const CX = 340;
const CY = 145;
const RR = 70;
const ang = (p: number) => ((-90 + 90 * p) * Math.PI) / 180;
const ringP = (p: number, r = RR): P => ({
  x: CX + r * Math.cos(ang(p)),
  y: CY + r * Math.sin(ang(p)),
});
const orbit = (p: number): P => ringP(p, RR + 26);
const trim = (a: P, b: P, d = 18): [P, P] => {
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L };
  return [
    { x: a.x + u.x * d, y: a.y + u.y * d },
    { x: b.x - u.x * d, y: b.y - u.y * d },
  ];
};

function ring(
  head: string,
  d: P | null,
  lap: number | null,
  home: boolean
): string {
  let g = text(340, 20, head, "h");
  for (let k = 0; k < RING; k++) {
    const [a, c] = trim(ringP(k), ringP((k + 1) % RING));
    g += link(a, c);
  }
  VALUES.forEach((v, k) => {
    const c = ringP(k);
    g +=
      circle(c.x, c.y, 16, home && k === 0 ? "cmp" : "box") +
      text(c.x, c.y + 5, v, "b");
  });
  g += text(ringP(0).x + 26, ringP(0).y + 4, "head", "sm b", "start");
  if (lap !== null) g += text(600, 40, "바퀴 " + lap, "b", "end");
  if (home)
    g += text(
      ringP(0).x + 26,
      ringP(0).y - 12,
      "시작 노드로 복귀",
      "sm hot b",
      "start"
    );
  if (d) g += dot(d);
  return g;
}

export const viz: NetViz = {
  title: "단일·이중·원형: 지우는 법과 도는 법",
  label:
    "단일 리스트는 앞 노드까지 걸어가 참조를 고치고 이중 리스트는 노드만 들고 앞뒤 참조를 고치며 원형 리스트는 시작 노드로 돌아오면 한 바퀴가 끝나는 과정",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    const sc = (steps: string[], caption: string, stepMs = 100): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs,
      caption,
    });
    const s1 = walk([hop(R(0)), hop(R(1))], 7, (d, k) =>
      row({ ...rowBase("단일: 앞 노드 찾기"), dot: d, seen: k + 1 }, false)
    );
    const s2 = frames(9, t =>
      row(
        {
          ...rowBase("앞 노드의 화살표 교체"),
          nextTo: mixP(inL(R(TARGET)), inL(R(3)), t),
          nextBend: -70 * t,
          hot: true,
          dead: t === 1,
        },
        false
      )
    );
    const s3a = frames(5, t =>
      row(
        {
          ...rowBase("이중: 노드를 들고 시작"),
          dot: mixP(hop(R(TARGET), -60), hop(R(TARGET)), t),
        },
        true
      )
    );
    const s3b = frames(9, t =>
      row(
        {
          ...rowBase("앞뒤 화살표 교체"),
          dot: hop(R(TARGET)),
          nextTo: mixP(inL(R(TARGET)), inL(R(3)), t),
          nextBend: -70 * t,
          backTo: mixP(outR(R(TARGET)), outR(R(1)), t),
          backBend: 70 * t,
          hot: true,
          dead: t === 1,
        },
        true
      )
    );
    const per = 4;
    const lap: string[] = [];
    for (let i = 0; i <= 2 * RING * per; i++) {
      const p = i / per;
      lap.push(
        ring(
          "원형: 끝이 없습니다",
          orbit(p),
          Math.min(2, Math.floor(p / RING) + 1),
          false
        )
      );
    }
    const stop: string[] = [];
    for (let i = 0; i <= RING * per; i++)
      stop.push(ring("한 바퀴만 돌기", orbit(i / per), null, i === RING * per));
    return [
      sc(s1, "단일 리스트는 앞 노드를 찾으러 head 부터 걷습니다."),
      sc(s2, "앞 노드의 next 를 40 으로 돌리면 30 이 빠집니다."),
      sc(
        [...s3a, ...s3b],
        "이중 리스트는 노드를 든 채 앞뒤 화살표를 고칩니다."
      ),
      sc(lap, "원형 리스트는 마지막 노드가 첫 노드를 가리켜 계속 돕니다.", 70),
      sc(stop, "시작 노드로 돌아오면 한 바퀴가 끝납니다.", 90),
    ];
  },
};
