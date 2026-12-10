import { line, lerp, rect, text, type NetViz } from "./svg.ts";
import { chip, prog, scene } from "./kflowKit.ts";

export type Mode = "default" | "buffer" | "conflate" | "latest";
export type Run = { v: number; start: number; end: number; cancelled: boolean };

export const EMIT_MS = 100;
export const WORK_MS = 300;

/** 상류는 100ms 마다 1, 2, 3 을 내고 수집자는 한 값에 300ms 를 쓴다. */
export function simulate(mode: Mode) {
  const runs: Run[] = [];
  const drops: { v: number; at: number }[] = [];
  const run = (v: number, start: number, end = start + WORK_MS): Run => ({
    v,
    start,
    end,
    cancelled: false,
  });
  let emits: number[];
  if (mode === "default") {
    emits = [];
    let t = 0;
    for (const v of [1, 2, 3]) {
      t += EMIT_MS;
      emits.push(t);
      runs.push(run(v, t));
      t += WORK_MS;
    }
  } else {
    emits = [1, 2, 3].map(v => v * EMIT_MS);
    if (mode === "buffer") {
      let free = 0;
      emits.forEach((e, i) => {
        const start = Math.max(e, free);
        runs.push(run(i + 1, start));
        free = start + WORK_MS;
      });
    } else if (mode === "conflate") {
      runs.push(run(1, 100), run(3, 400));
      drops.push({ v: 2, at: 350 });
    } else {
      emits.forEach((e, i) => {
        const prev = runs[i - 1];
        if (prev) {
          prev.end = e;
          prev.cancelled = true;
        }
        runs.push(run(i + 1, e));
      });
    }
  }
  return {
    emits,
    runs,
    drops,
    total: Math.max(...runs.map(r => r.end)),
    output: runs.filter(r => !r.cancelled).map(r => r.v),
  };
}

const STEP = 50;
const FLY = 100;
const SFLY = 50;
const YC = 80;
const PROD: [number, number] = [142, YC];
const COLL: [number, number] = [518, YC];
const slotX = (k: number) => 250 + k * 45;
const GX = 60;
const GS = 0.5;
const gx = (ms: number) => GX + ms * GS;

const TITLE: Record<Mode, string> = {
  default: "기본",
  buffer: "buffer()",
  conflate: "conflate()",
  latest: "collectLatest",
};
const SLOTS: Record<Mode, number> = {
  default: 0,
  buffer: 3,
  conflate: 1,
  latest: 0,
};
const SLOT_TAG: Record<Mode, string> = {
  default: "",
  buffer: "buffer",
  conflate: "최신 1개",
  latest: "",
};

const fly = (a: [number, number], b: [number, number], p: number) =>
  [lerp(a[0], b[0], p), lerp(a[1], b[1], p)] as [number, number];

