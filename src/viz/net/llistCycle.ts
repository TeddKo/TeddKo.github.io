import {
  circle,
  lerp,
  line,
  moveAlong,
  path,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { cycleFrames, nextOf } from "../ds/linkedCycleFrames.ts";
import { chip, frames, link, type P } from "./llistKit.ts";

const F = cycleFrames();
export const MEET_ROUND = F[F.length - 1].round;
export const MEET_NODE = F[F.length - 1].slow;

const R = 16;
const CX = 440;
const CY = 145;
const RING = 95;
const POS: Record<number, P> = {
  1: { x: 90, y: CY },
  2: { x: 210, y: CY },
};
for (let k = 3; k <= 8; k++) {
  const a = ((180 + 60 * (k - 3)) * Math.PI) / 180;
  POS[k] = { x: CX + RING * Math.cos(a), y: CY + RING * Math.sin(a) };
}

/** 펼친 걸음 번호 w (1 = head, 3 부터 사이클을 계속 돈다) 에 해당하는 노드. */
const nodeOf = (w: number) => (w <= 8 ? w : 3 + ((w - 3) % 6));
/** 사이클 길이. */
export const CYCLE_LEN = 6;

/** 라운드 r 이 끝났을 때 slow, fast 의 걸음 번호. */
const wSlow = (r: number) => 1 + r;
const wFast = (r: number) => 1 + 2 * r;

/** 만난 노드(걸음 번호 기준)에서 둘이 한 칸씩 가면 처음으로 같아지는 노드. */
const meetW = wSlow(MEET_ROUND);
let entryS = 1;
let entryF = wFast(MEET_ROUND);
export let ENTRY_STEPS = 0;
while (nodeOf(entryS) !== nodeOf(entryF)) {
  entryS++;
  entryF++;
  ENTRY_STEPS++;
}
export const ENTRY_NODE = nodeOf(entryS);
/** 출발점에서 입구까지, 입구에서 만난 노드까지, 사이클 길이. */
export const CHIPS = {
  a: ENTRY_STEPS,
  b: meetW - ENTRY_STEPS - 1,
  L: CYCLE_LEN,
};

const trim = (a: P, b: P, d = R + 2): [P, P] => {
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L };
  return [
    { x: a.x + u.x * d, y: a.y + u.y * d },
    { x: b.x - u.x * d, y: b.y - u.y * d },
  ];
};

/** 걸음 번호 w 의 기준점과 링 바깥쪽을 향하는 각도. 꼬리 구간은 위쪽. */
function track(w: number): { p: P; dir: number } {
  if (w <= 2)
    return { p: { x: lerp(POS[1].x, POS[2].x, w - 1), y: CY }, dir: 270 };
  if (w <= 3)
    return {
      p: { x: lerp(POS[2].x, POS[3].x, w - 2), y: CY },
      dir: lerp(270, 180, w - 2),
    };
  const a = 180 + 60 * (w - 3);
  const r = (a * Math.PI) / 180;
  return {
    p: { x: CX + RING * Math.cos(r), y: CY + RING * Math.sin(r) },
    dir: a,
  };
}

const OUT = 28;
const IN = 26;
/** slow 는 바깥쪽, fast 는 안쪽으로 비껴 선다. */
function tokenAt(w: number, outer: boolean): P {
  const { p, dir } = track(w);
  const r = (dir * Math.PI) / 180;
  const d = outer ? OUT : -IN;
  return { x: p.x + d * Math.cos(r), y: p.y + d * Math.sin(r) };
}

type St = {
  head: string;
  label: string;
  slow: P;
  fast: P;
  alpha: number;
  meet: boolean;
  gap: number | null;
  chips: boolean;
  entry: boolean;
};

function token(p: P, letter: string, cls: string, alpha: number) {
  return (
    `<g opacity="${alpha}">` +
    circle(p.x, p.y, 8, cls) +
    text(p.x, p.y + 4, letter, "sm b inv") +
    "</g>"
  );
}

const arcPoint = (deg: number, r: number): P => ({
  x: CX + r * Math.cos((deg * Math.PI) / 180),
  y: CY + r * Math.sin((deg * Math.PI) / 180),
});

