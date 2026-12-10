import {
  circle,
  lerp,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export type Mode = "CP" | "AP";
export const LATEST = "v2";
export const STALE = "v1";
/** 분할 중 끊긴 쪽 복제본 B 가 읽기를 받을 때: C 를 택하면 거부, A 를 택하면 이전 값으로 응답한다. */
export const readDuringPartition = (mode: Mode) =>
  mode === "CP" ? { ok: false, value: null } : { ok: true, value: STALE };
/** 평상시 쓰기 응답까지 거치는 단계. 동기 복제는 복제본 확인까지 기다린다. */
export const ackSteps = (sync: boolean) =>
  sync
    ? ["쓰기 요청", "A 저장", "B 복제 확인", "응답"]
    : ["쓰기 요청", "A 저장", "응답"];

type Pt = [number, number];
const pt = (a: Pt, b: Pt, t: number): Pt => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];
const AX = 60;
const BX = 470;
const WC: Pt = [135, 40];
const RC: Pt = [545, 40];
const ATOP: Pt = [135, 104];
const BTOP: Pt = [545, 104];
const AR: Pt = [214, 145];
const BL: Pt = [466, 145];
type Dot = { p: Pt; cls?: string; v?: string };

const dot = ({ p, cls = "act", v }: Dot) =>
  circle(p[0], p[1], v ? 11 : 6, cls) +
  (v ? text(p[0], p[1] + 4, v, "sm b" + (cls === "off" ? "" : " inv")) : "");

type S = {
  a: string;
  b: string;
  cut?: boolean;
  dots?: Dot[];
  out?: string;
  note?: string;
  pend?: boolean;
};

function draw(s: S): string {
  let g =
    rect(AX, 110, 150, 70, s.pend ? "box" : s.a === LATEST ? "cmp" : "box", 8) +
    text(
      AX + 75,
      138,
      "리더 A",
      "b" + (s.a === LATEST && !s.pend ? " hot" : "")
    ) +
    text(
      AX + 75,
      166,
      s.pend ? "v2 미확정" : s.a,
      s.pend ? "mono sm b" : "mono b"
    ) +
    rect(BX, 110, 150, 70, s.b === LATEST ? "cmp" : "box", 8) +
    text(BX + 75, 138, "복제본 B", "b" + (s.b === LATEST ? " hot" : "")) +
    text(BX + 75, 166, s.b, "mono b") +
    rect(BX + 25, 12, 100, 28, "box", 6) +
    text(BX + 75, 31, "읽기 클라이언트", "sm b") +
    rect(AX + 25, 12, 100, 28, "box", 6) +
    text(AX + 75, 31, "쓰기 클라이언트", "sm b") +
    line(AR[0], 145, BL[0], 145, s.cut ? "wire dash" : "wire ink");
  if (s.cut)
    g +=
      text(340, 134, "분할", "b hot") +
      line(320, 138, 360, 158, "wire hot") +
      line(360, 138, 320, 158, "wire hot");
  if (s.out)
    g +=
      rect(BX + 5, 200, 140, 30, s.out === "요청 거부" ? "off" : "box", 6) +
      text(BX + 75, 220, s.out, "b" + (s.out === "요청 거부" ? " hot" : ""));
  g += (s.dots ?? []).map(dot).join("");
  if (s.note) g += text(340, 256, s.note, "b hot");
  return g;
}

const mk = (steps: string[], caption: string, ms = 100): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: ms,
  caption,
});

const NODE_X = [60, 300, 520];
function lane(y: number, sync: boolean, f: number, label: string): string {
  const total = 4;
  const ry = y - 22;
  const seq: Pt[] = sync
    ? [
        [51, ry],
        [NODE_X[1], ry],
        [NODE_X[2], ry],
        [NODE_X[1], ry],
        [51, ry],
      ]
    : [
        [51, ry],
        [NODE_X[1], ry],
        [51, ry],
      ];
  const legs = seq.length - 1;
  const k = Math.min(f / total, legs);
  const i = Math.min(Math.floor(k), legs - 1);
  const p = pt(seq[i], seq[i + 1], k - i);
  const back = k >= legs;
  const bNew = sync ? k >= 2 : f >= 3 * total + 2;
  const late = !sync && f > 2 * total + 1 && f < 3 * total + 2;
  let g =
    text(16, y - 30, label, "h", "start") +
    line(51, ry, NODE_X[2], ry, "wire faint") +
    rect(16, y - 18, 70, 36, back ? "cmp" : "box", 6) +
    text(51, y + 5, "쓰기", "b" + (back ? " hot" : "")) +
    rect(NODE_X[1] - 35, y - 18, 70, 36, "box", 6) +
    text(NODE_X[1], y + 5, "A", "b") +
    rect(NODE_X[2] - 35, y - 18, 70, 36, bNew ? "cmp" : "box", 6) +
    text(NODE_X[2], y - 2, "B", "b" + (bNew ? " hot" : "")) +
    text(NODE_X[2], y + 12, bNew ? "v2" : "v1", "mono sm") +
    text(
      664,
      y - 30,
      "응답까지 " + legs + "구간",
      "b" + (sync ? " hot" : ""),
      "end"
    ) +
    rect(
      16,
      y + 26,
      Math.min(f, legs * total) * 18,
      8,
      sync ? "act" : "bluebox",
      3
    );
  if (!back) g += circle(p[0], p[1], 7, "act");
  if (late)
    g += circle(
      lerp(NODE_X[1] + 35, NODE_X[2] - 35, (f - 2 * total - 1) / (total + 1)),
      ry,
      6,
      "bluebox"
    );
  if (back && !sync && !bNew)
    g += text(NODE_X[2], y + 36, "지금 읽으면 v1", "sm b hot");
  return g;
}

