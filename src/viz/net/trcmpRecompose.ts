import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];

export const FRAMES = 3;
export const THRESHOLD_HITS = 1;

const ROW = [80, 180];
const COMP = { x: 150, w: 120 };
const LAY = { x: 310, w: 90 };
const DRW = { x: 440, w: 90 };

type Row = {
  dot?: P;
  n: number;
  label: string;
  lit?: number;
  bypass?: boolean;
  src?: string;
};

function row(cy: number, r: Row): string {
  let g = "";
  if (r.bypass) g += line(142, cy - 32, 278, cy - 32, "wire dash faint");
  const lit = (i: number) => (r.lit === i ? "cmp" : "box");
  g += rect(COMP.x, cy - 18, COMP.w, 36, lit(0), 6);
  g += rect(LAY.x, cy - 18, LAY.w, 36, lit(1), 6);
  g += rect(DRW.x, cy - 18, DRW.w, 36, lit(2), 6);
  g += circle(46, cy + 9, 8, "bluebox");
  if (r.dot) g += circle(r.dot[0], r.dot[1], 5, "act");
  g += text(COMP.x + COMP.w / 2, cy - 3, "composition", "sm b");
  g += text(LAY.x + LAY.w / 2, cy - 3, "layout", "sm b");
  g += text(DRW.x + DRW.w / 2, cy - 3, "draw", "sm b");
  g += text(46, cy - 6, r.src ?? "드래그", "sm mut");
  g += text(10, cy + 34, r.label, "sm mut", "start");
  g += text(670, cy + 4, "composition " + r.n + "회", "sm b", "end");
  return g;
}

const inBox = (x: number, b: { x: number; w: number }) =>
  x >= b.x && x <= b.x + b.w;
const litAt = (x: number, bypass: boolean) =>
  inBox(x, COMP)
    ? bypass
      ? -1
      : 0
    : inBox(x, LAY)
      ? 1
      : inBox(x, DRW)
        ? 2
        : -1;

const scene = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs: 100,
  caption,
});

const A = "composition 에서 읽음";
const B = "람다로 넘겨 graphicsLayer 안에서 읽음";

const bypassPath = (cy: number): P[] => [
  [62, cy + 9],
  [140, cy + 9],
  [152, cy - 32],
  [268, cy - 32],
  [300, cy + 9],
  [530, cy + 9],
];

function pass(cy: number, bypass: boolean, n0: number, other: () => string) {
  const out: string[] = [];
  const path: P[] = bypass
    ? bypassPath(cy)
    : [
        [62, cy + 9],
        [530, cy + 9],
      ];
  for (let k = 0; k < FRAMES; k++) {
    moveAlong(path, 6, (x, y) => {
      const n = bypass ? n0 : n0 + k + (x >= 210 ? 1 : 0);
      const r: Row = {
        dot: [x, y],
        n,
        lit: litAt(x, bypass),
        bypass,
        label: bypass ? B : A,
      };
      out.push(cy === ROW[0] ? row(cy, r) + other() : other() + row(cy, r));
    });
  }
  return out;
}

const VALUES = ["페이저 오프셋", "turn 진행률", "핀치 배율"];
const VROW = [44, 114, 184];
const VSTEPS = 9;
const VGAP = 3;

export const viz: NetViz = {
  title: "프레임마다 바뀌는 값을 읽는 위치",
  label:
    "드래그 프레임 값을 composition 에서 읽으면 세 단계를 모두 거치고 람다로 읽으면 composition 을 건너뛰며, 임계값 통과와 프레임 값 셋의 흐름도 보여 준다",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const idleA = () => row(ROW[0], { n: FRAMES, label: A });
    const idleB = () => row(ROW[1], { n: 0, label: B, bypass: true });
    const s1 = pass(ROW[0], false, 0, idleB);
    const s2 = pass(ROW[1], true, 0, idleA);

    const trackY = 130;
    const X0 = 40;
    const X1 = 250;
    const XT = 145;
    const KN = 14;
    const KT = 7;
    const fly = moveAlong(
      [
        [XT, trackY - 22],
        [XT, 58],
        [322, 58],
      ],
      5,
      (x, y) => [x, y] as P
    );
    const draw3 = (k: number) => {
      const x = lerp(X0, X1, k / KN);
      const chip = k >= KT && k < KT + fly.length ? fly[k - KT] : undefined;
      const hit = k >= KT + fly.length;
      let g = line(X0, trackY, X1, trackY, "wire");
      g += line(XT, trackY - 18, XT, trackY + 18, "wire dash");
      g += line(XT, trackY - 20, XT, 58, "wire dash faint");
      g += rect(330, 40, 120, 36, hit ? "cmp" : "box", 6);
      g += rect(480, trackY - 18, 90, 36, "cmp", 6);
      g += arrow(XT, 58, 328, 58, "wire faint");
      if (chip) g += circle(chip[0], chip[1], 5, "act");
      g += circle(x, trackY, 6, "bluebox");
      g += text(X0, trackY - 24, "드래그 값", "sm mut", "start");
      g += text(XT, trackY + 34, "임계값", "sm b hot");
      g += text(390, 62, "composition", "sm b");
      g += text(525, trackY + 4, "draw", "sm b");
      g += text(
        670,
        62,
        "composition " + (hit ? THRESHOLD_HITS : 0) + "회",
        "sm b",
        "end"
      );
      g += text(525, trackY + 34, "draw " + k + "회", "sm b");
      return g;
    };
    const s3 = Array.from({ length: KN + 1 }, (_, k) => draw3(k));

    const vtrail = VROW.map(cy =>
      moveAlong(bypassPath(cy), VSTEPS, (x, y) => [x, y] as P)
    );
    const s4 = Array.from({ length: VSTEPS + 2 * VGAP + 1 }, (_, f) =>
      VROW.map((cy, i) => {
        const k = f - i * VGAP;
        const dot = k >= 0 && k < VSTEPS ? vtrail[i][k] : undefined;
        return row(cy, {
          dot,
          n: 0,
          label: "람다로 읽음",
          bypass: true,
          src: VALUES[i],
          lit: dot ? litAt(dot[0], true) : undefined,
        });
      }).join("")
    );

    return [
      scene(
        s1,
        "composition 에서 값을 읽으면 프레임 점마다 세 단계를 모두 지나 실행 횟수가 쌓입니다."
      ),
      scene(
        s2,
        "람다로 넘겨 읽으면 프레임 점이 composition 을 비껴 layout 과 draw 만 지납니다."
      ),
      scene(
        s3,
        "드래그 값이 움직이는 동안 draw 는 계속 돌고 임계값을 지날 때만 composition 이 한 번 돕니다."
      ),
      scene(
        s4,
        "페이저 오프셋, turn 진행률, 핀치 배율 점이 모두 composition 을 비껴 지납니다."
      ),
    ];
  },
};
