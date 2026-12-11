import {
  circle,
  lerp,
  moveAlong,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip } from "./stqKit.ts";
import { ARR } from "../search/arrayData.ts";
import { binaryFrames, TARGET } from "../search/binaryFrames.ts";
import {
  bracket,
  cellX,
  pointer,
  row,
  tag,
  X0,
  CELL,
  type CellCls,
} from "./srchKit.ts";

const AY = 100;
const RX = 574;

type St = {
  lo: number;
  hi: number;
  px: number | null;
  cmp: string;
  mid: number;
  n: number;
  res: string;
  resCls: string;
  dot: [number, number] | null;
};

/** 모델의 프로브 프레임만 추려 범위 전후와 비교 결과를 붙인다. */
export function probes() {
  const fr = binaryFrames(ARR, TARGET).filter(f => f.mid >= 0);
  return fr.map((f, k) => {
    const v = ARR[f.mid];
    const next = fr[k + 1];
    return {
      lo: f.lo,
      hi: f.hi,
      mid: f.mid,
      v,
      op: v === TARGET ? "=" : v < TARGET ? "<" : ">",
      lo2: next ? next.lo : f.lo,
      hi2: next ? next.hi : f.hi,
      steps: f.steps,
    };
  });
}

const draw = (s: St) =>
  tag(36, "찾는 값", 44, TARGET) +
  tag(250, "비교 횟수", 52, s.n) +
  tag(470, "결과 인덱스", 72, s.res, s.resCls) +
  text(X0 + s.lo * CELL + 2, 70, "lo", "sm hot b", "start") +
  text(X0 + (s.hi + 1) * CELL - 2, 70, "hi", "sm hot b", "end") +
  bracket(X0 + s.lo * CELL + 2, X0 + (s.hi + 1) * CELL - 2, 80, 92) +
  row(ARR, AY, (i): CellCls =>
    s.px !== null &&
    i === s.mid &&
    s.res === "-" &&
    i >= s.lo - 0.5 &&
    i <= s.hi + 0.5
      ? "cmp"
      : i === s.mid && s.res !== "-"
        ? "act"
        : i < s.lo - 0.5 || i > s.hi + 0.5
          ? "off"
          : "box"
  ) +
  (s.px === null
    ? ""
    : pointer(s.px, AY + 62, AY + 96) +
      text(s.px, AY + 112, s.cmp ? "mid · " + s.cmp : "mid", "sm b")) +
  (s.dot ? circle(s.dot[0], s.dot[1], 6, "bluebox") : "");

const scene = (steps: St[], caption: string): Scene => {
  const f = steps.map(draw);
  return { svg: f[f.length - 1], steps: f, stepMs: 160, caption };
};

export const viz: NetViz = {
  title: "이진 탐색: 범위를 절반씩 버립니다",
  label:
    "정렬된 16칸 배열에서 lo 와 hi 범위를 좁히며 가운데 칸을 52 와 비교해 4번 만에 인덱스 10 을 찾는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const P = probes();
    const out: Scene[] = [];
    let prev: number | null = null;
    const caps = [
      "가운데 칸 35 가 52 보다 작아 왼쪽 절반이 흐려집니다.",
      "가운데 칸 58 이 52 보다 커서 오른쪽 칸들이 흐려집니다.",
      "가운데 칸 47 이 52 보다 작아 다시 왼쪽이 흐려집니다.",
    ];
    let n = 0;
    P.forEach((p, k) => {
      const last = k === P.length - 1;
      const x0 = prev ?? cellX(0);
      const st = (o: Partial<St>): St => ({
        lo: p.lo,
        hi: p.hi,
        px: cellX(p.mid),
        cmp: "",
        mid: p.mid,
        n,
        res: "-",
        resCls: "box",
        dot: null,
        ...o,
      });
      n = p.steps;
      const arrive = tween(4, t =>
        st({
          px: lerp(x0, cellX(p.mid), t),
          cmp: t === 1 ? ARR[p.mid] + " " + p.op + " " + TARGET : "",
          mid: t === 1 ? p.mid : -1,
          n: t === 1 ? p.steps : p.steps - 1,
        })
      );
      const hold = arrive[3];
      let tail: St[];
      if (last) {
        const found = { ...hold, res: "-" };
        tail = [
          ...moveAlong(
            [
              [X0 + (p.mid + 1) * CELL + 7, AY + 17],
              [X0 + (p.mid + 1) * CELL + 7, 54],
              [RX, 54],
              [RX, 48],
            ],
            6,
            (x, y): St => ({ ...found, dot: [x, y] })
          ),
          { ...found, res: String(p.mid), resCls: "act" },
        ];
      } else {
        tail = tween(4, t => ({
          ...hold,
          lo: lerp(p.lo, p.lo2, t),
          hi: lerp(p.hi, p.hi2, t),
        }));
      }
      out.push(
        scene(
          [...arrive, ...tail],
          last
            ? "4번째 비교에서 52 를 찾아 칸의 인덱스 10 이 결과 칸으로 올라갑니다."
            : caps[k]
        )
      );
      prev = cellX(p.mid);
    });
    return out;
  },
};
