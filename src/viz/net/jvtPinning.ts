import { rect, text, type NetViz } from "./svg.ts";
import { chips, scene, type Lay, type Pt } from "./jvtKit.ts";

const Q = (ox: number, i: number): Pt => [ox + 115 - i * 36, 110];
const C = (ox: number, k: number): Pt => [ox + 190, 80 + k * 60];
const PK = (ox: number, k: number): Pt => [ox + 282, 130 + k * 34];
const OUT = (ox: number, k: number): Pt => [ox + 290, 48 + k * 40];

const mk = (ox: number) => {
  const car = (k: number) => ({ at: C(ox, k), st: "run" as const });
  const q = (i: number, d?: number) => ({
    at: Q(ox, i),
    st: "wait" as const,
    d,
  });
  const run = (k: number, d?: number) => ({
    at: C(ox, k),
    st: "run" as const,
    d,
  });
  const io = (at: Pt, bar: number) => ({ at, st: "io" as const, bar });
  const out = (k: number) => ({ at: OUT(ox, k), st: "end" as const });
  const s1: Lay = { V1: car(0), V2: car(1), V3: q(0), V4: q(1), V5: q(2) };
  const left = {
    s2: { ...s1, V1: io(C(ox, 0), 0.3), V2: io(C(ox, 1), 0.3) } as Lay,
    s3: { ...s1, V1: io(C(ox, 0), 0.7), V2: io(C(ox, 1), 0.7) } as Lay,
    s4: { ...s1, V1: car(0), V2: car(1) } as Lay,
    s5: {
      V1: out(0),
      V2: out(1),
      V3: run(0, 0.6),
      V4: run(1, 0.65),
      V5: q(0),
    } as Lay,
  };
  const right = {
    s2: {
      V1: io(PK(ox, 0), 0.3),
      V2: io(PK(ox, 1), 0.3),
      V3: run(0, 0.55),
      V4: run(1, 0.6),
      V5: q(0),
    } as Lay,
    s3: {
      V1: io(PK(ox, 0), 0.7),
      V2: io(PK(ox, 1), 0.7),
      V3: out(0),
      V4: out(1),
      V5: run(0, 0.6),
    } as Lay,
    s4: { V1: run(1), V2: q(0), V5: car(0) } as Lay,
    s5: { V1: out(1), V2: run(0, 0.6), V5: out(0) } as Lay,
  };
  return { s1, left, right };
};

const L = 10;
const R = 350;
const lm = mk(L);
const rm = mk(R);
const waits = (l: Lay) => Object.values(l).filter(v => v.st === "wait").length;
export const STATES = { left: lm.left, right: rm.right };
export const DONE = { left: [0, 0, 0, 0, 2], right: [0, 0, 2, 2, 4] };

function panel(
  ox: number,
  head: string,
  lock: boolean,
  a: Lay,
  b: Lay,
  p: number,
  done: number,
  pinned: boolean,
  flash: boolean
): string {
  let g =
    rect(ox, 8, 320, 234, "panel", 8) +
    text(ox + 160, 28, head, "h") +
    rect(ox + 14, 96, 122, 28, "panel", 6) +
    text(ox + 75, 140, "실행 대기열", "sm mut") +
    text(ox + 160, 228, "완료 " + done + " · 대기 " + waits(b), "sm mut");
  if (lock)
    g +=
      rect(ox + 250, 112, 64, 76, "panel", 6) +
      text(ox + 282, 202, "parked (heap)", "sm mut");
  [0, 1].forEach(k => {
    const [cx, cy] = C(ox, k);
    g += rect(cx - 40, cy - 20, 80, 40, pinned && flash ? "cmp" : "box", 8);
    g += text(cx, cy - 26, "carrier-" + (k + 1), "sm mut");
    if (pinned) g += text(cx + 62, cy + 4, "pinned", "sm b hot", "start");
  });
  return g + chips(a, b, p, [ox + 22, 110]);
}

export const viz: NetViz = {
  title: "synchronized 안에서 블로킹: pinning 과 ReentrantLock",
  label:
    "synchronized 안에서 블로킹하면 가상 스레드가 carrier 를 붙든 채 대기열이 밀리고 ReentrantLock 이면 unmount 되어 다음 가상 스레드가 mount 되는 과정",
  W: 680,
  H: 250,
  scenes() {
    const flick = (p: number) => Math.round(p * 8) % 2 === 0;
    const rows: [Lay, Lay, Lay, Lay, (p: number) => boolean, string][] = [
      [
        {},
        {},
        lm.s1,
        rm.s1,
        () => false,
        "V1 과 V2 가 carrier 에서 실행되고 V3 부터 V5 는 대기열에 있습니다.",
      ],
      [
        lm.s1,
        rm.s1,
        lm.left.s2,
        rm.right.s2,
        p => p > 0.5,
        "락 안에서 I/O 로 블로킹되면 왼쪽은 carrier 를 붙든 채, 오른쪽은 unmount 되어 carrier 를 비웁니다.",
      ],
      [
        lm.left.s2,
        rm.right.s2,
        lm.left.s3,
        rm.right.s3,
        () => true,
        "I/O 가 도는 동안 오른쪽에서는 V3 와 V4 가 끝나고 왼쪽 대기열은 그대로입니다.",
      ],
      [
        lm.left.s3,
        rm.right.s3,
        lm.left.s4,
        rm.right.s4,
        p => p < 0.5,
        "I/O 가 끝나면 왼쪽 V1 과 V2 가 이어서 실행되고 오른쪽 V1 은 빈 carrier 에 다시 mount 됩니다.",
      ],
      [
        lm.left.s4,
        rm.right.s4,
        lm.left.s5,
        rm.right.s5,
        () => false,
        "같은 시간 동안 ReentrantLock 쪽은 네 개, synchronized 쪽은 두 개가 끝납니다.",
      ],
    ];
    return rows.map(([al, ar, bl, br, pin, cap], i) =>
      scene(
        p =>
          panel(
            L,
            "synchronized + 블로킹",
            false,
            al,
            bl,
            p,
            DONE.left[i],
            pin(p),
            flick(p)
          ) +
          panel(
            R,
            "ReentrantLock + 블로킹",
            true,
            ar,
            br,
            p,
            DONE.right[i],
            false,
            false
          ),
        cap
      )
    );
  },
};
