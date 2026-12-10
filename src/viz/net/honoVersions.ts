import {
  arrow,
  circle,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, dot, node, play as playAt, seg } from "./honoKit.ts";

const play = (c: string, n: number, d: (t: number) => string) =>
  playAt(c, n, d, 60);

export const LATEST = {
  Hono: "4.13.17",
  Express: "5.3.0",
  Fastify: "5.12.8",
  Elysia: "2.0.0-rc.4",
  NestJS: "12.4.0",
} as const;

const ROWS: [keyof typeof LATEST, string, string, string][] = [
  ["Hono", "2026-11-07", "next", "5.0.0-rc.1"],
  ["Express", "2026-10-09", "latest-4", "4.22.3"],
  ["Fastify", "2026-11-02", "next", "6.0.0-alpha.6"],
  ["Elysia", "2026-11-08", "1.x 안정", "1.4.31"],
  ["NestJS", "2026-11-06", "legacy", "11.x"],
];

/** 태그 칩이 양옆에서 날아와 버전 노드에 붙는다. */
function latest(): Scene {
  return play("Elysia 는 latest 칩이 릴리스 후보에 붙습니다.", 8, t => {
    let g = "";
    ROWS.forEach(([n, d, tag, o], i) => {
      const y = 14 + i * 44;
      const ka = seg(t, i * 0.08, 0.35 + i * 0.08);
      const kb = seg(t, 0.3 + i * 0.08, 0.6 + i * 0.08);
      g += node(92, y, 90, 34, n, ka >= 1 ? "cmp" : "box");
      g += node(
        190,
        y,
        120,
        34,
        LATEST[n],
        ka < 1 ? "panel" : n === "Elysia" ? "soft" : "cmp",
        "b mono"
      );
      if (ka >= 1) g += text(318, y + 21, d, "sm mono mut", "start");
      if (kb >= 1)
        g += node(
          492,
          y,
          168,
          34,
          o,
          n === "Elysia" ? "box" : "soft",
          "sm mono"
        );
      g += node(
        16 - (1 - ka) * 120,
        y + 4,
        66,
        26,
        "latest",
        "act",
        "sm b inv"
      );
      g += node(
        412 + (1 - kb) * 260,
        y + 4,
        72,
        26,
        tag,
        "bluebox",
        "sm b inv"
      );
    });
    return g;
  });
}

function express(): Scene {
  const X = (m: number) => 60 + m * 22;
  const m50 = 0;
  const m51 = 6.97;
  const m53 = 25.3;
  return play("latest 가 5.1.0 에서 5 로 옮겨 갑니다.", 10, t => {
    const a =
      t < 0.45
        ? along(
            [
              [X(m50), 70],
              [X(m51), 70],
            ],
            seg(t, 0, 0.45)
          )
        : t < 0.55
          ? along(
              [
                [X(m51), 70],
                [X(m51), 130],
              ],
              seg(t, 0.45, 0.55)
            )
          : along(
              [
                [X(m51), 130],
                [X(m53), 130],
              ],
              seg(t, 0.55, 1)
            );
    const b = along(
      [
        [X(m51), 70],
        [X(m53), 70],
      ],
      seg(t, 0.55, 1)
    );
    return (
      text(20, 74, "4.x", "b mut", "start") +
      text(20, 134, "5.x", "b", "start") +
      line(X(m50), 70, X(m53), 70, "wire dash") +
      line(X(m50), 130, X(m53), 130, "wire") +
      circle(X(m50), 130, 5, "box") +
      circle(X(m51), 130, 5, "box") +
      circle(X(m53), 130, 5, "box") +
      text(X(m50), 160, "5.0.0 · 2024-09", "sm mut", "start") +
      text(X(m51), 160, "5.1.0 · 2025-03-31", "sm mut") +
      text(X(m53), 160, "5.3.0 · 2026-10-09", "sm mut", "end") +
      dot(a, "act", 7) +
      text(a[0], a[1] - 14, "latest", "sm b hot") +
      (t >= 0.55
        ? dot(b, "bluebox", 7) + text(b[0], b[1] - 14, "latest-4", "sm b blue")
        : "") +
      (t >= 1 ? text(X(m53), 92, "4.22.3", "sm mono mut", "end") : "")
    );
  });
}

function fastify(): Scene {
  const stable = [150, 240, 330, 420, 520];
  const alpha = [250, 330, 410, 480, 560];
  return play("5.12.x 보안 릴리스와 6 alpha 가 병행됩니다.", 10, t => {
    let g =
      text(20, 74, "5.12.x", "b", "start") +
      text(20, 144, "6.0.0-alpha", "b mut", "start");
    g += line(100, 70, 640, 70, "wire") + line(100, 140, 640, 140, "wire dash");
    stable.forEach((x, i) => {
      const k = seg(t, i * 0.14, 0.14 + i * 0.14);
      if (k > 0) g += circle(x, 70, 6 * k, i === 4 ? "act" : "bluebox");
    });
    alpha.forEach((x, i) => {
      const k = seg(t, 0.2 + i * 0.14, 0.34 + i * 0.14);
      if (k > 0) g += circle(x, 140, 6 * k, "off");
    });
    if (t >= 0.8)
      g +=
        text(520, 50, "5.12.8 · 2026-11-02 보안", "sm b", "middle") +
        text(560, 168, "alpha.6", "sm mono mut");
    if (t >= 0.9) g += node(300, 190, 140, 30, "아직 안정판 아님", "off", "sm");
    return g;
  });
}

