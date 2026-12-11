import { queueFrames } from "../ds/queueFrames.ts";
import {
  arrow,
  lerp,
  moveAlong,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip } from "./stqKit.ts";

export type QEv = {
  kind: "enq" | "deq";
  v: string;
  slot: number;
  head: [number, number];
  tail: [number, number];
  after: (string | null)[];
  size: number;
};

/** 큐 Frames 모델에서 slot 을 가리키는 첫 프레임과 그다음 프레임 쌍을 사건 하나로 묶는다. */
export function events(): QEv[] {
  const fs = queueFrames();
  const out: QEv[] = [];
  for (let i = 1; i < fs.length - 1; i++) {
    const f = fs[i];
    const g = fs[i + 1];
    const kind = f.op.startsWith("enqueue")
      ? "enq"
      : f.op === "dequeue()"
        ? "deq"
        : null;
    if (!kind || f.hot === null) continue;
    out.push({
      kind,
      v: f.slots[f.hot] as string,
      slot: f.hot,
      head: [f.head, g.head],
      tail: [f.tail, g.tail],
      after: g.slots,
      size: g.size,
    });
    i++;
  }
  return out;
}

const CAPN = 6;
const CX = 340;
const CY = 140;
const R = 64;
const PR = 124;
const FL = 6;
const SL = 2;
const OUT = (j: number) => 44 + 44 * j;
const deg = (a: number) => (a * Math.PI) / 180;
const ang = (p: number) => -90 + 60 * p;
const at = (a: number, r: number): [number, number] => [
  CX + r * Math.cos(deg(a)),
  CY + r * Math.sin(deg(a)),
];

type St = {
  slots: (string | null)[];
  head: number;
  tail: number;
  size: number;
  outs: string[];
  mv: { x: number; y: number; v: string } | null;
};

function draw(st: St): string {
  let g = "";
  for (let i = 0; i < CAPN; i++) {
    const [x, y] = at(ang(i), R);
    const v = st.slots[i];
    g += chip(x, y, v ?? "", v ? "box" : "off", 38, 30);
    const [nx, ny] = at(ang(i), R + 30);
    g += text(nx, ny + 4, i, "sm mut");
  }
  g += text(640, 276, "원소 수 " + st.size, "b", "end");
  const [h1x, h1y] = at(ang(st.head) - 20, 28);
  const [h2x, h2y] = at(ang(st.head) - 20, 42);
  const [hlx, hly] = at(ang(st.head) - 20, 17);
  const [t1x, t1y] = at(ang(st.tail) + 20, 104);
  const [t2x, t2y] = at(ang(st.tail) + 20, 87);
  const [tlx, tly] = at(ang(st.tail) + 20, 116);
  g +=
    arrow(h1x, h1y, h2x, h2y, "wire ink") +
    text(hlx, hly + 4, "head", "sm b") +
    arrow(t1x, t1y, t2x, t2y, "wire blue") +
    text(tlx, tly + 4, "tail", "sm b blue");
  g += text(36, CY - 28, "꺼낸 순서", "sm mut", "start");
  g += text(640, CY - 28, "넣을 값", "sm mut", "end");
  st.outs.forEach((v, j) => (g += chip(OUT(j), CY, v, "box", 36)));
  if (st.mv) g += chip(st.mv.x, st.mv.y, st.mv.v, "act", 36);
  return g;
}

/** 바깥 원 위의 반지름 PR 호를 따라 각도 a0 에서 a1 까지 */
const arc = (a0: number, a1: number): [number, number][] => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 15));
  return Array.from({ length: n + 1 }, (_, k) => at(lerp(a0, a1, k / n), PR));
};
const norm = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

export const viz: NetViz = {
  title: "원형 큐에서 head 와 tail 이 도는 모습",
  label: "용량 6 원형 큐에 A~D 를 넣고 두 개를 꺼낸 뒤 E~H 를 넣는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const evs = events();
    let slots: (string | null)[] = Array(CAPN).fill(null);
    let size = 0;
    let outs: string[] = [];
    let head = 0;
    let tail = 0;
    const still = () => draw({ slots, head, tail, size, outs, mv: null });
    const play = (list: QEv[], caption: string, init = false): Scene => {
      const steps: string[] = init ? [still()] : [];
      for (const e of list) {
        const a = ang(e.slot);
        const path: [number, number][] =
          e.kind === "enq"
            ? [[620, CY], at(0, PR), ...arc(0, norm(a)).slice(1), at(a, R)]
            : [
                at(a, R),
                at(a, PR),
                ...arc(a, 180).slice(1),
                [OUT(outs.length), CY],
              ];
        const base = e.kind === "enq" ? slots : e.after;
        const fl = moveAlong(path, FL, (x, y) =>
          draw({ slots: base, head, tail, size, outs, mv: { x, y, v: e.v } })
        );
        slots = e.after;
        size = e.size;
        if (e.kind === "deq") outs = [...outs, e.v];
        const h1 = e.head[1] < e.head[0] ? e.head[1] + CAPN : e.head[1];
        const t1 = e.tail[1] < e.tail[0] ? e.tail[1] + CAPN : e.tail[1];
        const slide = tween(SL, t =>
          draw({
            slots,
            head: lerp(e.head[0], h1, t),
            tail: lerp(e.tail[0], t1, t),
            size,
            outs,
            mv: null,
          })
        );
        head = e.head[1];
        tail = e.tail[1];
        steps.push(...fl.slice(0, -1), still(), ...slide.slice(0, -1), still());
      }
      return { svg: steps[steps.length - 1], steps, caption, stepMs: 95 };
    };
    return [
      play(
        evs.slice(0, 4),
        "비어 있을 때 head 와 tail 은 모두 0, A~D 를 넣으면 tail 은 4 가 됩니다.",
        true
      ),
      play(evs.slice(4, 6), "A, B 가 나가고 head 가 2 로 이동합니다."),
      play(
        evs.slice(6, 8),
        "E, F 가 들어가며 tail 이 5 를 지나 0 으로 돌아갑니다."
      ),
      play(
        evs.slice(8, 10),
        "G, H 가 앞쪽 빈 칸을 쓰고 6칸이 차면 head 와 tail 은 같은 칸 2 입니다."
      ),
    ];
  },
};
