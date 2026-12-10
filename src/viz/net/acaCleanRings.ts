import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const CX = 230;
export const CY = 150;
/** 안쪽부터 Entities, Use Cases, Interface Adapters, Frameworks & Drivers 의 바깥 반지름. */
export const R = [35, 70, 105, 140];
export const NAMES = [
  "Entities",
  "Use Cases",
  "Interface Adapters",
  "Frameworks & Drivers",
];
const LABEL_Y = [CY + 4, CY - 52 + 4, CY - 87 + 4, CY - 122 + 4];

/** 안쪽 원 번호 k 의 띠 한가운데에서 각도(도) 위치. */
export const polar = (k: number, deg: number): [number, number] => {
  const r = k === 0 ? 0 : (R[k] + R[k - 1]) / 2;
  const a = (deg * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
};

/** frac[k] 가 1 이면 k번째 원이 다 그려지고 이름표가 붙는다. */
export function rings(frac: number[] = [1, 1, 1, 1], hl = -1): string {
  let g = "";
  for (let k = 3; k >= 0; k--) {
    if (frac[k] <= 0) continue;
    g += circle(CX, CY, R[k] * Math.min(1, frac[k]), k === 0 ? "cmp" : "panel");
  }
  if (hl >= 1)
    g +=
      circle(CX, CY, R[hl], "wire hot") + circle(CX, CY, R[hl - 1], "wire hot");
  for (let k = 0; k < 4; k++)
    if (frac[k] >= 1)
      g += text(CX, LABEL_Y[k], NAMES[k], "sm b" + (hl === k ? " hot" : ""));
  return g;
}

type Pt = [number, number];
const chipAt = (x: number, y: number, w: number, label: string, cls = "box") =>
  rect(x, y, w, 28, cls, 6) +
  text(x + w / 2, y + 18, label, "b" + (cls === "cmp" ? " hot" : ""));
const mark = (p: Pt, cls = "act") => circle(p[0], p[1], 4, cls);
const dotAt = (p: Pt, cls = "act", r = 6) => circle(p[0], p[1], r, cls);

const ROOM: Pt = polar(3, 30);
const IMPL: Pt = polar(2, 0);
const IFACE: Pt = polar(1, -30);
const CHIP_X = 480;

type St = {
  head: string;
  frac?: number[];
  show?: boolean;
  ifaceOn?: boolean;
  implOn?: boolean;
  dot?: [number, number, string, number];
  cross?: boolean;
};

const draw = (s: St) => {
  let g = text(16, 24, s.head, "h", "start") + rings(s.frac);
  const f = s.frac ?? [1, 1, 1, 1];
  if (f[3] >= 1 && s.show) {
    g +=
      line(CHIP_X, 215, ROOM[0], ROOM[1], "wire faint") +
      mark(ROOM, "bluebox") +
      chipAt(CHIP_X, 201, 120, "Room");
  }
  if (s.ifaceOn) {
    g +=
      line(CHIP_X, 100, IFACE[0], IFACE[1], "wire faint") +
      mark(IFACE) +
      chipAt(CHIP_X, 86, 150, "Repository 인터페이스", "cmp");
  }
  if (s.implOn) {
    g +=
      line(CHIP_X, 150, IMPL[0], IMPL[1], "wire faint") +
      mark(IMPL, "bluebox") +
      chipAt(CHIP_X, 136, 120, "RepositoryImpl");
  }
  if (s.cross)
    g += text(
      s.dot ? s.dot[0] : 380,
      (s.dot ? s.dot[1] : 160) - 12,
      "✕",
      "h hot"
    );
  if (s.dot) g += dotAt([s.dot[0], s.dot[1]], s.dot[2], s.dot[3]);
  return g;
};

const sc = (caption: string, st: St[]): Scene => {
  const steps = st.map(draw);
  return { svg: steps[steps.length - 1], steps, stepMs: 60, caption };
};
const go = (pts: Pt[], n: number, cls: string, r = 5) =>
  moveAlong(
    pts,
    n,
    (x, y) => [x, y, cls, r] as [number, number, string, number]
  );

export const viz: NetViz = {
  title: "클린 아키텍처의 동심원과 의존성 규칙",
  label:
    "동심원 네 겹 사이에서 의존이 안쪽으로만 향하고 인터페이스로 의존성이 역전되는 과정",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const grow = tween(16, t => {
      const p = t * 4;
      return {
        head: "안쪽에서 바깥으로",
        frac: [0, 1, 2, 3].map(k => Math.max(0, Math.min(1, p - k))),
      };
    });
    const inward = go(
      [
        [ROOM[0] + 60, CY],
        [IMPL[0] + 10, CY],
        [CX + 36, CY],
      ],
      18,
      "bluebox"
    ).map(d => ({ head: "의존 방향", dot: d }));
    const toRoom = (a: number, b: number) => lerp(a, b, 0.6);
    const out = go(
      [IFACE, [toRoom(IFACE[0], ROOM[0]), toRoom(IFACE[1], ROOM[1])]],
      9,
      "act"
    );
    const back = go(
      [[toRoom(IFACE[0], ROOM[0]), toRoom(IFACE[1], ROOM[1])], IFACE],
      9,
      "act"
    );
    const last = out[out.length - 1];
    const bounce: St[] = [
      ...out.map(d => ({ head: "안쪽 → 바깥 호출", show: true, dot: d })),
      ...tween(3, () => ({
        head: "안쪽 → 바깥 호출",
        show: true,
        dot: last,
        cross: true,
      })),
      ...back.map(d => ({ head: "안쪽 → 바깥 호출", show: true, dot: d })),
    ];
    const impl = go([IMPL, IFACE], 10, "bluebox").map(d => ({
      head: "구현",
      show: true,
      ifaceOn: true,
      implOn: true,
      dot: d,
    }));
    const call = go([IFACE, IMPL], 10, "act", 6).map(d => ({
      head: "호출",
      show: true,
      ifaceOn: true,
      implOn: true,
      dot: d,
    }));
    return [
      sc(
        "Entities, Use Cases, Interface Adapters, Frameworks & Drivers 가 안쪽부터 겹쳐집니다.",
        grow
      ),
      sc("소스 코드 의존은 바깥 원에서 안쪽 원 방향으로만 향합니다.", inward),
      sc(
        "안쪽 원은 바깥 원의 이름조차 알아서는 안 되므로 Room 을 직접 부르는 길은 막힙니다.",
        bounce
      ),
      sc("안쪽에 인터페이스를 두고 바깥이 구현하면 의존은 안쪽을 향합니다.", [
        ...tween(2, () => ({
          head: "구현",
          show: true,
          ifaceOn: true,
          implOn: true,
        })),
        ...impl,
      ]),
      sc(
        "그래서 호출은 바깥 구현체로 가도 도메인은 Room 을 몰라도 됩니다.",
        call
      ),
    ];
  },
};
