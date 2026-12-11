import {
  circle,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];
type Val = "A" | "B";

const CY = 96;
const X0 = 90;
const X1 = 281;
const COMP = { x: 300, w: 140 };

type St = {
  chip?: { p: P; v: Val };
  n: number;
  lit?: boolean;
  skip?: boolean;
  label: string;
};

function draw(s: St): string {
  let g = "";
  g += rect(COMP.x, CY - 22, COMP.w, 44, s.lit ? "cmp" : "box", 6);
  g += circle(46, CY, 8, "bluebox");
  if (s.chip)
    g +=
      rect(
        s.chip.p[0] - 17,
        s.chip.p[1] - 8,
        34,
        16,
        s.chip.v === "A" ? "bluebox" : "act",
        4
      ) + text(s.chip.p[0], s.chip.p[1] + 4, s.chip.v, "sm b inv");
  g += text(10, CY - 20, "StateFlow 방출", "sm mut", "start");
  g += text(COMP.x + COMP.w / 2, CY + 4, "composition", "sm b");
  if (s.skip) g += text(COMP.x + COMP.w / 2, CY - 32, "건너뜀", "sm b hot");
  g += text(670, CY + 4, "composition " + s.n + "회", "sm b", "end");
  g += text(10, CY + 52, s.label, "sm mut", "start");
  return g;
}

/** 방출 하나: compose 면 상자에 닿아 횟수가 오르고, 아니면 닿은 뒤 되돌아간다. */
function emit(v: Val, compose: boolean, n: number, label: string): string[] {
  if (compose) {
    const f = moveAlong(
      [
        [X0, CY],
        [X1, CY],
      ],
      5,
      (x, y) => draw({ chip: { p: [x, y], v }, n, label })
    );
    return [...f, draw({ n: n + 1, lit: true, label })];
  }
  const inn = moveAlong(
    [
      [X0, CY],
      [X1, CY],
    ],
    4,
    (x, y) => draw({ chip: { p: [x, y], v }, n, label })
  );
  const back = moveAlong(
    [
      [X1, CY],
      [150, CY],
    ],
    3,
    (x, y) => draw({ chip: { p: [x, y], v }, n, skip: true, label })
  );
  return [...inn, ...back, draw({ n, skip: true, label })];
}

const scene = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs: 100,
  caption,
});

export const viz: NetViz = {
  title: "같은 값이 다시 들어올 때의 재구성",
  label:
    "unstable 모델은 같은 값에도 재구성되고, 안정 타입으로 선언하면 같은 값은 건너뛰며, 값이 바뀌면 재구성되고, 전제를 깨면 바뀐 값도 건너뛴다",
  W: 680,
  H: 170,
  scenes(): Scene[] {
    const L1 = "unstable 모델";
    const L2 = "stable 로 선언한 모델";
    const L3 = "stable 로 선언한 모델 · 값이 바뀜";
    const L4 = "전제를 깬 모델 (가변 컬렉션 필드)";
    return [
      scene(
        [...emit("A", true, 0, L1), ...emit("A", true, 1, L1)],
        "같은 값 A 가 두 번 들어와도 unstable 모델은 방출마다 composition 이 돕니다."
      ),
      scene(
        [...emit("A", true, 0, L2), ...emit("A", false, 1, L2)],
        "stable 로 선언한 모델은 같은 값 A 가 다시 들어오면 composition 을 건너뜁니다."
      ),
      scene(
        [...emit("A", true, 0, L3), ...emit("B", true, 1, L3)],
        "값이 A 에서 B 로 바뀌면 stable 모델도 composition 이 다시 돕니다."
      ),
      scene(
        [...emit("A", true, 0, L4), ...emit("B", false, 1, L4)],
        "전제를 깬 모델은 값이 A 에서 B 로 바뀌어도 composition 을 건너뜁니다."
      ),
    ];
  },
};
