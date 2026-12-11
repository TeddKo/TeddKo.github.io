import {
  arrow,
  lerp,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip } from "./stqKit.ts";
import { tag } from "./srchKit.ts";

export const BA = [1, 2, 2, 2, 5];
export const BT = 2;

export type BStep = {
  lo: number;
  hi: number;
  mid: number;
  v: number;
  right: boolean;
  lo2: number;
  hi2: number;
};

/** 반개구간 [lo, hi) 이진 탐색. lower 는 a[mid] < t, upper 는 a[mid] <= t 이면 오른쪽으로 간다. */
export function bound(
  a: number[],
  t: number,
  upper: boolean
): { steps: BStep[]; result: number } {
  let lo = 0;
  let hi = a.length;
  const steps: BStep[] = [];
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    const v = a[mid];
    const right = upper ? v <= t : v < t;
    const lo2 = right ? mid + 1 : lo;
    const hi2 = right ? hi : mid;
    steps.push({ lo, hi, mid, v, right, lo2, hi2 });
    lo = lo2;
    hi = hi2;
  }
  return { steps, result: lo };
}

const BX = 115;
const BW = 90;
const AY = 100;
const bx = (b: number) => BX + b * BW;
const cx = (i: number) => bx(i) + BW / 2;

type St = {
  lo: number;
  hi: number;
  mid: number | null;
  cmp: boolean;
  fill: number;
  top: string;
  lowLabel: string;
  hiLabel: string;
  lines: boolean;
};

const draw = (s: St, head: string) => {
  let g = head;
  g += BA.map((_, i) => {
    const inR = i + 0.5 > s.lo && i + 0.5 < s.hi;
    const cls =
      s.fill && i >= s.lo && i < s.lo + s.fill
        ? "act"
        : s.cmp && inR && s.mid !== null && Math.abs(s.mid - i) < 0.01
          ? "cmp"
          : inR
            ? "box"
            : "off";
    return rect(bx(i) + 3, AY, BW - 6, 40, cls, 6);
  }).join("");
  g += BA.map(
    (v, i) =>
      text(
        cx(i),
        AY + 25,
        v,
        s.fill && i >= s.lo && i < s.lo + s.fill ? "b inv" : "b"
      ) + text(cx(i), AY + 58, i, "sm mut")
  ).join("");
  g +=
    line(bx(s.lo), AY - 8, bx(s.lo), AY + 48, "wire hot") +
    line(bx(s.hi), AY - 8, bx(s.hi), AY + 48, "wire blue") +
    text(bx(s.lo), AY + 76, s.lowLabel, "sm hot b") +
    text(bx(s.hi), AY - 14, s.hiLabel, "sm blue b");
  if (s.mid !== null)
    g +=
      arrow(
        BX + s.mid * BW + BW / 2,
        AY + 116,
        BX + s.mid * BW + BW / 2,
        AY + 84,
        "wire ink"
      ) + text(BX + s.mid * BW + BW / 2, AY + 132, "mid", "sm b");
  return g;
};

const head = (upper: boolean, cmp: string, res: string, resCls: string) =>
  tag(36, "찾는 값", 44, BT) +
  tag(210, "가운데 칸 비교", 76, cmp) +
  tag(430, upper ? "upperBound" : "lowerBound", 70, res, resCls);

const base: St = {
  lo: 0,
  hi: BA.length,
  mid: null,
  cmp: false,
  fill: 0,
  top: "",
  lowLabel: "lo",
  hiLabel: "hi",
  lines: true,
};

function run(upper: boolean, from: number, to: number, prev: St): St[] {
  const { steps } = bound(BA, BT, upper);
  const out: St[] = [];
  let st = prev;
  for (let k = from; k < to; k++) {
    const p = steps[k];
    const x0 = st.mid ?? 0;
    const arrive = tween(3, t => ({
      ...st,
      lo: p.lo,
      hi: p.hi,
      mid: lerp(x0, p.mid, t),
      cmp: t === 1,
      top: t === 1 ? opText(upper, p) : "",
    }));
    const hold = arrive[2];
    const slide = tween(3, t => ({
      ...hold,
      lo: lerp(p.lo, p.lo2, t),
      hi: lerp(p.hi, p.hi2, t),
    }));
    out.push(...arrive, ...slide);
    st = slide[2];
  }
  return out;
}

const opText = (upper: boolean, p: BStep) =>
  upper
    ? p.v + (p.right ? " ≤ " : " > ") + BT
    : p.v + (p.right ? " < " : " ≥ ") + BT;

const scene = (frames: string[], caption: string, stepMs = 90): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs,
  caption,
});

export const viz: NetViz = {
  title: "lower bound 와 upper bound: 경계를 찾습니다",
  label:
    "배열 1, 2, 2, 2, 5 에서 2 의 lower bound 는 인덱스 1, upper bound 는 인덱스 4 이고 둘의 차 3 이 2 의 개수입니다",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const lowR = bound(BA, BT, false);
    const upR = bound(BA, BT, true);
    const out: Scene[] = [];
    const mk = (upper: boolean, ss: St[], res: string | null) =>
      ss.map((s, i) =>
        draw(
          s,
          head(
            upper,
            s.top,
            res !== null && i === ss.length - 1 ? res : "-",
            res !== null && i === ss.length - 1 ? "act" : "box"
          )
        )
      );
    const l1 = run(false, 0, 2, base);
    const l2 = run(false, 2, 3, l1[l1.length - 1]);
    const u1 = run(true, 0, 2, base);
    const u2 = run(true, 2, 3, u1[u1.length - 1]);
    out.push(
      scene(
        mk(false, l1, null),
        "lower bound 는 가운데 칸이 2 이상이면 hi 를 가운데로 당깁니다."
      ),
      scene(
        mk(false, l2, String(lowR.result)),
        "1 < 2 라 lo 가 1 로 가서 hi 와 만나 lower bound 는 인덱스 1 입니다."
      ),
      scene(
        mk(true, u1, null),
        "가운데 칸이 2 이하면 lo 가 오른쪽으로, 5 처럼 크면 hi 가 가운데로 옵니다."
      ),
      scene(
        mk(true, u2, String(upR.result)),
        "lo 와 hi 가 4 에서 만나 upper bound 는 인덱스 4 입니다."
      )
    );
    const lo = lowR.result;
    const up = upR.result;
    const endSt: St = { ...base, lo: up, hi: up, lowLabel: "", hiLabel: "" };
    const slide = tween(5, t => ({
      ...endSt,
      lo: lerp(up, lo, t),
      lowLabel: "lowerBound",
      hiLabel: "upperBound",
    }));
    const count = (n: number) =>
      tag(36, "lowerBound", 70, lo, "box") +
      tag(240, "upperBound", 70, up, "box") +
      tag(440, "개수", 30, n, n === up - lo ? "act" : "box");
    const frames = [
      ...slide.map(s => draw({ ...s, hi: up }, count(0))),
      ...Array.from({ length: up - lo }, (_, k) =>
        draw({ ...slide[4], hi: up, fill: k + 1 }, count(k + 1))
      ),
    ];
    out.push(scene(frames, "두 경계 사이의 칸 3개가 2 의 개수입니다."));
    return out;
  },
};
