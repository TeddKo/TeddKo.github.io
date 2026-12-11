import {
  circle,
  lerp,
  moveAlong,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip } from "./stqKit.ts";
import { ARR } from "../search/arrayData.ts";
import { linearFrames, TARGET } from "../search/linearFrames.ts";
import { cellX, pointer, row, tag, type CellCls } from "./srchKit.ts";

export const MISS = 90;

const AY = 96;
const RX = 574;

type St = {
  x: number;
  cells: CellCls[];
  n: number;
  res: string;
  resCls: string;
  target: number;
  dot: [number, number] | null;
};

const draw = (s: St) =>
  tag(36, "찾는 값", 44, s.target) +
  tag(250, "비교 횟수", 52, s.n) +
  tag(470, "결과 인덱스", 72, s.res, s.resCls) +
  row(ARR, AY, i => s.cells[i]) +
  pointer(s.x, AY + 58, AY + 92) +
  (s.dot ? circle(s.dot[0], s.dot[1], 6, "bluebox") : "");

const base = (target: number): St => ({
  x: cellX(0) - 40,
  cells: ARR.map((): CellCls => "box"),
  n: 0,
  res: "-",
  resCls: "box",
  target,
  dot: null,
});

/** k 번째 비교로 포인터가 건너가는 중(t<1)과 도착한 상태(t=1). */
function at(target: number, k: number, t: number, hit: boolean): St {
  const from = k ? cellX(k - 1) : cellX(0) - 40;
  return {
    ...base(target),
    x: lerp(from, cellX(k), t),
    n: t < 1 ? k : k + 1,
    cells: ARR.map((_, i): CellCls =>
      i < k ? "off" : i === k && t === 1 ? (hit ? "act" : "cmp") : "box"
    ),
  };
}

function scan(target: number, a: number, b: number): St[] {
  const fr = linearFrames(ARR, target);
  const out: St[] = [];
  for (let k = a; k < b; k++)
    out.push(...tween(2, t => at(target, k, t, fr[k].found >= 0)));
  return out;
}

const scene = (steps: St[], caption: string, stepMs = 120): Scene => {
  const f = steps.map(draw);
  return { svg: f[f.length - 1], steps: f, stepMs, caption };
};

export const viz: NetViz = {
  title: "선형 탐색: 한 칸씩 확인합니다",
  label:
    "배열 16칸을 0번부터 한 칸씩 41 과 비교해 인덱스 8 에서 찾고, 없는 값 90 은 끝까지 확인해 -1 을 얻는 과정",
  W: 680,
  H: 210,
  scenes(): Scene[] {
    const hit = linearFrames(ARR, TARGET);
    const last = hit.length - 1;
    const found = at(TARGET, last, 1, true);
    const fly = moveAlong(
      [
        [cellX(last), AY - 4],
        [cellX(last), 60],
        [RX, 60],
        [RX, 48],
      ],
      6,
      (x, y): St => ({ ...found, dot: [x, y] })
    );
    const done: St = { ...found, res: String(hit[last].found), resCls: "act" };
    const miss = linearFrames(ARR, MISS);
    const m = scan(MISS, 0, miss.length);
    const lastMiss = m[m.length - 1];
    const slide = tween(2, t => ({
      ...lastMiss,
      x: lerp(cellX(miss.length - 1), cellX(miss.length - 1) + 44, t),
      cells: ARR.map((): CellCls => "off"),
    }));
    const gone: St = { ...slide[1], res: "-1", resCls: "off" };
    return [
      scene(
        scan(TARGET, 0, 4),
        "포인터가 0번 칸부터 오른쪽으로 옮겨 가며 칸 값을 41 과 비교합니다."
      ),
      scene(
        scan(TARGET, 4, 8),
        "값이 다른 칸은 흐려지고 비교 횟수가 하나씩 늘어납니다."
      ),
      scene(
        [...scan(TARGET, 8, last + 1), ...fly, done],
        "9번째 비교에서 41 을 찾아 칸의 인덱스 8 이 결과 칸으로 올라갑니다."
      ),
      scene(
        [...m, ...slide, gone],
        "예시로 90 은 16칸을 모두 비교한 뒤 결과가 -1 입니다."
      ),
    ];
  },
};