function draw(s: St): string {
  let g = text(340, 20, s.head, "h");
  g += text(14, 24, s.label, "b", "start");
  g +=
    circle(560, 22, 8, "bluebox") +
    text(560, 26, "S", "sm b inv") +
    text(574, 26, "slow", "sm mut", "start");
  g +=
    circle(620, 22, 8, "act") +
    text(620, 26, "F", "sm b inv") +
    text(634, 26, "fast", "sm mut", "start");
  g += text(14, POS[1].y + 4, "head", "sm b", "start");
  if (s.chips) {
    const a = arcPoint(180, 132);
    const b = arcPoint(60, 132);
    g += line(POS[1].x, 92, POS[ENTRY_NODE].x, 92, "wire faint");
    g += chip(
      { x: (POS[1].x + POS[ENTRY_NODE].x) / 2, y: 92 },
      "a = " + CHIPS.a,
      "box"
    );
    g += path(`M${a.x} ${a.y}A132 132 0 1 1 ${b.x} ${b.y}`, "wire faint");
    g += chip(arcPoint(300, 132), "b = " + CHIPS.b, "box");
    g += chip({ x: CX, y: CY }, "L = " + CHIPS.L, "box");
  }
  if (s.gap !== null) g += chip({ x: CX, y: CY }, "간격 " + s.gap, "box");
  for (let k = 1; k <= 8; k++) {
    const to = k === 1 ? 2 : nextOf(k);
    const [a, b] = trim(POS[k], POS[to]);
    g += link(a, b);
  }
  g += link({ x: 52, y: CY }, { x: POS[1].x - R - 2, y: CY });
  for (let k = 1; k <= 8; k++) {
    const hit = (s.meet && k === MEET_NODE) || (s.entry && k === ENTRY_NODE);
    g +=
      circle(POS[k].x, POS[k].y, R, hit ? "cmp" : "box") +
      text(POS[k].x, POS[k].y + 5, k, "b");
  }
  if (s.meet)
    g += text(
      POS[MEET_NODE].x + 24,
      POS[MEET_NODE].y + 4,
      "만남",
      "sm hot b",
      "start"
    );
  if (s.entry)
    g += text(
      POS[ENTRY_NODE].x,
      POS[ENTRY_NODE].y - 24,
      "입구 만남",
      "sm hot b"
    );
  g += token(s.slow, "S", "bluebox", s.alpha);
  g += token(s.fast, "F", "act", s.alpha);
  return g;
}

const STEPS = 6;
const L = CYCLE_LEN;

export const viz: NetViz = {
  title: "사이클 탐지: slow 와 fast 가 사이클 안에서 만납니다",
  label:
    "1 부터 8 까지 이어지고 8 이 3 으로 되돌아가는 리스트에서 slow 는 한 칸, fast 는 두 칸씩 움직여 노드 7 에서 만난 뒤 한 포인터를 head 로 보내 입구 노드 3 에서 다시 만나는 과정",
  W: 680,
  H: 292,
  scenes(): Scene[] {
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 110,
      caption,
    });
    const at = (ws: number, wf: number, o: Partial<St> = {}): St => ({
      head: "",
      label: "",
      slow: tokenAt(ws, true),
      fast: tokenAt(wf, false),
      alpha: 1,
      meet: false,
      gap: null,
      chips: false,
      entry: false,
      ...o,
    });
    const round = (r: number, meet = false) =>
      frames(STEPS, t => {
        const ws = lerp(wSlow(r - 1), wSlow(r), t);
        const wf = lerp(wFast(r - 1), wFast(r), t);
        return draw(
          at(ws, wf, {
            label: "라운드 " + r,
            meet: meet && t === 1,
            gap: r >= 3 ? Math.ceil(gapAt(r - 1) - t) : null,
          })
        );
      });
    const gapAt = (r: number) => (((wSlow(r) - wFast(r)) % L) + L) % L;
    const intro = frames(5, t =>
      draw(at(1, 1, { head: "head 에서 출발", label: "라운드 0", alpha: t }))
    );
    const out: Scene[] = [
      sc(intro, "slow 와 fast 가 head 에서 함께 출발합니다."),
    ];
    for (const [from, to, cap] of [
      [1, 2, "slow 는 한 칸, fast 는 두 칸씩 움직입니다."],
      [3, 4, "fast 가 먼저 사이클을 돌아 slow 뒤로 따라옵니다."],
      [5, MEET_ROUND, "간격이 1 씩 줄어 마침내 같은 노드에서 만납니다."],
    ] as [number, number, string][]) {
      const s: string[] = [];
      for (let r = from; r <= to; r++) s.push(...round(r, r === MEET_ROUND));
      out.push(sc(s, cap));
    }
    const sMeet = tokenAt(wSlow(MEET_ROUND), true);
    const sHome = tokenAt(1, true);
    const fMeet = tokenAt(wFast(MEET_ROUND), false);
    const ctx = { head: "입구 찾기", label: "2단계", chips: true };
    const fly = moveAlong(
      [
        [sMeet.x, sMeet.y],
        [sMeet.x, 276],
        [56, 276],
        [56, sHome.y],
        [sHome.x, sHome.y],
      ],
      12,
      (x, y) =>
        draw(at(1, wFast(MEET_ROUND), { ...ctx, slow: { x, y }, fast: fMeet }))
    );
    const walk2: string[] = [];
    for (let k = 1; k <= ENTRY_STEPS; k++)
      for (let i = 1; i <= 5; i++) {
        const t = i / 5;
        const last = k === ENTRY_STEPS && i === 5;
        walk2.push(
          draw(
            at(
              lerp(1 + k - 1, 1 + k, t),
              lerp(wFast(MEET_ROUND) + k - 1, wFast(MEET_ROUND) + k, t),
              {
                ...ctx,
                entry: last,
              }
            )
          )
        );
      }
    out.push(
      sc(
        [
          draw(
            at(wSlow(MEET_ROUND), wFast(MEET_ROUND), { ...ctx, meet: true })
          ),
          ...fly,
          ...walk2,
        ],
        "한 포인터를 head 로 돌려보내 둘이 한 칸씩 가면 사이클 입구에서 만납니다."
      )
    );
    return out;
  },
};
