import { lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import {
  badge,
  chip,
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

export const VALUES = [7, 4, 9, 2, 6];
/** 인덱스 i 의 원소에 닿기까지 head 에서 next 를 따라가는 횟수. */
export const hopsTo = (i: number) => i;
/** 배열은 시작 위치에서 계산 한 번으로 닿는다. */
export const ARRAY_STEPS = 1;

const A = (i: number): P => ({ x: 150 + 56 * i, y: 70 });
const L = (i: number): P => ({ x: 150 + 100 * i, y: 190 });

type St = {
  head: string;
  shown: number;
  aDot: P | null;
  lDot: P | null;
  aHit: number | null;
  lHit: number | null;
  calc: boolean;
  aCount: number;
  lCount: number;
  seen: number;
};

function draw(s: St): string {
  let g = text(340, 20, s.head, "h");
  g += text(14, 40, "배열", "sm b", "start") + text(150, 31, "base", "sm mut");
  g += text(14, 150, "연결 리스트", "sm b", "start");
  VALUES.forEach((v, i) => {
    if (i >= s.shown) return;
    g +=
      node(A(i), v, s.aHit === i ? "cmp" : "box") +
      text(A(i).x, A(i).y + 32, i, "sm mut");
  });
  g +=
    text(60, 194, "head", "sm b") +
    (s.shown > 0 ? link({ x: 80, y: 190 }, inL(L(0))) : "");
  VALUES.forEach((v, i) => {
    if (i >= s.shown) return;
    if (i < VALUES.length - 1 && i + 1 < s.shown)
      g += link(outR(L(i)), inL(L(i + 1)));
    g += node(L(i), v, s.lHit === i ? "cmp" : "box");
  });
  if (s.shown === VALUES.length) g += nullStub(outR(L(VALUES.length - 1)));
  for (let k = 1; k <= s.seen; k++) g += badge(L(k), k);
  if (s.aCount) g += text(660, 74, "단계 " + s.aCount, "b", "end");
  if (s.lCount) g += text(660, 150, "단계 " + s.lCount, "b", "end");
  if (s.calc)
    g +=
      rect(A(3).x + 14, A(3).y - 41, 100, 18, "box", 9) +
      text(A(3).x + 64, A(3).y - 28, "base + 3 × 크기", "sm b");
  if (s.aDot) g += dot(s.aDot);
  if (s.lDot) g += dot(s.lDot);
  return g;
}

/** 점이 위로 솟았다가 내려앉는 호. */
const jump = (a: P, b: P, t: number): P => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t) - 22 * Math.sin(Math.PI * t),
});
export const TARGET = 3;

const base: St = {
  head: "",
  shown: 5,
  aDot: null,
  lDot: null,
  aHit: null,
  lHit: null,
  calc: false,
  aCount: 0,
  lCount: 0,
  seen: 0,
};

export const viz: NetViz = {
  title: "인덱스로 읽기: 배열은 한 번에, 연결 리스트는 따라가며",
  label:
    "값 5개를 담은 배열과 연결 리스트에서 인덱스 3 번 원소에 닿기까지의 단계 수를 비교하는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 120,
      caption,
    });
    const s1 = frames(5, t =>
      draw({ ...base, head: "같은 값 5개", shown: Math.ceil(5 * t) })
    );
    const s2 = frames(8, t =>
      draw({
        ...base,
        head: "배열",
        aDot: jump(hop(A(0)), hop(A(TARGET)), t),
        aHit: t === 1 ? TARGET : null,
        aCount: t === 1 ? ARRAY_STEPS : 0,
        calc: t === 1,
      })
    );
    const lPath = (i: number) =>
      Array.from({ length: i + 1 }, (_, k) => hop(L(k)));
    const s3 = walk(lPath(3), 5, (d, k) =>
      draw({
        ...base,
        head: "연결 리스트",
        lDot: d,
        lHit: k === 3 ? 3 : null,
        lCount: k,
        seen: k,
      })
    );
    const T = 15;
    const s4 = frames(T, t => {
      const f = Math.min(TARGET - 1e-6, TARGET * t);
      const k = Math.floor(f);
      const lDot = mixP(hop(L(k)), hop(L(k + 1)), f - k);
      const lk = Math.floor(TARGET * t + 1e-9);
      const aj = Math.min(1, t * 3);
      return draw({
        ...base,
        head: "인덱스 " + TARGET,
        aDot: jump(hop(A(0)), hop(A(TARGET)), aj),
        aHit: aj === 1 ? TARGET : null,
        aCount: aj === 1 ? ARRAY_STEPS : 0,
        calc: aj === 1,
        lDot: t === 1 ? hop(L(TARGET)) : lDot,
        lHit: t === 1 ? TARGET : null,
        lCount: lk,
        seen: lk,
      });
    });
    return [
      sc(s1, "같은 값 5개를 배열과 연결 리스트에 담았습니다."),
      sc(s2, "배열은 시작 위치에서 한 번에 건너뜁니다."),
      sc(s3, "연결 리스트는 head 에서 next 를 세 번 따라갑니다."),
      sc(s4, "같은 인덱스 3 번에 배열은 한 단계, 리스트는 세 단계가 듭니다."),
    ];
  },
};
