import { arrow, rect, text, type NetViz } from "./svg.ts";
import { at, chip, node, sc, seg } from "./kcpsKit.ts";

const CALLER: [number, number] = [75, 108];
const LOAD: [number, number] = [345, 108];
const MARK_END: [number, number] = [205, 108];

type St = {
  cr: number;
  ld: number;
  busy: boolean;
  obj: boolean;
  sg: boolean;
  hl: "c" | "l" | null;
};

const bars = (s: St) => {
  const bar = (x: number, w: number, label: string) =>
    w > 0.5
      ? rect(x, 206, w, 24, "act", 4) +
        (w > 50 ? text(x + w / 2, 222, label, "b sm inv") : "")
      : "";
  return (
    text(20, 222, "스레드", "b") +
    rect(90, 202, 380, 32, "panel", 6) +
    bar(96, s.cr, "호출자") +
    bar(96 + s.cr, s.ld, "load") +
    rect(500, 202, 160, 32, s.busy ? "act" : "off", 6) +
    text(580, 223, s.busy ? "사용 중" : "비어 있음", s.busy ? "b inv" : "b")
  );
};

const base = (s: St, extra = "") =>
  text(
    345,
    46,
    s.sg ? "load(id, cont): Any?" : "load(id): User",
    s.sg ? "b mono sm hot" : "b mono sm"
  ) +
  node(20, 65, 110, 63, "호출자", s.hl === "c" ? "cmp" : "box") +
  node(290, 65, 110, 63, "load", s.hl === "l" ? "cmp" : "box") +
  rect(500, 30, 160, 130, "panel", 8) +
  text(580, 50, "힙", "b mut") +
  (s.obj
    ? rect(515, 62, 130, 84, "box", 6) +
      text(580, 82, "Continuation", "b") +
      text(580, 106, "context", "sm mut") +
      text(580, 126, "resumeWith", "sm mut")
    : rect(515, 62, 130, 84, "soft", 6)) +
  bars(s) +
  extra;

const S0: St = { cr: 100, ld: 0, busy: true, obj: true, sg: true, hl: null };

export const viz: NetViz = {
  title: "suspend 함수 호출: Continuation 을 넘기고 두 종류 값을 받는다",
  label:
    "suspend fun load 가 Continuation 파라미터를 받고, 끝나면 User, 중단되면 COROUTINE_SUSPENDED 를 반환하는 흐름",
  W: 680,
  H: 250,
  scenes() {
    const flow = arrow(135, 96, 285, 96, "wire faint");
    return [
      sc(
        12,
        t => {
          const a = seg(t, 0, 0.7);
          const [x] = at([150, 0], [250, 0], a);
          const st = {
            ...S0,
            ld: 120 * seg(t, 0.6, 1),
            sg: a >= 1,
            obj: t > 0.85,
          };
          return (
            base(st, flow) +
            (a < 1 ? chip(x, 82, "id") + chip(x, 112, "cont", "bluebox") : "")
          );
        },
        "호출자가 id 에 cont 를 더해 넘기자 시그니처가 load(id, cont): Any? 로 바뀝니다."
      ),
      sc(
        11,
        t => {
          const a = seg(t, 0.2, 1);
          const [x] = at(LOAD, CALLER, a);
          const st: St = {
            ...S0,
            ld: 120 * (1 - seg(t, 0, 0.4)),
            hl: a > 0.9 ? "c" : "l",
          };
          return (
            base(st) +
            chip(x, CALLER[1], "User", "bluebox") +
            text(210, 86, "Any?", "b hot")
          );
        },
        "끝까지 실행되면 User 칩이 호출자로 돌아갑니다."
      ),
      sc(
        14,
        t => {
          const mk = seg(t, 0.2, 0.8);
          const shrink = seg(t, 0.65, 0.95);
          const st: St = {
            ...S0,
            cr: 100 * (1 - shrink),
            ld: 120 * (1 - shrink),
            busy: t < 0.95,
          };
          let g = base(st);
          if (mk > 0) {
            const [x] = at(LOAD, MARK_END, mk);
            g +=
              chip(x, 112, "COROUTINE_SUSPENDED", "act") +
              text(210, 86, "Any?", "b hot");
          }
          return g;
        },
        "COROUTINE_SUSPENDED 가 돌아가면 스택 막대가 사라지고 스레드가 비지만 힙의 Continuation 은 남습니다.",
        110
      ),
      sc(
        14,
        t => {
          const f = seg(t, 0, 0.35);
          const run = seg(t, 0.35, 0.6);
          const ret = seg(t, 0.65, 1);
          const st = {
            cr: 100 * seg(t, 0.9, 1),
            ld: 120 * run * (1 - seg(t, 0.65, 0.8)),
            busy: t > 0.35,
            hl: null,
          };
          let g = base({ ...S0, ...st }, node(150, 150, 110, 36, "완료 신호"));
          const [ex, ey] = at([275, 170], [455, 170], f);
          g += f < 1 ? chip(ex, ey, "resumeWith", "bluebox") : "";
          if (f >= 1 && ret === 0) g += rect(515, 62, 130, 84, "cmp", 6);
          if (ret > 0) {
            const [x] = at(LOAD, CALLER, ret);
            g += chip(x, 112, "User", "bluebox");
          }
          return g;
        },
        "완료 신호가 resumeWith 로 힙의 Continuation 을 깨우면 load 가 이어져 User 가 돌아갑니다."
      ),
    ];
  },
};
