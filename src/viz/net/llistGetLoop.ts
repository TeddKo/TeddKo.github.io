import { text, type NetViz, type Scene } from "./svg.ts";
import {
  chip,
  frames,
  hop,
  inL,
  link,
  mixP,
  node,
  outR,
  walk,
  type P,
} from "./llistKit.ts";

export const SIZE = 8;
const Y = 125;
const pos = (i: number): P => ({ x: 70 + 76 * i, y: Y });
const dotAt = (i: number): P => hop(pos(i), -28);

/** get(i) 가 출발하는 끝. 앞쪽 절반이면 first, 뒤쪽 절반이면 last. */
export const startOf = (i: number) => (i < SIZE / 2 ? 0 : SIZE - 1);
/** get(i) 가 걷는 걸음 수. */
export const stepsOf = (i: number) => Math.abs(i - startOf(i));
/** 인덱스 루프가 0 부터 끝까지 get(i) 를 부를 때의 누적 걸음 수. */
export const LOOP_STEPS = Array.from({ length: SIZE }, (_, i) => i).reduce(
  (a, i) => a + stepsOf(i),
  0
);
/** 반복자가 한 번 훑는 걸음 수. */
export const ITER_STEPS = SIZE - 1;

type St = {
  head: string;
  dot: P | null;
  hit: number | null;
  steps: number | null;
  total: number | null;
};

function row(
  s: St,
  n: number,
  at: (i: number) => P,
  gone: number[] = [],
  hot = -1
): string {
  let g = "";
  const live = Array.from({ length: n }, (_, i) => i).filter(
    i => !gone.includes(i)
  );
  live.forEach((v, k) => {
    const nx = live[k + 1];
    if (nx === undefined) return;
    const a = { x: outR(at(v)).x, y: at(v).y - 5 };
    const b = { x: inL(at(nx)).x, y: at(nx).y - 5 };
    g += link(a, b, v === hot ? "wire hot" : "wire");
    g += link({ x: b.x, y: b.y + 10 }, { x: a.x, y: a.y + 10 }, "wire faint");
  });
  return g;
}

function draw(s: St): string {
  let g = text(340, 20, s.head, "h");
  g +=
    chip({ x: pos(0).x, y: 56 }, "first", "box") +
    chip({ x: pos(SIZE - 1).x, y: 56 }, "last", "box");
  g += `<line x1="${pos(0).x}" y1="65" x2="${pos(0).x}" y2="${Y - 17}" class="wire faint" />`;
  g += `<line x1="${pos(SIZE - 1).x}" y1="65" x2="${pos(SIZE - 1).x}" y2="${Y - 17}" class="wire faint" />`;
  g += row(s, SIZE, pos);
  for (let i = 0; i < SIZE; i++) {
    g += node(pos(i), i, s.hit === i ? "cmp" : "box");
    g += text(pos(i).x, Y + 38, "인덱스 " + i, "sm mut");
  }
  if (s.steps !== null) g += text(14, 30, "걸음 " + s.steps, "b", "start");
  if (s.total !== null) g += text(14, 30, "누적 걸음 " + s.total, "b", "start");
  if (s.dot)
    g += `<circle cx="${s.dot.x}" cy="${s.dot.y}" r="7" class="act" />`;
  return g;
}

/** 반복자 장면: 값 0~4 인 노드를 짝수일 때 제자리에서 지운다. */
export const ITER_VALUES = [0, 1, 2, 3, 4];
export const ITER_LEFT = ITER_VALUES.filter(v => v % 2 !== 0);
const ipos = (i: number): P => ({ x: 184 + 76 * i, y: Y });

function drawIter(
  head: string,
  dot: P | null,
  gone: number[],
  ghost: number | null,
  hot: number,
  removed: number
): string {
  let g = text(340, 20, head, "h");
  g += row({ head } as St, ITER_VALUES.length, ipos, gone, hot);
  ITER_VALUES.forEach(v => {
    if (gone.includes(v)) return;
    g += node(ipos(v), v, v === ghost ? "off" : "box");
  });
  g +=
    text(14, 30, "다시 걷기 0", "b", "start") +
    text(14, 50, "제거 " + removed, "b", "start");
  if (dot) g += `<circle cx="${dot.x}" cy="${dot.y}" r="7" class="act" />`;
  return g;
}

