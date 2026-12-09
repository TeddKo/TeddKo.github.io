import {
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, scene, solid } from "./k8sKit.ts";

export const PERIOD_S = 5;
export const FAILURE_THRESHOLD = 30;
/** startup 프로브가 기동을 기다려 주는 최대 시간(초). */
export const startupBudget = () => PERIOD_S * FAILURE_THRESHOLD;

type Tick = "ok" | "fail" | "wait";
const TCLS: Record<Tick, string> = { ok: "bluebox", fail: "act", wait: "off" };
const LANE = ["startup", "liveness", "readiness"];
const LY = [30, 76, 122];

type O = {
  ticks: Tick[][];
  boot: number;
  podOff?: boolean;
  restarts?: number;
  inSvc: boolean;
  dots?: number[];
  wait?: boolean[];
};
const U: [number, number][] = [
  [597, 130],
  [597, 170],
  [91, 170],
  [91, 130],
];

function draw(o: O): string {
  let g =
    line(91, 130, 91, 170, "wire faint") +
    line(91, 170, 597, 170, "wire faint") +
    line(597, 170, 597, 130, "wire faint");
  for (const u of o.dots ?? []) g += circle(...along(U, u), 5, "act");
  g +=
    solid(16, 30, 150, 100, o.podOff ? "off" : "box") +
    text(91, 54, "Spring Boot", "b") +
    rect(28, 70, 126, 8, "panel", 4) +
    rect(28, 70, 126 * o.boot, 8, "bluebox", 4) +
    text(91, 108, "재시작 " + (o.restarts ?? 0), "sm mut");
  LANE.forEach((name, i) => {
    const waiting = o.wait?.[i];
    g += solid(200, LY[i], 300, 36, waiting ? "off" : "box");
    g += text(212, LY[i] + (i === 0 ? 15 : 22), name, "b", "start");
    if (i === 0)
      g += text(
        212,
        LY[i] + 29,
        PERIOD_S + "초 × " + FAILURE_THRESHOLD + " = " + startupBudget() + "초",
        "sm mut",
        "start"
      );
    if (waiting) g += text(488, LY[i] + 22, "보류", "sm mut", "end");
    o.ticks[i].forEach((t, k) => {
      if (!waiting) g += circle(318 + k * 16, LY[i] + 18, 5, TCLS[t]);
    });
  });
  g +=
    solid(530, 30, 134, 100, o.inSvc ? "cmp" : "off") +
    text(597, 78, "Service 대상", "b" + (o.inSvc ? " hot" : " mut")) +
    text(597, 96, o.inSvc ? "트래픽 받음" : "트래픽 없음", "sm mut");
  g +=
    circle(240, 222, 5, "bluebox") +
    text(252, 226, "성공", "sm mut", "start") +
    circle(306, 222, 5, "act") +
    text(318, 226, "실패", "sm mut", "start") +
    circle(372, 222, 5, "off") +
    text(384, 226, "보류", "sm mut", "start");
  return g;
}

const rep = (t: Tick, n: number): Tick[] => Array(n).fill(t);
const none: Tick[] = [];
const upto = (n: number, f: (i: number) => Tick) =>
  Array.from({ length: n }, (_, i) => f(i));

