import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { at, chip, clamp, frames } from "./ek4Util.ts";

export const INPUT = [1, 2, 3, 4, 5, 6];
export const MAPPED = INPUT.map(x => x * 2);
export const isKeep = (v: number) => v > 4;

/** first() 가 멈출 때까지 실행되는 map·filter 호출 수. */
export function opsCount(kind: "iter" | "seq"): number {
  if (kind === "iter") return INPUT.length * 2;
  return (MAPPED.findIndex(isKeep) + 1) * 2;
}
export const untouched = () => INPUT.length - (MAPPED.findIndex(isKeep) + 1);

const PW = 325;
const PH = 250;
const PY = 30;
const PX = [10, 345];
const CX = [38, 118, 198, 282];
const sy = (i: number) => PY + 62 + i * 24;
const FY = (sy(0) + sy(5)) / 2;

type Cell = null | "keep" | "drop";
type St = {
  inU: number[];
  mapSet: boolean[];
  filt: Cell[];
  moving: { x: number; y: number; label: number; cls: string }[];
  first: boolean;
  consumed: number;
  ops: number;
  dim: number;
};
const blank = (): St => ({
  inU: INPUT.map(() => 1),
  mapSet: INPUT.map(() => false),
  filt: INPUT.map(() => null),
  moving: [],
  first: false,
  consumed: 0,
  ops: 0,
  dim: INPUT.length,
});
const verdict = (i: number): Cell => (isKeep(MAPPED[i]) ? "keep" : "drop");
const stagger = (t: number, i: number) => clamp((t - 0.1 * i) / 0.5);

function iterState(s: number, t: number): St {
  const st = blank();
  if (s === 0) st.inU = INPUT.map((_, i) => stagger(t, i));
  if (s >= 1) {
    INPUT.forEach((_, i) => {
      const u = s === 1 ? stagger(t, i) : 1;
      if (u >= 1) st.mapSet[i] = true;
      else if (u > 0)
        st.moving.push({
          x: at(
            [
              [CX[0], sy(i)],
              [CX[1], sy(i)],
            ],
            u
          )[0],
          y: sy(i),
          label: u < 0.5 ? INPUT[i] : MAPPED[i],
          cls: "box",
        });
    });
  }
  if (s >= 2) {
    INPUT.forEach((_, i) => {
      const u = s === 2 ? stagger(t, i) : 1;
      if (u >= 1) st.filt[i] = verdict(i);
      else if (u > 0)
        st.moving.push({
          x: at(
            [
              [CX[1], sy(i)],
              [CX[2], sy(i)],
            ],
            u
          )[0],
          y: sy(i),
          label: MAPPED[i],
          cls: "box",
        });
    });
  }
  if (s === 3) {
    const k = MAPPED.findIndex(isKeep);
    const [x, y] = at(
      [
        [CX[2], sy(k)],
        [CX[3], FY],
      ],
      t
    );
    if (t >= 1) st.first = true;
    else st.moving.push({ x, y, label: MAPPED[k], cls: "bluebox" });
  }
  const mapN = st.mapSet.filter(Boolean).length;
  const filtN = st.filt.filter(Boolean).length;
  st.ops = mapN + filtN;
  return st;
}

function seqState(s: number, t: number): St {
  const st = blank();
  if (s === 0) {
    st.inU = INPUT.map((_, i) => stagger(t, i));
    return st;
  }
  const e = s - 1;
  const kept = e === MAPPED.findIndex(isKeep);
  const legs = kept ? 3 : 2;
  const u = t * legs;
  const leg = Math.min(legs - 1, Math.floor(u));
  const v = u - leg;
  st.consumed = e + 1;
  const path: [number, number][] = [
    [CX[0], sy(e)],
    [CX[1], FY],
    [CX[2], FY],
    [CX[3], FY],
  ];
  const [x, y] = at([path[leg], path[leg + 1]], v);
  const dropping = !kept && leg === 1 && v > 0.5;
  if (u < legs)
    st.moving.push({
      x,
      y: dropping ? y + (v - 0.5) * 30 : y,
      label: leg === 0 && v < 0.5 ? INPUT[e] : MAPPED[e],
      cls: leg === 2 ? "bluebox" : dropping ? "off" : "box",
    });
  else if (kept) st.first = true;
  st.ops = e * 2 + Math.min(2, Math.floor(u));
  if (kept && t >= 1) st.dim = INPUT.length - untouched();
  return st;
}

