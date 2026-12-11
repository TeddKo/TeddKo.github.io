import {
  arrow,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chainingFrames, CAP } from "../ds/hashChainingFrames.ts";
import { CH, CW, chip, legend, type Fill } from "./hashtCommon.ts";

const placed = chainingFrames().filter(f => f.key !== null);
export const KEYS = placed.map(f => f.key!);
export const AFTER = placed.map(f => f.buckets);
export const COLLIDED = placed.map(f => f.put!.collision);

const BX = 40;
const SX = (j: number) => 96 + j * 68;
const RY = (i: number) => 34 + i * 26;
const QX = 390;
const QY = (i: number) => 44 + i * 34;
const LANE = 330;

type St = {
  chains: number[][];
  pend: number[];
  head: string;
  hl?: number;
  fill?: Map<number, Fill>;
  fly?: { x: number; y: number; key: number };
  ring?: { x: number; y: number; w: number };
  count?: number;
};

function draw(st: St): string {
  let g = text(240, 16, st.head, "b");
  if (st.pend.length) g += text(QX + CW / 2, 30, "대기 키", "sm mut");
  for (const i of st.pend) g += chip(QX, QY(i), KEYS[i]);
  if (st.ring) g += rect(st.ring.x, st.ring.y, st.ring.w, CH + 8, "cmp", 6);
  for (let i = 0; i < CAP; i++) {
    const y = RY(i);
    g +=
      rect(BX, y, 30, CH, st.hl === i ? "cmp" : "box", 4) +
      text(BX + 15, y + 15, i, "b");
    st.chains[i].forEach((k, j) => {
      g += arrow(
        j ? SX(j - 1) + CW : BX + 30,
        y + 11,
        SX(j) - 4,
        y + 11,
        "wire"
      );
      g += chip(SX(j), y, k, st.fill?.get(k) ?? "box");
    });
  }
  if (st.fly) g += chip(st.fly.x, st.fly.y, st.fly.key, "act");
  if (st.count) g += text(296, RY(4) + 15, "비교 " + st.count, "b", "start");
  return (
    g +
    legend(20, 272, [
      ["act", "넣는 키"],
      ["bluebox", "충돌해 이어 붙은 키"],
      ["cmp", "확인 중"],
    ])
  );
}

const empty = () => Array.from({ length: CAP }, () => [] as number[]);

function insert(i: number): string[] {
  const key = KEYS[i];
  const row = key % CAP;
  const before = i ? AFTER[i - 1] : empty();
  const pend = KEYS.map((_, n) => n).filter(n => n > i);
  const head = "키 " + key + " · 버킷 " + row;
  const path: [number, number][] = [
    [QX, QY(i)],
    [LANE, QY(i)],
    [LANE, RY(row)],
    [SX(before[row].length), RY(row)],
  ];
  return [
    ...moveAlong(path, 7, (x, y) =>
      draw({ chains: before, pend, head, fly: { x, y, key } })
    ),
    draw({
      chains: AFTER[i],
      pend,
      head,
      hl: row,
      fill: new Map([[key, COLLIDED[i] ? "bluebox" : "act"]]),
    }),
  ];
}

function lookup(): string[] {
  const key = KEYS[KEYS.length - 1];
  const row = key % CAP;
  const chain = AFTER[AFTER.length - 1][row];
  const stops = [
    { x: BX - 4, w: 38 },
    ...chain.map((_, j) => ({ x: SX(j) - 4, w: CW + 8 })),
  ];
  const out: string[] = [];
  stops.forEach((s, n) => {
    if (!n) return;
    const p = stops[n - 1];
    out.push(
      ...tween(3, t =>
        draw({
          chains: AFTER[AFTER.length - 1],
          pend: [],
          head: key + " 조회 · 버킷 " + row,
          hl: row,
          ring: { x: lerp(p.x, s.x, t), y: RY(row) - 4, w: lerp(p.w, s.w, t) },
          count: t === 1 ? n : n - 1 || undefined,
          fill:
            t === 1 && chain[n - 1] === key
              ? new Map([[key, "act" as Fill]])
              : undefined,
        })
      )
    );
  });
  return out;
}

export const viz: NetViz = {
  title: "키가 해시로 버킷을 찾고 같은 칸이면 사슬에 이어 붙는 모습",
  label:
    "해시 테이블 체이닝: 키 6개가 버킷 8개에 들어가고 같은 버킷이면 연결 리스트로 이어 붙는 과정",
  W: 480,
  H: 290,
  scenes(): Scene[] {
    const groups: [number[], string][] = [
      [[0, 1], "키 12 와 5 가 날아가 4번과 5번 버킷에 자리 잡습니다."],
      [
        [2],
        "키 20 도 4번 버킷으로 가는데 12 가 먼저 있어 그 뒤에 이어 붙습니다.",
      ],
      [
        [3, 4],
        "키 13 은 5번 버킷의 5 뒤에 붙고 키 7 은 빈 7번 버킷에 들어갑니다.",
      ],
      [[5], "키 28 도 4번 버킷이라 사슬이 12, 20, 28 로 길이 3 이 됩니다."],
    ];
    const scenes: Scene[] = groups.map(([idx, caption]) => {
      const steps = idx.flatMap(insert);
      return { svg: steps[steps.length - 1], steps, stepMs: 80, caption };
    });
    const steps = lookup();
    scenes.push({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 100,
      caption:
        "28 을 찾을 때는 4번 버킷에서 12, 20 을 지나 세 번째 칸에서 만납니다.",
    });
    return scenes;
  },
};