export const viz: NetViz = {
  title: "startup, readiness, liveness 프로브의 역할",
  label:
    "startup 프로브가 기동을 기다리는 동안 liveness 와 readiness 를 보류하고, readiness 실패는 Service 대상에서만 빼며 liveness 실패는 컨테이너를 재시작하는 과정과 DB 확인 위치에 따른 차이",
  W: 680,
  H: 242,
  scenes(): Scene[] {
    const hold = [true, true, true];
    const live = [false, false, false];
    const s1 = tween(11, t => {
      const n = Math.max(1, Math.round(t * 10));
      return draw({
        ticks: [
          upto(n, i => (t < 1 ? "fail" : i === n - 1 ? "ok" : "fail")),
          none,
          none,
        ],
        boot: t,
        inSvc: false,
        wait: [false, true, true],
      });
    });
    const s2 = tween(8, t => {
      const n = Math.round(t * 5);
      return draw({
        ticks: [[...rep("fail", 9), "ok"], rep("ok", n), rep("ok", n)],
        boot: 1,
        inSvc: t > 0.5,
        wait: [false, false, false],
        dots:
          t > 0.5
            ? [(t - 0.5) * 2, Math.max(0, (t - 0.5) * 2 - 0.4)].filter(
                u => u > 0 && u < 1
              )
            : [],
      });
    });
    const okRow: Tick[] = [...rep("fail", 9), "ok"];
    const s3 = tween(9, t => {
      const bad = Math.round(t * 3);
      return draw({
        ticks: [okRow, rep("ok", 5), [...rep("ok", 5), ...rep("fail", bad)]],
        boot: 1,
        inSvc: bad === 0,
        wait: live,
        dots: bad === 0 ? [0.6] : [],
      });
    });
    const s4 = [
      ...tween(4, t => {
        const bad = Math.round(t * 3);
        return draw({
          ticks: [
            okRow,
            [...rep("ok", 5), ...rep("fail", bad)],
            [...rep("ok", 5), ...rep("fail", 3)],
          ],
          boot: 1,
          inSvc: false,
          wait: live,
        });
      }),
      ...tween(8, t => {
        const n = Math.max(1, Math.round(t * 10));
        return draw({
          ticks: [
            upto(n, i => (t < 1 ? "fail" : i === n - 1 ? "ok" : "fail")),
            none,
            none,
          ],
          boot: t,
          podOff: t < 0.4,
          restarts: 1,
          inSvc: false,
          wait: [false, true, true],
        });
      }),
    ];
    const s5 = scene(
      dbScene(),
      "DB 장애 때 liveness 확인은 Pod 를 모두 재시작시키고 readiness 확인은 대상에서만 뺍니다.",
      100
    );
    return [
      scene(
        s1,
        "startup 이 성공할 때까지 liveness 와 readiness 는 보류됩니다.",
        100
      ),
      scene(
        s2,
        "startup 이 통과하면 readiness 성공 Pod 가 트래픽을 받습니다.",
        100
      ),
      scene(
        s3,
        "readiness 가 실패하면 트래픽만 끊기고 컨테이너는 그대로입니다.",
        100
      ),
      scene(
        s4,
        "liveness 가 실패하면 kubelet 이 컨테이너를 재시작합니다.",
        100
      ),
      s5,
    ];
  },
};

const DBX = 560;
function dbDraw(t: number, down: number): string {
  const rows = [
    { y: 36, name: "liveness 에 DB 확인" },
    { y: 128, name: "readiness 에 DB 확인" },
  ];
  let g = "";
  rows.forEach((r, ri) => {
    g += text(16, r.y - 8, r.name, "h", "start");
    for (let i = 0; i < 3; i++) {
      const x = 16 + i * 150;
      const route: [number, number][] = [
        [x + 130, r.y + 25],
        [DBX, 114],
      ];
      if (t < 1 && down === 0)
        g += circle(...along(route, (t + i * 0.2) % 1), 5, "act");
      const dead = down > 0.3;
      if (dead && ri === 0) {
        g +=
          solid(x, r.y + 14, 130, 22, "off") +
          text(x + 65, r.y + 29, "Pod " + (i + 1) + " 재시작", "sm mut");
      } else {
        g += solid(x, r.y, 130, 50, dead ? "off" : "box");
        g += text(
          x + 65,
          r.y + 22,
          "Pod " + (i + 1),
          "b" + (dead ? " mut" : "")
        );
        g += text(x + 65, r.y + 40, dead ? "대상 제외" : "Running", "sm mut");
      }
    }
  });
  g +=
    solid(DBX, 92, 100, 44, down > 0 ? "off" : "cmp") +
    text(
      DBX + 50,
      119,
      down > 0 ? "DB 장애" : "DB",
      "b" + (down > 0 ? " mut" : " hot")
    );
  return g;
}
function dbScene(): string[] {
  return [
    ...tween(6, t => dbDraw(t * 0.99, 0)),
    ...tween(3, t => dbDraw(1, t * 0.5)),
    ...tween(5, () => dbDraw(1, 1)),
  ];
}
