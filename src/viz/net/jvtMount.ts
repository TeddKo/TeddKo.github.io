import { rect, text, type NetViz } from "./svg.ts";
import { chips, scene, seg, type Lay, type Pt } from "./jvtKit.ts";

const Q = (i: number): Pt => [170 - i * 40, 125];
const PK = (i: number): Pt => [520 + i * 40, 125];
export const CAR: Pt[] = [
  [355, 60],
  [355, 190],
];
const OUT: Pt[] = [
  [470, 60],
  [470, 190],
];
const SPAWN: Pt = [20, 60];

function base(fill: [number, number], hot = false): string {
  let g =
    rect(10, 100, 190, 50, "panel", 8) +
    text(105, 170, "실행 대기열", "sm mut") +
    rect(480, 100, 186, 50, "panel", 8) +
    text(573, 170, "parked (heap)", "sm mut");
  CAR.forEach((c, k) => {
    g += text(c[0], c[1] - 33, "carrier-" + (k + 1), "sm mut");
    g += rect(290, c[1] - 22, 130, 44, hot && k === 1 ? "cmp" : "box", 8);
    if (fill[k] > 0) g += rect(296, c[1] + 14, 118 * fill[k], 5, "act", 2);
  });
  return g;
}

const S1: Lay = {
  V1: { at: CAR[0], st: "run" },
  V2: { at: CAR[1], st: "run" },
  V3: { at: Q(0), st: "wait" },
};
const S2: Lay = {
  V1: { at: PK(0), st: "io", bar: 0.4 },
  V2: S1.V2,
  V3: { at: CAR[0], st: "run", d: 0.55 },
};
const S3: Lay = {
  V1: { at: PK(0), st: "io", bar: 0.8 },
  V2: { at: OUT[1], st: "end" },
  V3: S2.V3,
};
const S4: Lay = {
  V1: { at: CAR[1], st: "run", via: { at: Q(0), st: "wait" } },
  V3: S2.V3,
};
const S5: Lay = {
  V1: { at: CAR[1], st: "run" },
  V3: { at: OUT[0], st: "end" },
  V4: { at: CAR[0], st: "run", d: 0.35, via: { at: Q(0), st: "wait" } },
  V5: { at: Q(0), st: "wait", d: 0.5 },
};
const S0: Lay = {
  V1: { at: Q(0), st: "wait" },
  V2: { at: Q(1), st: "wait" },
  V3: { at: Q(2), st: "wait" },
};
export const STATES = [S1, S2, S3, S4, S5];

export const viz: NetViz = {
  title: "가상 스레드가 carrier 에 mount · unmount 되는 흐름",
  label:
    "가상 스레드 V1 이 블로킹되면 unmount 되어 parked 로 가고 I/O 가 끝나면 비어 있는 다른 carrier 에 mount 되며 V3 가 끝난 뒤에야 V4 가 carrier-1 에 mount 되는 과정",
  W: 680,
  H: 250,
  scenes() {
    return [
      scene(
        p => base([0, 0]) + chips(S0, S1, p),
        "V1 과 V2 가 carrier 두 개에서 실행되고 V3 는 대기열에서 기다립니다."
      ),
      scene(
        p => base([0, 0.3 * p]) + chips(S1, S2, p),
        "V1 이 블로킹되면 carrier-1 에서 unmount 되어 parked 로 가고 V3 가 그 자리에 mount 됩니다."
      ),
      scene(
        p =>
          base([0.2 * p, p < 0.35 ? 0.3 + 0.7 * seg(p, 0, 0.3) : 0]) +
          chips(S2, S3, p),
        "V2 가 끝나 carrier-2 가 비었습니다."
      ),
      scene(
        p => base([0.2 + 0.3 * p, 0], p > 0.95) + chips(S3, S4, p),
        "I/O 가 끝난 V1 은 대기열을 거쳐 비어 있던 carrier-2 에 mount 되어 이전과 다른 carrier 에서 이어집니다."
      ),
      scene(
        p =>
          base([
            p < 0.35 ? 0.5 + 0.5 * seg(p, 0, 0.3) : 0,
            0.8 * seg(p, 0, 0.9),
          ]) + chips(S4, S5, p, SPAWN),
        "V3 가 끝나야 carrier-1 이 V4 에게 넘어갑니다."
      ),
    ];
  },
};