export const viz: NetViz = {
  title: "분할 땐 일관성과 가용성, 평상시엔 지연과 일관성",
  label:
    "네트워크 분할 시 일관성을 택하면 요청을 거부하고 가용성을 택하면 이전 값을 응답하며, 평상시에는 동기 복제가 지연을 늘리는 과정(CAP, PACELC)",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const cp = readDuringPartition("CP");
    const ap = readDuringPartition("AP");
    const wr = (cut: boolean) => [
      ...tween(4, t =>
        draw({
          a: STALE,
          b: STALE,
          cut,
          dots: [{ p: pt(WC, ATOP, t), v: LATEST }],
        })
      ),
    ];
    const ok = [
      ...wr(false),
      ...tween(6, t =>
        draw({ a: LATEST, b: STALE, dots: [{ p: pt(AR, BL, t), v: LATEST }] })
      ),
      ...tween(3, t =>
        draw({
          a: LATEST,
          b: LATEST,
          dots: [{ p: pt(RC, BTOP, t), cls: "bluebox" }],
        })
      ),
      ...tween(3, t =>
        draw({
          a: LATEST,
          b: LATEST,
          dots: [{ p: pt(BTOP, RC, t), v: LATEST }],
        })
      ),
      draw({ a: LATEST, b: LATEST, out: "응답 v2" }),
    ];
    const split = [
      ...wr(true),
      ...tween(6, t =>
        draw({
          a: LATEST,
          b: STALE,
          cut: true,
          dots: [{ p: pt(AR, [310, 145], t), v: LATEST }],
        })
      ),
      draw({
        a: LATEST,
        b: STALE,
        cut: true,
        note: "B 미도달",
      }),
    ];
    const base = { a: LATEST, b: STALE, cut: true };
    const cpBase = { ...base, pend: true };
    const cpSteps = [
      ...tween(4, t =>
        draw({ ...cpBase, dots: [{ p: pt(RC, BTOP, t), cls: "bluebox" }] })
      ),
      ...tween(4, t =>
        draw({ ...cpBase, dots: [{ p: pt(BTOP, RC, t), cls: "off" }] })
      ),
      draw({ ...cpBase, out: cp.ok ? "응답" : "요청 거부", note: "C 선택" }),
    ];
    const apSteps = [
      ...tween(4, t =>
        draw({ ...base, dots: [{ p: pt(RC, BTOP, t), cls: "bluebox" }] })
      ),
      ...tween(4, t =>
        draw({
          ...base,
          dots: [{ p: pt(BTOP, RC, t), cls: "off", v: ap.value ?? "" }],
        })
      ),
      draw({ ...base, out: "응답 " + ap.value, note: "A 선택" }),
    ];
    const race = Array.from({ length: 4 * 4 + 5 }, (_, f) => draw0(f));
    return [
      mk(
        ok,
        "분할이 없으면 A 의 v2 가 B 로 복제되어 어디서 읽어도 최신입니다.",
        90
      ),
      mk(split, "분할이 나면 A 의 v2 가 끊긴 B 에 닿지 못합니다."),
      mk(
        cpSteps,
        "일관성(C)을 택하면 B 는 읽기를 거부하고, 닿지 못한 v2 는 확정하지 않습니다."
      ),
      mk(apSteps, "가용성(A)을 택하면 B 는 이전 값 v1 로 응답합니다."),
      mk(
        race,
        "동기 복제는 B 확인까지 오가서 응답이 늦고 비동기는 먼저 응답합니다.",
        80
      ),
    ];
  },
};

function draw0(f: number): string {
  return lane(70, true, f, "동기 복제") + lane(180, false, f, "비동기 복제");
}
