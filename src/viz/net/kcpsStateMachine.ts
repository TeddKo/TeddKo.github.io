import { arrow, rect, text, type NetViz } from "./svg.ts";
import { at, chip, node, sc, seg } from "./kcpsKit.ts";

/** 상태 머신 객체의 label 이 거치는 값과 각 단계에서 중단하는 호출. */
export const STEPS = [
  { label: 0, suspends: "fetchA" },
  { label: 1, suspends: "fetchB" },
  { label: 2, suspends: null },
] as const;

type Seg = { k: "R" | "F"; w: number };
type St = {
  fields: number;
  slide: number;
  done: boolean;
  label: number;
  res: string;
  l0: string;
  flash: "label" | "res" | "l0" | null;
  segs: Seg[];
};

const LOADC: [number, number] = [295, 100];
const AC: [number, number] = [480, 48];
const BC: [number, number] = [480, 152];
const RY = [70, 105, 140];

const lane = (segs: Seg[]) => {
  let x = 70;
  let g = text(20, 226, "스레드", "b") + rect(66, 210, 590, 32, "panel", 6);
  for (const s of segs) {
    if (s.w > 0.5) g += rect(x, 214, s.w, 24, s.k === "R" ? "act" : "off", 4);
    x += s.w;
  }
  return (
    g +
    rect(70, 252, 12, 10, "act", 2) +
    text(88, 261, "load 실행", "sm mut", "start") +
    rect(170, 252, 12, 10, "off", 2) +
    text(188, 261, "스레드 비어 있음", "sm mut", "start")
  );
};

const body = (s: St) => {
  const val = (i: number, v: string | number, on: boolean, dy: number) =>
    rect(110, RY[i] - 14 + dy, 90, 28, on ? "cmp" : "box", 4) +
    text(155, RY[i] + 4 + dy, v, "b mono");
  const names = ["label", "result", "L$0"];
  const vals: (string | number)[] = [s.label, s.res, s.l0];
  const keys = ["label", "res", "l0"];
  let g =
    rect(15, 28, 205, 140, "panel", 8) +
    text(117, 48, "힙의 cont", "b mut") +
    node(250, 74, 90, 52, "load") +
    node(430, 30, 100, 36, "fetchA") +
    node(430, 134, 100, 36, "fetchB") +
    rect(550, 80, 120, 50, s.done ? "cmp" : "box", 6) +
    text(610, 99, "호출자 cont", "b") +
    text(610, 118, "completion", "sm mut mono") +
    arrow(340, 90, 428, 56, "wire faint") +
    arrow(340, 112, 428, 146, "wire faint");
  for (let i = 0; i < s.fields; i++) {
    const dy = i === s.fields - 1 ? -14 * (1 - s.slide) : 0;
    g +=
      text(30, RY[i] + 4 + dy, names[i], "b mono sm", "start") +
      val(i, vals[i], s.flash === keys[i], dy);
  }
  return g + lane(s.segs);
};

const R = (w: number): Seg => ({ k: "R", w });
const F = (w: number): Seg => ({ k: "F", w });
const S0 = {
  label: 0,
  res: "",
  l0: "",
  flash: null,
  slide: 1,
  done: false,
} as const;
const resume = (from: [number, number], v: string, t: number) => {
  if (t <= 0 || t >= 1) return "";
  const top = from[1] < 100;
  const pts: [number, number][] = [
    from,
    [235, from[1] + (top ? -4 : -2)],
    [235, 105],
    [155, 105],
  ];
  const d = [0, 1, 2].map(i =>
    Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
  );
  let r = t * (d[0] + d[1] + d[2]);
  let i = 0;
  while (i < 2 && r > d[i]) r -= d[i++];
  const [x, y] = at(pts[i], pts[i + 1], r / d[i]);
  return text(x, y - 16, "resumeWith", "sm hot") + chip(x, y, v, "bluebox");
};

