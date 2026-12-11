import {
  arrow,
  circle,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { hold, pos, scene, type Pt } from "./proctKit.ts";
import { stateFrames, type Edge, type PState } from "../process/stateFrames.ts";

export const CENTER: Record<PState, Pt> = {
  new: [60, 80],
  ready: [210, 80],
  running: [410, 80],
  terminated: [610, 80],
  waiting: [310, 200],
};
const EDGE: Record<Edge, Pt[]> = {
  admitted: [
    [106, 80],
    [164, 80],
  ],
  dispatch: [
    [256, 70],
    [364, 70],
  ],
  interrupt: [
    [364, 92],
    [256, 92],
  ],
  exit: [
    [456, 80],
    [564, 80],
  ],
  ioWait: [
    [395, 100],
    [345, 180],
  ],
  ioDone: [
    [275, 180],
    [225, 100],
  ],
};
const LABEL: [string, number, number, "start" | "middle" | "end"][] = [
  ["admitted", 135, 68, "middle"],
  ["dispatch", 310, 62, "middle"],
  ["interrupt", 310, 112, "middle"],
  ["exit", 510, 68, "middle"],
  ["I/O 요청", 392, 146, "start"],
  ["I/O 완료", 242, 146, "end"],
];

type St = { at: Pt; cur: PState | null; ts: number; io: number };

function draw(s: St): string {
  let g = "";
  for (const e of Object.values(EDGE))
    g += arrow(e[0][0], e[0][1], e[1][0], e[1][1], "wire");
  for (const [t, x, y, a] of LABEL) g += text(x, y, t, "sm mut", a);
  for (const k of Object.keys(CENTER) as PState[]) {
    const [cx, cy] = CENTER[k];
    g +=
      rect(cx - 46, cy - 20, 92, 40, s.cur === k ? "cmp" : "box") +
      text(cx, cy - 28, k, "b mono");
  }
  g +=
    text(410, 24, "타임 슬라이스", "sm mut") + rect(364, 30, 92, 7, "panel", 3);
  if (s.ts > 0.02) g += rect(364, 30, 92 * s.ts, 7, "bluebox", 3);
  g += rect(264, 226, 92, 7, "panel", 3) + text(310, 246, "I/O 진행", "sm mut");
  if (s.io > 0.02) g += rect(264, 226, 92 * s.io, 7, "bluebox", 3);
  return (
    g +
    circle(s.at[0], s.at[1], 10, "act") +
    text(s.at[0], s.at[1] + 4, "P1", "sm b inv")
  );
}

export const viz: NetViz = {
  title: "프로세스 하나가 상태를 오가는 길",
  label:
    "프로세스 한 개가 new, ready, running, waiting, terminated 상태를 옮겨 다니는 과정",
  W: 680,
  H: 256,
  scenes(): Scene[] {
    const fr = stateFrames();
    let st: St = { at: CENTER.new, cur: "new", ts: 0, io: 0 };
    const snap = (p: Partial<St> = {}) => draw((st = { ...st, ...p }));
    const go = (i: number, n: number): string[] => {
      const from = fr[i - 1].state;
      const to = fr[i].state;
      const pts = [CENTER[from], ...EDGE[fr[i].via as Edge], CENTER[to]];
      st = {
        ...st,
        ts: from === "running" ? 0 : st.ts,
        io: from === "waiting" ? 0 : st.io,
      };
      return tween(n, t => snap({ at: pos(pts, t), cur: t === 1 ? to : null }));
    };
    const fill = (k: "ts" | "io", n: number) => tween(n, t => snap({ [k]: t }));
    const rest = (n: number) => hold(n, 0).map(() => snap());
    return [
      scene(
        [...rest(3), ...go(1, 6), ...rest(2), ...go(2, 7), ...rest(2)],
        "프로세스가 new 에서 ready 로 들어가고 CPU 를 받아 running 이 됩니다."
      ),
      scene(
        [
          ...fill("ts", 6),
          ...rest(1),
          ...go(3, 7),
          ...rest(2),
          ...go(4, 7),
          ...rest(2),
        ],
        "타임 슬라이스가 끝나면 ready 로 돌아갔다가 다시 CPU 를 받습니다."
      ),
      scene(
        [...go(5, 7), ...rest(1), ...fill("io", 6), ...rest(1)],
        "I/O 를 요청하면 waiting 으로 가서 끝나기를 기다립니다."
      ),
      scene(
        [...go(6, 7), ...rest(4), ...go(7, 7), ...rest(2)],
        "I/O 가 끝나면 ready 로 돌아와 다시 CPU 를 기다립니다."
      ),
      scene([...go(8, 7), ...rest(3)], "실행을 마치면 terminated 가 됩니다."),
    ];
  },
};
