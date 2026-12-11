import {
  arrow,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { probingFrames, CAP } from "../ds/hashProbingFrames.ts";
import { chip, legend, type Fill } from "./hashtCommon.ts";

const done = probingFrames().filter(f => f.stored);
export const KEYS = done.map(f => f.key!);
export const PROBES = done.map(f => f.probes);
export const SLOTS = done.map(f => f.slots);
export const FINAL = SLOTS[SLOTS.length - 1];
export const CLUSTER = FINAL.filter(v => v !== null).length;

const SX = (i: number) => 50 + i * 70;
const TX = (i: number) => SX(i) + 8;
const SY = 130;
const HY = 84;
const QY = 24;
const ARCY = HY - 24;
const PX = (i: number) => 96 + i * 46;
const NONE: (number | null)[] = Array(CAP).fill(null);
export const WIPED = FINAL.map((v, i) => (i === 6 ? null : v));

type St = {
  slots: (number | null)[];
  head: string;
  pend?: number[];
  probe?: number;
  stored?: number;
  found?: number;
  dim?: number;
  arc?: { from: number; to: number };
  cluster?: number;
  tomb?: number;
  fly?: { x: number; y: number; key: number; fill?: Fill };
  note?: { i: number; label: string; hot?: boolean };
};

function draw(st: St): string {
  let g = text(310, 14, st.head, "b");
  if (st.pend?.length) g += text(20, QY + 15, "대기 키", "sm mut", "start");
  for (const i of st.pend ?? []) g += chip(PX(i), QY, KEYS[i]);
  if (st.arc) {
    const a = TX(st.arc.from) + 20;
    const b = TX(st.arc.to) + 20;
    g +=
      line(a, HY, a, ARCY + 11, "wire dash") +
      line(a, ARCY + 11, b, ARCY + 11, "wire dash") +
      arrow(b, ARCY + 11, b, HY - 2, "wire dash") +
      text((a + b) / 2, ARCY - 6, st.arc.from + "→" + st.arc.to, "b");
  }
  for (let i = 0; i < CAP; i++) {
    const v = st.slots[i];
    const cls: Fill =
      st.tomb === i || st.dim === i
        ? "off"
        : st.probe === i
          ? "cmp"
          : st.found === i
            ? "bluebox"
            : st.stored === i
              ? "act"
              : v === null
                ? "soft"
                : "box";
    g += rect(SX(i), SY, 56, 40, cls, 6);
    if (st.tomb === i) g += text(SX(i) + 28, SY + 25, "삭제", "sm mut");
    else if (v !== null)
      g += text(
        SX(i) + 28,
        SY + 25,
        v,
        st.stored === i || st.found === i ? "b inv" : "b"
      );
    g += text(SX(i) + 28, 188, i, "sm mut");
  }
  if (st.note)
    g += text(
      SX(st.note.i) + 28,
      208,
      st.note.label,
      st.note.hot ? "b hot" : "b"
    );
  if (st.cluster) {
    const a = SX(4);
    const b = SX(CAP - 1) + 56;
    const c = SX(1) + 56;
    const d = SX(0);
    g +=
      line(a, 196, b, 196) +
      line(a, 192, a, 196) +
      line(b, 192, b, 196) +
      line(d, 196, c, 196) +
      line(d, 192, d, 196) +
      line(c, 192, c, 196);
    if (st.cluster > 1)
      g +=
        line(b, 196, b, 214, "wire dash") +
        line(b, 214, d, 214, "wire dash") +
        line(d, 214, d, 196, "wire dash");
    if (st.cluster > 2)
      g += text((b + d) / 2, 232, "클러스터 " + CLUSTER + "칸", "b");
  }
  if (st.fly) g += chip(st.fly.x, st.fly.y, st.fly.key, st.fly.fill ?? "act");
  return (
    g +
    legend(20, 252, [
      ["act", "넣는 키"],
      ["cmp", "확인 중"],
      ["soft", "빈 칸"],
      ["off", "지워진 칸"],
      ["bluebox", "조회 키"],
    ])
  );
}

type Base = (extra: Partial<St>) => string;

/** probes 를 따라 칩이 칸 위를 한 칸씩 건너뛰며 칸마다 확인 표시를 건다. */
function walk(
  base: Base,
  key: number,
  probes: number[],
  prefix: string,
  fill?: Fill
): string[] {
  const out: string[] = [];
  probes.forEach((p, n) => {
    const head = prefix + (n + 1);
    out.push(base({ head, probe: p, fly: { x: TX(p), y: HY, key, fill } }));
    if (n < probes.length - 1) {
      const q = probes[n + 1];
      const wrap = q < p;
      out.push(
        ...moveAlong(
          wrap
            ? [
                [TX(p), HY],
                [TX(p), ARCY],
                [TX(q), ARCY],
                [TX(q), HY],
              ]
            : [
                [TX(p), HY],
                [TX(q), HY],
              ],
          wrap ? 6 : 2,
          (x, y) =>
            base({
              head,
              arc: wrap ? { from: p, to: q } : undefined,
              fly: { x, y, key, fill },
            })
        ).slice(0, -1)
      );
    }
  });
  return out;
}

function insert(i: number): string[] {
  const key = KEYS[i];
  const probes = PROBES[i];
  const last = probes[probes.length - 1];
  const pend = KEYS.map((_, n) => n).filter(n => n > i);
  const before = i ? SLOTS[i - 1] : NONE;
  const base: Base = extra => draw({ slots: before, pend, head: "", ...extra });
  return [
    ...moveAlong(
      [
        [PX(i), QY],
        [PX(i), HY],
        [TX(probes[0]), HY],
      ],
      5,
      (x, y) =>
        base({
          head: "키 " + key + " · 시작 " + probes[0] + "번",
          fly: { x, y, key },
        })
    ),
    ...walk(base, key, probes, "키 " + key + " · 탐사 "),
    ...moveAlong(
      [
        [TX(last), HY],
        [TX(last), SY + 9],
      ],
      1,
      (x, y) =>
        base({
          head: "키 " + key + " · 탐사 " + probes.length,
          fly: { x, y, key },
        })
    ),
    draw({
      slots: SLOTS[i],
      stored: last,
      pend,
      head: "키 " + key + " · 탐사 " + probes.length,
    }),
  ];
}

/** 28 이 들어간 뒤 차 있는 칸을 묶는 띠가 차례로 그려진다. */
function cluster(): string[] {
  const at = (c: number) =>
    draw({ slots: FINAL, head: "이웃한 칸이 찬 구간", cluster: c });
  return [1, 1, 2, 2, 3, 3, 3, 3, 3, 3].map(at);
}

const FIND = KEYS[KEYS.length - 1];

function wipe(): string[] {
  const probes = PROBES[PROBES.length - 1].slice(0, 3);
  const base: Base = extra => draw({ slots: WIPED, head: "", ...extra });
  const out = [
    draw({ slots: FINAL, dim: 6, head: "20 삭제" }),
    draw({ slots: WIPED, head: "20 삭제" }),
    ...moveAlong(
      [
        [TX(4), QY],
        [TX(4), HY],
      ],
      2,
      (x, y) =>
        base({
          head: FIND + " 조회",
          fly: { x, y, key: FIND, fill: "bluebox" },
        })
    ),
    ...walk(base, FIND, probes, FIND + " 조회 · 탐사 ", "bluebox"),
  ];
  out.push(
    draw({
      slots: WIPED,
      probe: 6,
      head: FIND + " 조회 · 탐사 3",
      fly: { x: TX(6), y: HY, key: FIND, fill: "bluebox" },
      note: { i: 6, label: "없음", hot: true },
    })
  );
  return out;
}

function tomb(): string[] {
  const probes = PROBES[PROBES.length - 1];
  const base: Base = extra =>
    draw({ slots: WIPED, tomb: 6, head: "", ...extra });
  const out = [
    ...moveAlong(
      [
        [TX(4), QY],
        [TX(4), HY],
      ],
      2,
      (x, y) =>
        base({
          head: FIND + " 조회",
          fly: { x, y, key: FIND, fill: "bluebox" },
        })
    ),
    ...walk(base, FIND, probes, FIND + " 조회 · 탐사 ", "bluebox"),
  ];
  out.push(
    draw({
      slots: WIPED,
      tomb: 6,
      found: 1,
      head: FIND + " 조회 · 탐사 6",
      fly: { x: TX(1), y: HY, key: FIND, fill: "bluebox" },
      note: { i: 1, label: "찾음" },
    })
  );
  return out;
}

export const viz: NetViz = {
  title: "칸이 차 있으면 다음 칸으로 넘어가는 선형 탐사",
  label:
    "선형 탐사: 키가 들어갈 칸이 차 있으면 다음 칸을 차례로 확인하고 배열 끝을 넘으면 0번으로 돌아가는 과정",
  W: 620,
  H: 270,
  scenes(): Scene[] {
    const groups: [number[], string][] = [
      [
        [0, 1, 2],
        "12 와 5 는 제자리 칸에 들어가고 20 은 4번과 5번이 차 있어 6번 칸에 들어갑니다.",
      ],
      [
        [3, 4],
        "13 은 5번과 6번을 지나 7번에, 7 은 제자리가 차 있어 끝을 넘어 0번에 들어갑니다.",
      ],
      [
        [5],
        "28 은 4번부터 여섯 칸을 확인해 1번에 들어가고 이웃한 칸들이 한 덩어리가 됩니다.",
      ],
    ];
    const scenes: Scene[] = groups.map(([idx, caption]) => {
      const steps = idx.flatMap(insert);
      if (idx.includes(KEYS.length - 1)) steps.push(...cluster());
      return { svg: steps[steps.length - 1], steps, stepMs: 45, caption };
    });
    const a = wipe();
    const b = tomb();
    scenes.push({
      svg: a[a.length - 1],
      steps: a,
      stepMs: 45,
      caption:
        "예를 들어 20 을 지워 6번 칸을 그냥 비우면 28 조회는 6번에서 멈춰 없음으로 끝납니다.",
    });
    scenes.push({
      svg: b[b.length - 1],
      steps: b,
      stepMs: 45,
      caption:
        "빈 칸 대신 삭제 표시를 남기면 조회가 6번 칸을 지나 1번에서 28 을 찾습니다.",
    });
    return scenes;
  },
};