export const viz: NetViz = {
  title: "get(i) 와 인덱스 루프, 반복자: 걷는 거리가 달라집니다",
  label:
    "get(i) 가 가까운 끝에서 출발하고 인덱스 루프는 매번 끝에서 다시 걸어 걸음이 쌓이며 반복자는 걷던 자리에서 노드를 지우는 과정",
  W: 680,
  H: 200,
  scenes(): Scene[] {
    const sc = (steps: string[], caption: string, stepMs: number): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs,
      caption,
    });
    const call = (
      i: number,
      per: number,
      head: string,
      base: number | null
    ): string[] => {
      const s = startOf(i);
      const d = s === 0 ? 1 : -1;
      const path = Array.from({ length: stepsOf(i) + 1 }, (_, k) =>
        dotAt(s + d * k)
      );
      return walk(path, per, (p, k) =>
        draw({
          head,
          dot: p,
          hit: k === stepsOf(i) ? i : null,
          steps: base === null ? k : null,
          total: base === null ? null : base + k,
        })
      );
    };
    const transit = (
      from: number,
      to: number,
      n: number,
      head: string,
      base: number | null
    ): string[] =>
      frames(n, t =>
        draw({
          head,
          dot: mixP(dotAt(from), dotAt(to), t),
          hit: null,
          steps: base === null ? 0 : null,
          total: base,
        })
      );
    const s1: string[] = [];
    const gets = [1, 6, 3];
    gets.forEach((i, n) => {
      const head = "get(" + i + ")";
      if (n > 0) {
        const prev = gets[n - 1];
        s1.push(...transit(prev, startOf(i), 4, "get(" + prev + ")", null));
      }
      s1.push(...call(i, 3, head, null));
    });
    const s2: string[] = [];
    let cum = 0;
    for (let i = 0; i < SIZE; i++) {
      const head = "get(" + i + ")";
      if (i > 0)
        s2.push(...transit(i - 1, startOf(i), 2, "get(" + (i - 1) + ")", cum));
      s2.push(...call(i, 2, head, cum));
      cum += stepsOf(i);
    }
    const s3: string[] = [];
    const gone: number[] = [];
    let removed = 0;
    const H = "반복자: remove()";
    const stay = (v: number) => hop(ipos(v), -28);
    s3.push(drawIter(H, stay(0), gone, null, -1, 0));
    ITER_VALUES.forEach((v, k) => {
      if (k > 0)
        for (let i = 1; i <= 3; i++)
          s3.push(
            drawIter(
              H,
              mixP(stay(k - 1), stay(k), i / 3),
              gone,
              null,
              -1,
              removed
            )
          );
      if (v % 2 === 0) {
        s3.push(drawIter(H, stay(v), gone, v, -1, removed));
        s3.push(drawIter(H, stay(v), gone, v, -1, removed));
        gone.push(v);
        removed++;
        s3.push(
          drawIter(H, stay(v), gone, null, v === 0 ? -1 : v - 1, removed)
        );
        s3.push(drawIter(H, stay(v), gone, null, -1, removed));
      }
    });
    s3.push(
      drawIter(
        "결과 [" + ITER_LEFT.join(", ") + "]",
        null,
        gone,
        null,
        -1,
        removed
      )
    );
    return [
      sc(
        s1,
        "get(i) 는 가까운 끝에서 출발해 가운데일수록 걸음이 늘어납니다.",
        100
      ),
      sc(s2, "인덱스 루프는 get(i) 마다 끝에서 다시 걸어 걸음이 쌓입니다.", 70),
      sc(
        s3,
        "반복자는 걷던 자리에서 짝수 노드를 지우고 그대로 다음으로 갑니다.",
        100
      ),
    ];
  },
};
