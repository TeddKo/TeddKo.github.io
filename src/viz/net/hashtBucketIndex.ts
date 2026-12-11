import {
  arrow,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, legend, type Fill } from "./hashtCommon.ts";

/** "ab" 의 String.hashCode 와 HashMap 이 쓰는 칸 번호. 용량 16 기준. */
export const HASH = 97 * 31 + 98;
const CAP = 16;
const SPREAD = HASH ^ (HASH >>> 16);
export const SLOT = SPREAD & (CAP - 1);

const SX = (i: number) => 32 + i * 36;
const BOXES = [
  { x: 110, label: "hashCode()" },
  { x: 250, label: "상위 비트 섞기" },
  { x: 390, label: "비트 AND 15" },
];
const BW = 100;
const BY = 62;
const PY = BY + 5;
const SY = 170;
const START = 20;
const cx = (b: number) => BOXES[b].x + BW / 2 - 26;
const CHW = 52;

type St = {
  head: string;
  on?: number;
  chip?: { x: number; y: number; label: string | number; fill?: Fill };
  stored?: boolean;
  ring?: boolean;
  mark?: boolean;
  high?: { x: number; y: number };
};

function draw(st: St): string {
  let g = text(310, 16, st.head, "b");
  g += arrow(START + CHW, PY + 11, BOXES[0].x - 2, PY + 11, "wire");
  BOXES.forEach((b, i) => {
    if (i) g += arrow(BOXES[i - 1].x + BW, PY + 11, b.x - 2, PY + 11, "wire");
    g += text(b.x + BW / 2, BY - 6, b.label, "sm mut");
    g += rect(b.x, BY, BW, 32, st.on === i ? "cmp" : "soft", 6);
  });
  for (let i = 0; i < CAP; i++) {
    const hit = i === SLOT;
    const cls: Fill = hit && st.ring ? "cmp" : hit && st.stored ? "act" : "box";
    g += rect(SX(i), SY, 32, 36, cls, 4);
    if (hit && (st.stored || st.ring))
      g += text(SX(i) + 16, SY + 23, "ab", cls === "act" ? "b inv" : "b");
    g += text(SX(i) + 16, SY + 54, i, hit && st.mark ? "b" : "sm mut");
  }
  if (st.high) g += chip(st.high.x, st.high.y, "상위 0", "cmp", CHW);
  if (st.chip)
    g += chip(st.chip.x, st.chip.y, st.chip.label, st.chip.fill ?? "act", CHW);
  return (
    g +
    legend(20, 244, [
      ["act", "키와 값"],
      ["cmp", "지나는 중"],
    ])
  );
}

const slide = (
  from: number,
  to: number,
  label: string | number,
  on: number,
  head: string,
  n = 7
) =>
  moveAlong(
    [
      [from, PY],
      [to, PY],
    ],
    n,
    (x, y) => draw({ head, on, chip: { x, y, label } })
  );

export const viz: NetViz = {
  title: "키가 해시를 거쳐 버킷 번호가 되는 모습",
  label:
    "해시 테이블: 키 ab 가 hashCode 와 비트 연산을 거쳐 용량 16 테이블의 1번 버킷으로 가고 조회도 같은 계산으로 닿는 과정",
  W: 620,
  H: 262,
  scenes(): Scene[] {
    const mk = (steps: string[], caption: string, stepMs = 110): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs,
      caption,
    });
    const h1 = "키 ab";
    const s1 = [
      ...slide(START, cx(0), "ab", -1, h1),
      ...tween(2, () =>
        draw({ head: h1, on: 0, chip: { x: cx(0), y: PY, label: HASH } })
      ),
    ];
    const h2 = "정수 " + HASH;
    const mix = { x: cx(1), y: PY + 44 };
    const s2 = [
      ...slide(cx(0), cx(1), HASH, 0, h2),
      ...moveAlong(
        [
          [cx(1) + 90, mix.y + 20],
          [cx(1), mix.y],
        ],
        4,
        (x, y) =>
          draw({
            head: h2,
            on: 1,
            chip: { x: cx(1), y: PY, label: HASH },
            high: { x, y },
          })
      ),
      ...tween(2, () =>
        draw({
          head: h2,
          on: 1,
          chip: { x: cx(1), y: PY, label: HASH },
          high: mix,
        })
      ),
      ...tween(2, () =>
        draw({ head: h2, on: 1, chip: { x: cx(1), y: PY, label: SPREAD } })
      ),
    ];
    const h3 = "용량 " + CAP;
    const s3 = [
      ...slide(cx(1), cx(2), SPREAD, 1, h3),
      ...tween(2, () =>
        draw({ head: h3, on: 2, chip: { x: cx(2), y: PY, label: SLOT } })
      ),
    ];
    const s4 = [
      ...moveAlong(
        [
          [START, PY],
          [cx(2), PY],
          [SX(SLOT) - 10, PY + 50],
          [SX(SLOT) - 10, SY + 7],
        ],
        9,
        (x, y) =>
          draw({
            head: "버킷 " + SLOT,
            mark: true,
            chip: { x, y, label: "ab" },
          })
      ),
      draw({ head: "버킷 " + SLOT, stored: true, mark: true }),
    ];
    const s5 = [
      ...moveAlong(
        [
          [START, PY],
          [cx(2), PY],
          [SX(SLOT) - 10, PY + 50],
          [SX(SLOT) - 10, SY - 28],
        ],
        9,
        (x, y) =>
          draw({
            head: "조회 ab",
            chip: { x, y, label: "ab" },
            stored: true,
            mark: true,
          })
      ),
      draw({ head: "조회 ab", stored: true, ring: true, mark: true }),
    ];
    return [
      mk(s1, "키 ab 가 hashCode 를 지나 정수 " + HASH + " 가 됩니다."),
      mk(s2, "상위 비트 0 이 하위 비트에 섞여도 " + HASH + " 는 그대로입니다."),
      mk(
        s3,
        "용량 16 에서 비트 AND 한 번으로 칸 번호 " + SLOT + " 이 나옵니다."
      ),
      mk(s4, "키 ab 와 값이 " + SLOT + "번 버킷에 저장됩니다."),
      mk(s5, "조회도 같은 계산 한 번으로 " + SLOT + "번 칸에 곧바로 닿습니다."),
    ];
  },
};