function panel(
  px: number,
  title: string,
  st: St,
  kind: "iter" | "seq",
  done = false
): string {
  let g =
    rect(px, PY, PW, PH, "panel", 8) + text(px + PW / 2, PY + 20, title, "h");
  ["입력", "map", "filter", "first()"].forEach(
    (l, c) => (g += text(px + CX[c], PY + 36, l, "sm mut"))
  );
  INPUT.forEach((_, i) => {
    g += rect(px + CX[0] - 15, sy(i) - 11, 30, 22, "soft", 5);
    if (kind === "iter")
      for (let c = 1; c < 3; c++)
        g += rect(px + CX[c] - 15, sy(i) - 11, 30, 22, "soft", 5);
  });
  if (kind === "seq")
    for (let c = 1; c < 3; c++)
      g += rect(px + CX[c] - 15, FY - 13, 30, 26, "soft", 5);
  g += rect(px + CX[3] - 22, FY - 15, 44, 30, "soft", 5);
  if (kind === "iter") {
    if (st.mapSet.every(Boolean))
      g += text(px + CX[1], sy(5) + 28, "새 List", "sm b hot");
    if (st.filt.every(Boolean))
      g += text(px + CX[2], sy(5) + 28, "또 새 List", "sm b hot");
  }
  INPUT.forEach((v, i) => {
    if (st.inU[i] <= 0 || (kind === "seq" && i < st.consumed)) return;
    const x = px + CX[0] - (1 - st.inU[i]) * 24;
    g += chip(x, sy(i), v, i >= st.dim ? "off" : "box");
    if (kind === "iter" && st.mapSet[i])
      g += chip(px + CX[1], sy(i), MAPPED[i]);
    const f = st.filt[i];
    if (kind === "iter" && f)
      g += chip(px + CX[2], sy(i), MAPPED[i], f === "keep" ? "bluebox" : "off");
  });
  st.moving.forEach(m => (g += chip(px + m.x, m.y, m.label, m.cls)));
  if (st.first) g += chip(px + CX[3], FY, MAPPED.find(isKeep)!, "act");
  const n = done ? opsCount(kind) : st.ops;
  g += text(px + PW / 2, PY + PH - 12, "연산 " + n, "b" + (done ? " hot" : ""));
  return g;
}

const draw = (a: St, b: St, done = false) =>
  panel(PX[0], "Iterable", a, "iter", done) +
  panel(PX[1], "Sequence", b, "seq", done);

export const viz: NetViz = {
  title: "map → filter → first() 를 두 방식으로 처리하면",
  label:
    "입력 1부터 6까지에 map, filter, first() 를 Iterable 은 단계별로 전체 처리하고 Sequence 는 원소 하나씩 처리하는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const caps = [
      "같은 입력 1~6 에 map, filter, first() 를 이어 붙입니다.",
      "Iterable 은 map 을 6개 모두 처리해 새 List 를 만들고, Sequence 는 원소 1 을 map 에 넣어 2 로 만든 뒤 filter 에 보내 탈락시킵니다.",
      "Iterable 의 filter 가 6개를 다시 훑는 동안 Sequence 는 원소 2 를 탈락시킵니다.",
      "원소 3 이 6 으로 filter 를 통과하자마자 first() 가 멈춰 Sequence 는 4~6 을 건드리지 않습니다.",
    ];
    const out: Scene[] = caps.map((caption, s) => {
      const steps = frames(12, t => draw(iterState(s, t), seqState(s, t)));
      return { svg: steps[steps.length - 1], steps, stepMs: 120, caption };
    });
    const a = iterState(3, 1);
    const b = seqState(3, 1);
    out.push({
      svg: draw(a, b, true),
      caption: "두 패널의 연산 카운터를 비교합니다.",
    });
    return out;
  },
};
