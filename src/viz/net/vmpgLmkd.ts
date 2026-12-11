import {
  lerp,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, hold, type Chip } from "./vmpgKit.ts";

export const TICK = 0.8;
export const KILL_ORDER = ["캐시 앱 A", "캐시 앱 B"];
export const PROCS: [string, string][] = [
  ["시스템 서버", "음수"],
  ["포그라운드 앱", "0"],
  ["캐시 앱 A", "900 이상"],
  ["캐시 앱 B", "900 이상"],
];

const slot = (c: number, r: number): [number, number] => [
  50 + 62 * c,
  108 + 40 * r,
];
const store = (i: number): [number, number] => [
  535 + 70 * (i % 2),
  108 + 40 * Math.floor(i / 2),
];
const zram = (i: number): [number, number] => [
  368 + 34 * (i % 2),
  124 + 24 * Math.floor(i / 2),
];
const GX = 20;
const GW = 420;

function frame(o: {
  gauge: number;
  chips?: Chip[];
  zram?: boolean;
  kswapd?: boolean;
  extra?: string;
  ram?: boolean;
}): string {
  const over = o.gauge > TICK;
  let g =
    rect(20, 60, 420, 140, "panel", 8) +
    text(230, 78, "RAM", "h") +
    rect(500, 60, 160, 140, "panel", 8) +
    text(580, 78, "저장소", "h") +
    text(GX, 224, "메모리 압박", "sm mut", "start") +
    rect(GX, 232, GW, 18, "panel", 4) +
    rect(GX, 232, Math.max(1, GW * o.gauge), 18, over ? "act" : "bluebox", 4) +
    line(GX + GW * TICK, 226, GX + GW * TICK, 256, "wire dash") +
    text(GX + GW * TICK + 5, 224, "기준", "sm hot b", "start");
  if (o.zram)
    g += rect(338, 92, 92, 98, "soft", 6) + text(384, 106, "zRAM", "sm mut");
  if (o.kswapd)
    g += chip({ x: 390, y: 78, w: 60, h: 22, label: "kswapd", kind: "cmp" });
  return g + (o.extra ?? "") + (o.chips ?? []).map(chip).join("");
}

const file = (
  i: number,
  x: number,
  y: number,
  kind: Chip["kind"] = "box"
): Chip => ({ x, y, w: 50, label: "파일", kind });
const anon = (x: number, y: number, k = 0): Chip => ({
  x,
  y,
  w: lerp(50, 30, k),
  h: lerp(28, 16, k),
  label: k > 0.5 ? "" : "익명",
  kind: "bluebox",
});

const shrink = (c: Chip, k: number): Chip =>
  k >= 1
    ? { ...c, w: 0, h: 0, label: "" }
    : {
        ...c,
        w: lerp(50, 14, k),
        h: lerp(24, 6, k),
        label: k > 0.4 ? "" : c.label,
      };

const kswapdScene = (): string[] => {
  const files = [0, 1, 2, 3];
  const anons = [0, 1, 2].map(i => slot(i, 1));
  const at = (t: number) =>
    frame({
      gauge: lerp(0.86, 0.6, t),
      kswapd: true,
      chips: [
        ...files.map(i => file(i, store(i)[0], store(i)[1], "off")),
        ...files.map(i => shrink(file(i, ...slot(i, 0)), t)),
        ...anons.map(([x, y]) => anon(x, y)),
      ],
    });
  return [...hold(2, at(0)), ...tween(6, at), ...hold(3, at(1))];
};

const zramScene = (): string[] => {
  const files = [0, 1, 2, 3].map(i => file(i, store(i)[0], store(i)[1], "off"));
  const pos = [slot(0, 1), slot(1, 1), slot(2, 1), slot(0, 0), slot(1, 0)];
  const steps: string[] = [];
  const base = (gauge: number, n: number, t = 0) =>
    frame({
      gauge,
      zram: true,
      kswapd: true,
      chips: [
        ...files,
        ...pos.slice(0, n).map((p, i) => {
          const z = zram(i);
          return anon(lerp(p[0], z[0], t), lerp(p[1], z[1], t), t);
        }),
      ],
    });
  steps.push(base(0.6, 3));
  steps.push(base(0.7, 4), base(0.8, 4), base(0.9, 5), base(0.95, 5));
  steps.push(...tween(6, t => base(lerp(0.95, 0.88, t), 5, t)));
  steps.push(...hold(3, base(0.88, 5, 1)));
  return steps;
};

