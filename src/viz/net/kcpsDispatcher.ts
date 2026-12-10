import { rect, circle, text, type NetViz } from "./svg.ts";
import { at, chip, node, sc, seg } from "./kcpsKit.ts";

export const POOLS = ["Default", "IO", "Main"] as const;
export type Pool = (typeof POOLS)[number];
const LY = [50, 118, 186];
const LX = 440;
const SLOT = 640;
const SLOTS: Record<Pool, number[]> = {
  Default: [560, 585, 610],
  IO: [560, 585, 610],
  Main: [],
};
const WRAP: [number, number] = [285, 150];

const lanes = (busy: Pool | null) =>
  POOLS.map((p, i) => {
    const y = LY[i];
    const name =
      p === "IO"
        ? text(LX + 12, y - 2, p, "b mono", "start") +
          text(LX + 12, y + 16, "Default 와 공유", "sm mut", "start")
        : text(LX + 12, y + 4, p, "b mono", "start");
    return (
      rect(LX, y - 24, 220, 48, busy === p ? "cmp" : "panel", 8) +
      name +
      [...SLOTS[p], SLOT].map(x => circle(x, y, 8, "soft")).join("")
    );
  }).join("");

const poolY = (p: Pool) => LY[POOLS.indexOf(p)];
const laneAt = (p: Pool): [number, number] => [SLOT, poolY(p)];

const base = (busy: Pool | null, wrapHot = false) =>
  node(20, 110, 90, 40, "완료 신호") +
  rect(190, 96, 140, 82, wrapHot ? "cmp" : "panel", 8) +
  text(260, 114, "Dispatcher", "b") +
  lanes(busy);

export const viz: NetViz = {
  title: "Dispatcher: 재개를 실행할 스레드 풀 고르기",
  label:
    "완료 신호로 resumeWith 가 불려도 Dispatcher 가 감싼 Continuation 을 Default 스레드 풀이나 Main 스레드로 보내고, Main 에서 withContext 로 IO 디스패처에 갔다 돌아오는 흐름",
  W: 680,
  H: 250,
  scenes() {
    const k = (p: [number, number]) => chip(p[0], p[1], "cont", "bluebox");
    const sig = (a: number) =>
      a > 0 && a < 1
        ? chip(...at([150, 130], [195, 150], a), "resumeWith", "act")
        : "";
    return [
      sc(
        10,
        t => {
          const a = seg(t, 0, 0.7);
          return base(null, a >= 1) + k(WRAP) + sig(a);
        },
        "Default 처럼 Dispatcher 가 있으면 resumeWith 가 불린 자리에서 잇지 않고 감싼 Continuation 이 Dispatcher 를 거칩니다.",
        110
      ),
      sc(
        10,
        t => {
          const a = seg(t, 0.1, 1);
          return (
            base(a > 0.9 ? "Default" : null, a < 0.2) +
            k(at(WRAP, laneAt("Default"), a))
          );
        },
        "Dispatchers.Default 이면 공유 스레드 풀의 스레드에서 이어 실행됩니다."
      ),
      sc(
        12,
        t => {
          const a = seg(t, 0, 0.3);
          const b = seg(t, 0.3, 1);
          return (
            base(b > 0.9 ? "Main" : null, a >= 1 && b < 0.2) +
            sig(a) +
            (a >= 1 ? k(at(WRAP, laneAt("Main"), b)) : "")
          );
        },
        "다른 코루틴의 완료 신호도 같은 길을 거치지만 Main 이면 메인 스레드로 갑니다."
      ),
      sc(
        10,
        t => {
          const a = seg(t, 0.1, 1);
          return (
            base(a > 0.9 ? "IO" : a < 0.2 ? "Main" : null) +
            k(at(laneAt("Main"), laneAt("IO"), a))
          );
        },
        "Main 에서 withContext(Dispatchers.IO) 를 만나면 블록이 다른 디스패처로 옮겨 실행됩니다."
      ),
      sc(
        10,
        t => {
          const a = seg(t, 0.1, 1);
          return (
            base(a > 0.9 ? "Main" : a < 0.2 ? "IO" : null) +
            k(at(laneAt("IO"), laneAt("Main"), a))
          );
        },
        "블록이 끝나면 원래 디스패처인 Main 으로 돌아와 재개합니다."
      ),
    ];
  },
};