function draw(mode: Mode, tau: number): string {
  const sim = simulate(mode);
  const done = tau >= sim.total;
  const lastEmit = sim.emits[sim.emits.length - 1];
  const blocked =
    mode === "default" && sim.runs.some(r => tau >= r.start && tau < r.end);
  const prodOn = !done && (mode === "default" ? !blocked : tau < lastEmit);
  const active = sim.runs.find(r => tau >= r.start && tau < r.end);
  let g = text(340, 20, TITLE[mode], "h mono");

  g +=
    line(130, YC, 495, YC, "wire faint") +
    rect(30, 55, 100, 50, prodOn ? "cmp" : blocked ? "off" : "box", 6) +
    text(80, 84, "flow", prodOn ? "b mono hot" : "b mono mut") +
    (blocked ? text(80, 122, "수집이 끝나길 대기", "sm mut") : "");
  const n = SLOTS[mode];
  for (let k = 0; k < n; k++)
    g += rect(slotX(k) - 17, YC - 15, 34, 30, "panel", 4);
  if (n) g += text(slotX((n - 1) / 2), 56, SLOT_TAG[mode], "sm mut");
  g +=
    rect(495, 52, 150, 56, active ? "cmp" : "box", 6) +
    text(570, 68, "collect", "b mono " + (active ? "hot" : "mut")) +
    rect(540, 86, 96, 10, "panel", 3);
  if (active)
    g += rect(
      540,
      86,
      96 * Math.min(1, (tau - active.start) / WORK_MS),
      10,
      "bluebox",
      3
    );

  const waiting = sim.emits
    .map((e, i) => ({ e, v: i + 1 }))
    .filter(({ e, v }) => {
      const r = sim.runs.find(x => x.v === v);
      return !r || r.start > e;
    });
  sim.emits.forEach((e, i) => {
    const v = i + 1;
    const r = sim.runs.find(x => x.v === v);
    const drop = sim.drops.find(d => d.v === v);
    const buffered = waiting.findIndex(w => w.v === v);
    const sx = slotX(mode === "conflate" ? 0 : buffered);
    const slot: [number, number] = [sx, YC];
    if (!r || r.start > e) {
      const leave = drop ? drop.at : (r as Run).start;
      if (tau < e) return;
      if (tau < e + SFLY) {
        const [x, y] = fly(PROD, slot, prog(tau, e, SFLY));
        g += chip(x, y, v);
      } else if (tau < leave) g += chip(sx, YC, v);
      else if (drop) {
        if (tau < leave + 150)
          g += chip(sx, lerp(YC, YC + 34, prog(tau, leave, 150)), v, "off");
      } else if (tau < leave + FLY) {
        const [x, y] = fly(slot, COLL, prog(tau, leave, FLY));
        g += chip(x, y, v);
      }
    } else if (tau >= e && tau < e + FLY) {
      const [x, y] = fly(PROD, COLL, prog(tau, e, FLY));
      g += chip(x, y, v);
    }
  });
  if (active && tau >= active.start + FLY)
    g += chip(COLL[0], COLL[1], active.v);

  g +=
    text(52, 174, "방출", "sm mut", "end") +
    text(52, 210, "수집", "sm mut", "end");
  g += line(GX, 226, gx(1200), 226, "wire faint");
  [0, 300, 600, 900, 1200].forEach(ms => {
    g +=
      line(gx(ms), 222, gx(ms), 230, "wire faint") +
      text(gx(ms), 244, ms, "sm mut");
  });
  g += text(gx(1200) + 14, 244, "ms", "sm mut", "start");
  sim.emits.forEach((e, i) => {
    if (tau >= e) g += chip(gx(e), 170, i + 1, "act", 8);
  });
  sim.runs.forEach(r => {
    if (tau < r.start) return;
    const w = (Math.min(tau, r.end) - r.start) * GS;
    g += rect(
      gx(r.start),
      196,
      w,
      28,
      r.cancelled && tau >= r.end ? "off" : "bluebox",
      3
    );
    if (w >= 18)
      g += text(
        gx(r.start) + 10,
        215,
        r.v,
        r.cancelled && tau >= r.end ? "b mut" : "b inv"
      );
    if (r.cancelled && tau >= r.end && tau < r.end + 150)
      g += text(gx(r.end) - 8, 215, "×", "b hot");
  });
  g += line(gx(tau), 150, gx(tau), 230, "wire hot");
  if (done)
    g += text(gx(1200), 264, "합계 약 " + sim.total + "ms", "b hot", "end");
  return g;
}

const mode = (m: Mode, caption: string) => {
  const T = Math.ceil(simulate(m).total / STEP) + 3;
  return scene(caption, T, k => draw(m, k * STEP), 80);
};

export const viz: NetViz = {
  title: "상류 100ms, 수집 300ms 일 때 값 1, 2, 3 의 처리 시간",
  label:
    "상류가 100ms 마다 값을 내고 수집자가 한 값에 300ms 를 쓸 때 기본, buffer, conflate, collectLatest 의 수집 시간 막대와 총 소요 시간을 비교하는 애니메이션",
  W: 680,
  H: 272,
  scenes: () => [
    mode("default", "기본에서는 방출이 수집을 기다려 약 1200ms 가 걸립니다."),
    mode(
      "buffer",
      "buffer() 는 방출과 수집을 겹쳐 모든 값을 처리하고 약 1000ms 가 걸립니다."
    ),
    mode(
      "conflate",
      "conflate() 는 바쁜 동안 쌓인 2 를 3 으로 덮어 1 과 3 만 처리합니다."
    ),
    mode(
      "latest",
      "collectLatest 는 새 값이 오면 진행 중인 처리를 취소해 3 만 끝까지 처리합니다."
    ),
  ],
};