const rowY = (i: number) => 108 + 26 * i;
const procChips = (
  alive: boolean[],
  dx: number[],
  hot: number,
  gray = -1
): Chip[] =>
  PROCS.flatMap(([n, a], i) =>
    alive[i]
      ? [
          {
            x: 100 + dx[i],
            y: rowY(i),
            w: 130,
            label: n,
            kind: gray === i ? "off" : hot === i ? "act" : "box",
            h: 22,
          } as Chip,
          {
            x: 215 + dx[i],
            y: rowY(i),
            w: 76,
            label: a,
            kind: gray === i ? "off" : hot === i ? "act" : "box",
            h: 22,
          } as Chip,
        ]
      : []
  );

const lmkdScene = (): string[] => {
  const steps: string[] = [];
  const alive = [true, true, true, true];
  const gauges = [0.88, 0.83, 0.75];
  const tag = text(215, 91, "oom_score_adj", "sm mut");
  const f = (gauge: number, dx: number[], hot: number, wire = -1, gray = -1) =>
    frame({
      gauge,
      extra:
        tag +
        (wire >= 0 ? line(340, 120, 254, rowY(wire), "wire hot dash") : ""),
      chips: [
        ...procChips(alive, dx, hot, gray),
        {
          x: 375,
          y: 120,
          w: 70,
          h: 22,
          label: "lmkd",
          kind: gauge > TICK ? "cmp" : "box",
        },
      ],
    });
  const none = [0, 0, 0, 0];
  steps.push(...hold(2, f(gauges[0], none, -1)));
  KILL_ORDER.forEach((_, k) => {
    const row = 2 + k;
    steps.push(...hold(2, f(gauges[k], none, row, row)));
    steps.push(
      ...tween(5, t => f(lerp(gauges[k], gauges[k + 1], t), none, -1, -1, row))
    );
    alive[row] = false;
    steps.push(f(gauges[k + 1], none, -1));
  });
  steps.push(...hold(3, f(gauges[2], none, -1)));
  return steps;
};

const restoreScene = (): string[] => {
  const steps: string[] = [];
  const box = (kind: "panel" | "off", extra = "") =>
    rect(20, 60, 330, 150, kind, 8) +
    text(185, 78, "앱 프로세스", "h") +
    rect(40, 92, 290, 104, "soft", 6) +
    text(185, 108, "Activity", "sm mut") +
    rect(430, 60, 230, 150, "panel", 8) +
    text(545, 78, "프로세스 밖", "h") +
    extra;
  const saved = (x: number, y: number): Chip => ({
    x,
    y,
    w: 90,
    label: "저장 상태",
    kind: "bluebox",
  });
  const mem = (x: number, y: number): Chip => ({
    x,
    y,
    w: 90,
    label: "메모리 값",
    kind: "act",
  });
  const live = [saved(110, 130), mem(110, 170)];
  const out = saved(545, 130);
  const gone =
    rect(65, 158, 90, 24, "soft", 6) + text(110, 174, "없음", "sm mut");
  steps.push(...hold(3, box("panel") + live.map(chip).join("")));
  steps.push(
    ...moveAlong(
      [
        [110, 130],
        [545, 130],
      ],
      8,
      (x, y) => box("panel") + [...live, saved(x, y)].map(chip).join("")
    )
  );
  steps.push(...hold(2, box("panel") + [...live, out].map(chip).join("")));
  steps.push(
    ...hold(3, box("off", text(185, 150, "종료", "b mut")) + chip(out))
  );
  steps.push(...hold(2, box("panel", gone) + chip(out)));
  steps.push(
    ...moveAlong(
      [
        [545, 130],
        [110, 130],
      ],
      8,
      (x, y) => box("panel", gone) + [out, saved(x, y)].map(chip).join("")
    )
  );
  steps.push(
    ...hold(3, box("panel", gone) + [out, saved(110, 130)].map(chip).join(""))
  );
  return steps;
};

export const viz: NetViz = {
  title: "Android 의 메모리 회수 순서",
  label:
    "kswapd 가 파일 페이지를 버리고 익명 페이지를 zRAM 으로 압축하며, 부족하면 lmkd 가 프로세스를 종료하고 앱이 저장한 상태로 복원되는 과정",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const mk = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 80,
      caption,
    });
    return [
      mk(
        kswapdScene(),
        "kswapd 가 저장소에서 다시 읽을 수 있는 파일 페이지를 버립니다."
      ),
      mk(zramScene(), "익명 페이지는 압축해 zRAM 에 둬도 RAM 을 씁니다."),
      mk(lmkdScene(), "lmkd 가 oom_score_adj 큰 프로세스부터 종료합니다."),
      mk(
        restoreScene(),
        "다시 열면 저장한 상태만 돌아오고 메모리 값은 없습니다."
      ),
    ];
  },
};