export const viz: NetViz = {
  title: "컴파일러가 만든 상태 머신: cont 객체와 label",
  label:
    "cont 객체의 label 이 0, 1, 2 로 넘어가며 fetchA, fetchB 에서 중단되고 재개될 때마다 필드가 채워지는 과정과 스레드가 비는 구간",
  W: 680,
  H: 272,
  scenes() {
    return [
      sc(
        12,
        t => {
          const c = seg(t, 0, 0.3);
          const p = seg(t, 0.3, 1) * 3;
          const fields = Math.ceil(p);
          let g = body({
            ...S0,
            fields,
            slide: Math.min(1, p - (fields - 1)),
            segs: [R(0)],
          });
          if (c > 0 && c < 1)
            g += chip(...at(LOADC, [117, 100], c), "cont", "bluebox");
          return g;
        },
        "load 가 호출되면 힙에 cont 객체가 생기고, 중단 지점을 넘어 살아남을 값의 필드가 놓입니다."
      ),
      sc(
        11,
        t => {
          const lab = seg(t, 0.15, 0.3);
          const c = seg(t, 0.3, 0.6);
          const m = seg(t, 0.6, 0.9);
          let g = body({
            ...S0,
            fields: 3,
            label: lab >= 1 ? 1 : 0,
            flash: lab > 0 && lab < 1 ? "label" : null,
            segs: [R(80 * seg(t, 0, 0.6)), F(80 * seg(t, 0.8, 1))],
          });
          if (c > 0 && c < 1) g += chip(...at(LOADC, AC, c), "cont", "bluebox");
          if (m > 0)
            g += chip(...at(AC, [310, 50], m), "COROUTINE_SUSPENDED", "act");
          return g;
        },
        "fetchA 가 마커를 돌려주면 load 도 그 마커를 반환해 끝나고 스레드가 빕니다."
      ),
      sc(
        11,
        t => {
          const a = seg(t, 0, 0.35);
          const cp = seg(t, 0.4, 0.6);
          const lab = seg(t, 0.7, 0.85);
          let g = body({
            slide: 1,
            done: false,
            fields: 3,
            label: lab >= 1 ? 2 : 1,
            res: a >= 1 ? "A" : "",
            l0: cp >= 1 ? "A" : "",
            flash:
              lab > 0 && lab < 1
                ? "label"
                : cp > 0 && cp < 1
                  ? "l0"
                  : a >= 1 && cp === 0
                    ? "res"
                    : null,
            segs: [R(80), F(80), R(70 * seg(t, 0.3, 1))],
          });
          g += resume(AC, "A", a);
          if (cp > 0 && cp < 1)
            g += chip(...at([155, 105], [155, 140], cp), "A", "bluebox");
          return g;
        },
        "fetchA 가 끝나 resumeWith(A) 가 result 를 채우면, 재진입한 load 는 a 를 L$0 에 저장하고 label 을 2 로 바꿉니다."
      ),
      sc(
        10,
        t => {
          const c = seg(t, 0, 0.35);
          const m = seg(t, 0.35, 0.75);
          let g = body({
            ...S0,
            fields: 3,
            label: 2,
            res: "A",
            l0: "A",
            segs: [R(80), F(80), R(70), F(80 * seg(t, 0.6, 1))],
          });
          if (c > 0 && c < 1)
            g += chip(...at([340, 112], BC, c), "cont", "bluebox");
          if (m > 0)
            g += chip(...at(BC, [310, 150], m), "COROUTINE_SUSPENDED", "act");
          return g;
        },
        "fetchB 도 COROUTINE_SUSPENDED 를 반환하고, L$0 에 저장된 a 는 힙에 그대로 남습니다."
      ),
      sc(
        11,
        t => {
          const b = seg(t, 0, 0.35);
          const out = seg(t, 0.6, 1);
          let g = body({
            slide: 1,
            done: out >= 1,
            fields: 3,
            label: 2,
            res: b >= 1 ? "B" : "A",
            l0: "A",
            flash: b >= 1 && out === 0 ? "res" : null,
            segs: [R(80), F(80), R(70), F(80), R(70 * seg(t, 0.3, 1))],
          });
          g += resume(BC, "B", b);
          if (out > 0 && out < 1)
            g += chip(
              ...at([390, 105], [495, 105], out),
              "resumeWith(AB)",
              "bluebox"
            );
          return g;
        },
        "label 이 2 라 세 번째 분기로 가 AB 를 반환하면 호출자 cont 가 재개됩니다.",
        100
      ),
    ];
  },
};
