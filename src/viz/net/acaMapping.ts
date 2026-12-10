import {
  circle,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { CX, CY, R, polar, rings } from "./acaCleanRings.ts";

type Pt = [number, number];
const CHIP_X = 500;
const CHIP_W = 150;

/** Google 가이드 구성 요소, 대응하는 원(0 은 Entities), 띠 위 각도, 칩 중심 y. */
export const MAP = [
  { name: "UI 요소", ring: 3, deg: -50, y: 35 },
  { name: "ViewModel", ring: 2, deg: -35, y: 95 },
  { name: "UseCase (선택)", ring: 1, deg: -10, y: 155 },
  { name: "Repository", ring: 2, deg: 25, y: 215 },
  { name: "DataSource", ring: 3, deg: 45, y: 275 },
];

type St = {
  head: string;
  done: number[];
  hl?: number;
  fly?: [number, number];
  frac?: number[];
  dx?: number;
};

const draw = (s: St) => {
  let g = text(16, 24, s.head, "h", "start") + rings(s.frac, s.hl ?? -1);
  const dx = s.dx ?? 0;
  MAP.forEach((m, i) => {
    const p = polar(m.ring, m.deg);
    const on = s.done.includes(i);
    const away = s.fly?.[0] === i;
    g +=
      (dx
        ? ""
        : line(CHIP_X, m.y, p[0], p[1], on ? "wire hot" : "wire faint")) +
      rect(
        CHIP_X + dx,
        m.y - 14,
        CHIP_W,
        28,
        on ? "cmp" : away || m.name.includes("선택") ? "off" : "box",
        6
      ) +
      (away
        ? ""
        : text(
            CHIP_X + dx + CHIP_W / 2,
            m.y + 4,
            m.name,
            "b" + (on ? " hot" : "")
          )) +
      (on ? circle(p[0], p[1], 4, "act") : "");
  });
  if (s.fly) {
    const [i, t] = s.fly;
    const m = MAP[i];
    const p = polar(m.ring, m.deg);
    const cx = CHIP_X + CHIP_W / 2 + (p[0] - CHIP_X - CHIP_W / 2) * t;
    const cy = m.y + (p[1] - m.y) * t;
    const w = CHIP_W + (10 - CHIP_W) * t;
    g += rect(cx - w / 2, cy - 5 - 9 * (1 - t), w, 10 + 18 * (1 - t), "cmp", 6);
    if (t < 0.4) g += text(cx, cy + 4, m.name, "b hot");
  }
  return g;
};

const sc = (caption: string, st: St[]): Scene => {
  const steps = st.map(draw);
  return { svg: steps[steps.length - 1], steps, stepMs: 60, caption };
};

/** 칩 하나가 자기 원 띠로 날아가고, 도착하면 그 원이 강조된 채 칩이 켜진다. */
const move = (i: number, before: number[]): St[] => {
  const m = MAP[i];
  const head = m.name.replace(" (선택)", "");
  return [
    ...tween(9, t => ({
      head,
      done: before,
      fly: [i, t] as [number, number],
    })),
    ...tween(3, () => ({ head, done: [...before, i], hl: m.ring })),
  ];
};

export const viz: NetViz = {
  title: "구글 가이드 구성 요소가 놓이는 원",
  label:
    "UI 요소, ViewModel, UseCase, Repository, DataSource 가 Clean Architecture 의 어느 원에 대응하는지",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const intro = tween(14, t => ({
      head: "대응",
      done: [] as number[],
      frac: [0, 1, 2, 3].map(k => Math.max(0, Math.min(1, t * 8 - k))),
      dx: Math.round(Math.max(0, 1 - Math.max(0, t - 0.4) / 0.6) * 200),
    }));
    return [
      sc(
        "왼쪽은 Clean 의 네 원, 오른쪽은 구글 가이드의 구성 요소입니다.",
        intro
      ),
      sc("UI 요소와 DataSource 는 둘 다 Frameworks & Drivers 로 포개집니다.", [
        ...move(0, []),
        ...move(4, [0]),
      ]),
      sc("ViewModel 과 Repository 는 Interface Adapters 에 대응합니다.", [
        ...move(1, [0, 4]),
        ...move(3, [0, 4, 1]),
      ]),
      sc(
        "선택인 UseCase 는 Clean 에서 필수인 Use Cases 에 대응합니다.",
        move(2, [0, 4, 1, 3])
      ),
    ];
  },
};
