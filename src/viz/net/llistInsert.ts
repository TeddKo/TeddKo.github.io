import { text, type NetViz, type Scene } from "./svg.ts";
import { insertFrames } from "../ds/linkedInsertFrames.ts";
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

const f = insertFrames();
const MID = f[2].next;

/** head 에서 next 를 따라 닿는 값 순서. */
export function reach(
  next: Record<number, number | null>,
  head = 10
): number[] {
  const out: number[] = [];
  for (let v: number | null = head; v !== null; v = next[v]) out.push(v);
  return out;
}

export const ORDER = reach(f[4].next);

/** 순서를 뒤집어 20 의 next 를 먼저 30 으로 바꾼 상태. */
export const WRONG = reach({ ...MID, 30: null, 20: 30, 40: null });

const POS: Record<number, P> = {
  10: { x: 90, y: 90 },
  20: { x: 230, y: 90 },
  30: { x: 375, y: 175 },
  40: { x: 520, y: 90 },
};

type St = {
  head: string;
  newY: number | null;
  a30: P | null;
  a20: P;
  hot: "" | "a30" | "a20";
  dead: boolean;
  dot: P | null;
  seen: number[];
};

const base = (head: string): St => ({
  head,
  newY: null,
  a30: null,
  a20: inL(POS[40]),
  hot: "",
  dead: false,
  dot: null,
  seen: [],
});

function draw(s: St): string {
  const p30 = s.newY === null ? null : { x: POS[30].x, y: s.newY };
  let g = text(340, 22, s.head, "h");
  for (const v of [10, 20, 40])
    g += node(POS[v], v, v === 40 && s.dead ? "off" : "box");
  if (p30) g += node(p30, 30);
  g += text(24, 94, "head", "sm b") + link({ x: 44, y: 90 }, inL(POS[10]));
  g += link(outR(POS[10]), inL(POS[20]));
  g += link(outR(POS[20]), s.a20, s.hot === "a20" ? "wire hot" : "wire");
  g += nullStub(outR(POS[40]));
  if (p30 && s.a30)
    g += link(outR(p30), s.a30, s.hot === "a30" ? "wire hot" : "wire");
  if (p30 && !s.a30 && s.newY === 175)
    g += text(412, 180, "null", "sm mut", "start");
  if (s.dead) g += text(POS[40].x, 62, "끊김", "sm hot b");
  s.seen.forEach((v, i) => (g += badge(POS[v], i + 1)));
  if (s.dot) g += dot(s.dot);
  return g;
}

const seq = (vs: number[]) => vs.map(v => hop(POS[v]));

const walkSteps = (head: string, st: St, vs: number[], per: number) =>
  walk(seq(vs), per, (d, k) =>
    draw({ ...st, head, dot: d, seen: vs.slice(0, k + 1) })
  );

export const viz: NetViz = {
  title: "연결 리스트 중간 삽입: 포인터 두 개만 바뀝니다",
  label:
    "10, 20, 40 리스트에서 새 노드 30 을 만들어 40 을 가리키게 한 뒤 20 의 화살표를 30 으로 옮기는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 100,
      caption,
    });
    const start = base("삽입 전");
    const withNew = (head: string): St => ({ ...base(head), newY: 175 });
    const s1 = walkSteps("삽입 전", start, [10, 20, 40], 4);
    const s2 = frames(5, t =>
      draw({ ...base("새 노드 생성"), newY: 235 - 60 * t })
    );
    const s3 = frames(5, t =>
      draw({
        ...withNew("새 노드가 먼저 40 을 가리킴"),
        a30: mixP(outR({ x: POS[30].x, y: 175 }), inL(POS[40]), t),
        hot: "a30",
      })
    );
    const full = { ...withNew("20 의 화살표 교체"), a30: inL(POS[40]) };
    const s4 = frames(5, t =>
      draw({ ...full, a20: mixP(inL(POS[40]), inL(POS[30]), t), hot: "a20" })
    );
    const done = { ...full, a20: inL(POS[30]) };
    const s5 = walkSteps("삽입 후", done, ORDER, 3);
    const wrongBase = { ...withNew("순서를 뒤집으면") };
    const w1 = frames(5, t =>
      draw({
        ...wrongBase,
        a20: mixP(inL(POS[40]), inL(POS[30]), t),
        hot: "a20",
        dead: t === 1,
      })
    );
    const wrongEnd = { ...wrongBase, a20: inL(POS[30]), dead: true };
    const w2 = walkSteps("순서를 뒤집으면", wrongEnd, [10, 20, 30], 3);
    return [
      sc(s1, "head 에서 next 를 따라가면 10, 20, 40 입니다."),
      sc(s2, "새 노드 30 은 아직 아무것도 가리키지 않습니다."),
      sc(s3, "첫째, 새 노드가 40 을 가리킵니다."),
      sc(s4, "둘째, 20 의 화살표가 30 으로 옮겨 갑니다."),
      sc(s5, "다시 걸으면 10, 20, 30, 40 순서입니다."),
      sc([...w1, ...w2], "20 을 먼저 바꾸면 40 으로 가는 길이 끊깁니다."),
    ];
  },
};
