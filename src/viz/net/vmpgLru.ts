import {
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import {
  fifoFaults,
  FRAMES,
  lruFrames,
  optFaults,
  REFS,
} from "../vm/lruFrames.ts";
import { chip, hold, type Chip } from "./vmpgKit.ts";

const F = lruFrames();
export const GROUPS: [number, number][] = [
  [0, 7],
  [7, 14],
  [14, 20],
];

/** 참조 t 직전과 직후의 프레임·최근 사용 순서. */
export function step(t: number) {
  const after = F[t + 1];
  const slots = after.grid[t];
  const before =
    t === 0 ? Array<number | null>(FRAMES).fill(null) : F[t].grid[t - 1];
  const victim =
    !after.hit && before[after.slot] !== null ? before[after.slot] : null;
  return {
    page: REFS[t],
    hit: after.hit,
    slot: after.slot,
    slots,
    before,
    victim,
    recency: after.recency,
    recencyBefore: t === 0 ? [] : F[t].recency,
    faults: after.faults,
  };
}

const CX0 = 40;
const CW = 30;
const sx = (f: number) => 130 + 100 * f;
const RX = (i: number) => 150 + 56 * i;
const SY = 147;

type St = {
  cur: number;
  done: number;
  slots: (number | null)[];
  hl: number;
  recency: { p: number; x: number }[];
  faults: number;
  evicted: number | null;
  chips: Chip[];
};

function draw(st: St): string {
  let g = text(CX0, 28, "참조열", "sm mut", "start");
  REFS.forEach((p, i) => {
    g +=
      rect(CX0 + i * CW, 36, CW - 2, 24, st.cur === i ? "cmp" : "box", 4) +
      text(CX0 + i * CW + (CW - 2) / 2, 52, p, "mono sm b");
    if (i < st.done) {
      const f = F[i + 1].hit ? "H" : "F";
      g += text(
        CX0 + i * CW + (CW - 2) / 2,
        76,
        f,
        "sm b " + (f === "H" ? "blue" : "hot")
      );
    }
  });
  g += text(20, 151, "프레임 3개", "sm mut", "start");
  st.slots.forEach((p, f) => {
    g += rect(
      sx(f),
      118,
      90,
      58,
      st.hl === f ? "cmp" : p === null ? "soft" : "panel",
      8
    );
    if (p !== null) g += chip({ x: sx(f) + 45, y: SY, w: 50, label: p });
  });
  g +=
    text(565, 108, "내보낸 페이지", "sm mut") +
    rect(470, 118, 190, 58, "soft", 8);
  if (st.evicted !== null)
    g += chip({ x: 500, y: SY, w: 50, label: st.evicted });
  g +=
    text(20, 232, "최근 사용 순서", "sm mut", "start") +
    (st.recency.length === FRAMES
      ? text(RX(0), 211, "교체 후보", "sm hot b")
      : "") +
    text(RX(2), 211, "최근", "sm mut");
  g += st.recency
    .map(r => chip({ x: r.x, y: 228, w: 44, label: r.p }))
    .join("");
  g +=
    text(500, 233, "폴트", "mut", "start") +
    text(540, 234, st.faults, "h hot", "start");
  return g + st.chips.map(chip).join("");
}

const N4 = 3;
const empty = (): St => ({
  cur: -1,
  done: 0,
  slots: Array(FRAMES).fill(null),
  hl: -1,
  recency: [],
  faults: 0,
  evicted: null,
  chips: [],
});

function refSteps(
  t: number,
  evicted: number | null
): { steps: string[]; evicted: number | null } {
  const s = step(t);
  const base = t === 0 ? 0 : F[t].faults;
  const x0 = CX0 + t * CW + (CW - 2) / 2;
  const to = sx(s.slot) + 45;
  const path: [number, number][] = [
    [x0, 66],
    [to, 100],
    [to, SY],
  ];
  const kind = s.hit ? "bluebox" : "act";
  const vpath: [number, number][] = [
    [to, SY],
    [to, 192],
    [500, 192],
    [500, SY],
  ];
  const posBefore = new Map(s.recencyBefore.map((p, i) => [p, RX(i)]));
  const posAfter = new Map(s.recency.map((p, i) => [p, RX(i)]));
  const moving = moveAlong(path, N4, (x, y) => [x, y] as [number, number]);
  const vmoving = moveAlong(vpath, N4, (x, y) => [x, y] as [number, number]);
  const steps = moving.map(([x, y], k) => {
    const last = k === N4 - 1;
    const f = (k + 1) / N4;
    const slots = last
      ? s.slots
      : s.slots.map((p, i) => (i === s.slot ? s.before[i] : p));
    const showSlots =
      s.victim !== null && !last
        ? slots.map((p, i) => (i === s.slot ? null : p))
        : slots;
    const recency = s.recency
      .filter(p => posBefore.has(p) || last)
      .map(p => ({
        p,
        x: lerp(posBefore.get(p) ?? posAfter.get(p)!, posAfter.get(p)!, f),
      }));
    const chips: Chip[] = [];
    if (!last) chips.push({ x, y, w: 50, label: s.page, kind });
    if (s.victim !== null && !last)
      chips.push({
        x: vmoving[k][0],
        y: vmoving[k][1],
        w: 50,
        label: s.victim,
      });
    return draw({
      cur: last ? -1 : t,
      done: last ? t + 1 : t,
      slots: showSlots,
      hl: last && s.hit ? s.slot : -1,
      recency,
      faults: last ? s.faults : base,
      evicted: last && s.victim !== null ? s.victim : evicted,
      chips,
    });
  });
  return {
    steps: [...steps, steps[steps.length - 1]],
    evicted: s.victim !== null ? s.victim : evicted,
  };
}

const bars = (f: number): string => {
  const rows: [string, number, string][] = [
    ["OPT", optFaults(), "box"],
    ["LRU", F.at(-1)!.faults, "act"],
    ["FIFO", fifoFaults(), "box"],
  ];
  let g = text(
    340,
    30,
    "폴트 수 (참조 " + REFS.length + "번, 프레임 " + FRAMES + "개)",
    "h"
  );
  rows.forEach(([name, v, k], i) => {
    const y = 60 + i * 56;
    const w = v * 28 * f;
    g +=
      text(70, y + 19, name, "mono b", "end") +
      rect(80, y, Math.max(w, 1), 28, k, 4);
    if (f === 1) g += text(80 + w + 10, y + 20, v, "h", "start");
  });
  return g;
};

export const viz: NetViz = {
  title: "LRU 페이지 교체 따라가기",
  label:
    "참조열 20 개를 프레임 3 개에 넣으며 가장 오래 쓰이지 않은 페이지를 내보내는 과정과 FIFO, OPT 와의 폴트 수 비교",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    let ev: number | null = null;
    const captions = [
      "빈 프레임이 차면 목록 맨 왼쪽 페이지가 나갑니다.",
      "히트인 페이지는 목록 오른쪽 끝으로 옮겨 갑니다.",
      "참조열 끝까지 폴트를 세어 갑니다.",
    ];
    GROUPS.forEach(([a, b], gi) => {
      const steps: string[] = gi === 0 ? hold(1, draw(empty())) : [];
      for (let t = a; t < b; t++) {
        const r = refSteps(t, ev);
        steps.push(...r.steps);
        ev = r.evicted;
      }
      scenes.push({
        svg: steps[steps.length - 1],
        steps,
        stepMs: 80,
        caption: captions[gi],
      });
    });
    const fin = [...tween(4, f => bars(f)), ...hold(1, bars(1))];
    scenes.push({
      svg: fin[fin.length - 1],
      steps: fin,
      stepMs: 80,
      caption:
        "폴트는 OPT " +
        optFaults() +
        ", LRU " +
        F.at(-1)!.faults +
        ", FIFO " +
        fifoFaults() +
        " 번입니다.",
    });
    return scenes;
  },
};