function hono(): Scene {
  const fix = ["mount()", "RegExpRouter", "validator('form')", "csrf()"];
  return play("4.13.16 에 보안 수정 네 건이 모였습니다.", 10, t => {
    let g =
      rect(20, 92, 330, 124, seg(t, 0.7, 0.8) > 0 ? "cmp" : "panel", 8) +
      text(185, 112, "4.13.16 보안 수정", "b");
    fix.forEach((n, i) => {
      const k = seg(t, i * 0.14, 0.3 + i * 0.14);
      const x = 32 + (i % 2) * 160;
      const y = 126 + Math.floor(i / 2) * 40;
      g += node(
        x,
        y + (1 - k) * 100,
        150,
        30,
        n,
        k >= 1 ? "box" : "act",
        k >= 1 ? "sm b mono" : "sm b inv mono"
      );
    });
    const r = seg(t, 0.7, 1);
    if (r > 0) {
      g += arrow(352, 154, 352 + 40 * r, 154, "wire hot");
      g +=
        node(400 + (1 - r) * 280, 92, 110, 124, "", "cmp") +
        text(455 + (1 - r) * 280, 112, "latest", "sm mut") +
        text(455 + (1 - r) * 280, 148, "4.13.17", "b mono") +
        text(455 + (1 - r) * 280, 168, "2026-11-07", "sm mut");
      g +=
        node(535 + (1 - r) * 280, 92, 125, 124, "", "off") +
        text(597 + (1 - r) * 280, 112, "next", "sm mut") +
        text(597 + (1 - r) * 280, 148, "5.0.0-rc.0", "sm b mono") +
        text(597 + (1 - r) * 280, 166, "rc.1", "sm b mono") +
        text(597 + (1 - r) * 280, 184, "2026-10", "sm mut");
    }
    return g;
  });
}

function elysia(): Scene {
  const metrics: [string, number, string][] = [
    ["번들 크기", 0.5, "50% 이상 감소"],
    ["시작 시간", 0.7, "30% 이상 단축"],
  ];
  const swaps = [
    ["onBeforeHandle", "beforeHandle"],
    ["resolve", "derive"],
    ["에러 응답", "application/problem+json"],
  ];
  return play(
    "Elysia 2.0 은 저자 환경에서 번들과 시작 시간이 줄고 이름이 바뀝니다.",
    10,
    t => {
      let g = "";
      metrics.forEach(([n, r, l], i) => {
        const y = 14 + i * 40;
        const k = seg(t, 0, 0.45);
        g +=
          text(20, y + 17, n, "b", "start") +
          rect(120, y, 300, 26, "soft", 4) +
          rect(120, y, 300 * (1 - (1 - r) * k), 26, "bluebox", 4);
        if (k >= 1) g += text(430, y + 17, l + " · 저자 환경", "sm b", "start");
      });
      swaps.forEach(([a, b], i) => {
        const y = 108 + i * 42;
        const k = seg(t, 0.5 + i * 0.15, 0.7 + i * 0.15);
        g +=
          node(20, y, 190, 32, a, "off", "sm b mono") +
          arrow(214, y + 16, 214 + 50 * k, y + 16, "wire hot");
        if (k > 0) g += rect(270, y, 250 * k, 32, "cmp", 6);
        if (k >= 1) g += text(395, y + 20, b, "sm b mono");
      });
      return g + text(20, 98, "1.x → 2.0", "sm mut", "start");
    }
  );
}

function nest(): Scene {
  const breaks = [
    "@Optional() 상속",
    "라이프사이클 훅 순서",
    "Terminus HealthIndicator 제거",
  ];
  return play(
    "12 는 파괴적 변경을 안고 시작해 12.3.0 과 12.4.0 에 기능이 붙었습니다.",
    10,
    t => {
      let g = line(40, 180, 640, 180, "wire");
      breaks.forEach((n, i) => {
        const k = seg(t, i * 0.1, 0.2 + i * 0.1);
        if (k > 0)
          g += node(
            20,
            14 + i * 34 - (1 - k) * 30,
            215,
            28,
            n,
            "off",
            "sm b mono"
          );
      });
      const pin = along(
        [
          [60, 180],
          [600, 180],
        ],
        seg(t, 0.35, 1)
      );
      const f1 = pin[0] >= 330;
      const f2 = pin[0] >= 600;
      g +=
        circle(60, 180, 6, "box") +
        circle(330, 180, 6, f1 ? "act" : "box") +
        circle(600, 180, 6, f2 ? "act" : "box");
      g +=
        node(
          250,
          110,
          170,
          34,
          "네이티브 Node HTTP 어댑터",
          f1 ? "cmp" : "box",
          "sm b"
        ) + line(330, 144, 330, 174, "wire faint");
      g +=
        node(
          490,
          110,
          170,
          34,
          "웹 Response · 스트림 전송",
          f2 ? "cmp" : "box",
          "sm b"
        ) + line(600, 144, 600, 174, "wire faint");
      g +=
        text(60, 208, "12 · 2026-08-27", "sm mut", "start") +
        text(330, 208, "12.3.0", "sm mut") +
        text(640, 208, "12.4.0 · 2026-11-06", "sm mut", "end");
      return g + dot(pin, "act", 7);
    }
  );
}

export const viz: NetViz = {
  title: "다섯 프레임워크의 버전 상태 (2026년 11월 기준)",
  label:
    "npm latest 태그 Hono 4.13.17, Express 5.3.0, Fastify 5.12.8, Elysia 2.0.0-rc.4, NestJS 12.4.0 과 Express 5 로의 latest 이동, Fastify 5.12.x 와 6 alpha 병행, Hono 4.13.16 보안 수정, Elysia 2.0 의 변화, NestJS 12 의 변경과 기능 추가를 시간순으로 보여 주는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [latest(), express(), fastify(), hono(), elysia(), nest()];
  },
};
