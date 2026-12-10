import {
  arrow,
  circle,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Box = [number, number, number, number];
const SV: Box = [12, 90, 70, 70];
const DE: Box = [120, 90, 80, 70];
const MD: Box = [235, 90, 160, 70];
const DK: Box = [415, 90, 160, 70];
const SC: Box = [585, 90, 85, 70];
const CY = 140;
const NAMES = ["Text", "Column", "Button"];
const MX = [265, 317, 369];
const DX = [445, 497, 549];
const TOP = 72;
const BOT = 180;

const along = (pts: [number, number][], u: number): [number, number] => {
  const len = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = Math.max(0, Math.min(1, u)) * len.reduce((a, b) => a + b, 0);
  let k = 0;
  while (k < len.length - 1 && d > len[k]) d -= len[k++];
  const f = len[k] ? Math.min(1, d / len[k]) : 1;
  return [
    pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f,
    pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f,
  ];
};
const lag = (t: number, k: number) =>
  Math.max(0, Math.min(1, t * 1.6 - k * 0.3));
const ts = (n: number) => Array.from({ length: n }, (_, i) => (i + 1) / n);

const node = (b: Box, label: string, cls = "box") =>
  rect(b[0], b[1], b[2], b[3], cls, 6) +
  text(b[0] + b[2] / 2, b[1] + 16, label, "b");
const chip = (p: [number, number], label: string, cls = "cmp", badge = false) =>
  rect(p[0] - 25, p[1] - 10, 50, 20, cls, 4) +
  text(
    p[0],
    p[1] + 4,
    label,
    "sm" + (cls === "act" ? " inv" : cls === "off" ? " mut" : "")
  ) +
  (badge ? circle(p[0] + 22, p[1] - 10, 3.5, "act") : "");
const drop = (p: [number, number], u: number) =>
  u > 0.35 && u < 0.85
    ? circle(p[0] + 22, p[1] - 10 + (u - 0.35) * 70, 5, "off")
    : "";

type S = {
  screen?: "cmp" | "soft";
  note?: string;
  noteAt?: [number, number];
  body: string;
};
const draw = (head: string, s: S) =>
  text(16, 22, head, "h", "start") +
  line(MD[0] + MD[2] / 2, MD[1] + MD[3], MD[0] + MD[2] / 2, BOT, "wire faint") +
  line(MD[0] + MD[2] / 2, BOT, SC[0] + SC[2] / 2, BOT, "wire faint") +
  arrow(
    SC[0] + SC[2] / 2,
    BOT,
    SC[0] + SC[2] / 2,
    SC[1] + SC[3] + 2,
    "wire faint"
  ) +
  line(DK[0] + DK[2] / 2, TOP, DE[0] + DE[2] / 2, TOP, "wire faint") +
  arrow(DE[0] + DE[2] / 2, TOP, DE[0] + DE[2] / 2, DE[1] - 2, "wire faint") +
  line(DK[0] + DK[2] / 2, TOP, DK[0] + DK[2] / 2, DK[1], "wire faint") +
  arrow(SV[0] + SV[2], CY - 15, DE[0], CY - 15, "wire") +
  arrow(DE[0] + DE[2], CY - 15, MD[0], CY - 15, "wire") +
  arrow(MD[0] + MD[2], CY - 15, DK[0], CY - 15, "wire") +
  node(SV, "서버") +
  node(DE, "디코딩") +
  node(MD, "모델") +
  node(DK, "저장소") +
  node(SC, "화면", s.screen ?? "soft") +
  (s.note
    ? text(s.noteAt?.[0] ?? 622, s.noteAt?.[1] ?? 140, s.note, "b hot")
    : "") +
  s.body;

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 120,
  caption,
});

const models = (badge = true, cls = "cmp", names = NAMES) =>
  names.map((n, k) => chip([MX[k], CY], n, cls, badge)).join("");
const disk = (badge: boolean) =>
  NAMES.map((n, k) => chip([DX[k], CY], n, "cmp", badge)).join("");
const SVC: [number, number] = [SV[0] + 35, CY];
const DEC: [number, number] = [DE[0] + 40, CY];
const RAW = (p: [number, number]) => chip(p, "JSON", "act");

function sceneOnline(): Scene {
  const h = "온라인";
  const json = ts(3).map(t => draw(h, { body: RAW(along([SVC, DEC], t)) }));
  const split = ts(3).map(t =>
    draw(h, {
      body: NAMES.map((n, k) =>
        chip(along([DEC, [MX[k], CY]], lag(t, k)), n, "cmp", true)
      ).join(""),
    })
  );
  const paint = ts(3).map(t =>
    draw(h, {
      screen: t === 1 ? "cmp" : "soft",
      body:
        models() +
        NAMES.map((_, k) => {
          const p = along(
            [
              [MX[k], CY + 10],
              [MX[k], BOT],
              [SC[0] + SC[2] / 2, BOT],
              [SC[0] + SC[2] / 2, SC[1] + SC[3] - 6],
            ],
            lag(t, k)
          );
          return circle(p[0], p[1], 5, "act");
        }).join(""),
    })
  );
  const end = draw(h, { screen: "cmp", body: models() });
  return sc(
    "응답 JSON 이 디코딩을 거쳐 type 을 가진 모델이 되고, 화면에 그려집니다.",
    [...json, ...split, ...paint, end]
  );
}

function sceneResave(): Scene {
  const h = "모델을 다시 저장";
  const steps = ts(6).map(t =>
    draw(h, {
      screen: "cmp",
      body: NAMES.map((n, k) => {
        const u = lag(t, 2 - k);
        const p = along(
          [
            [MX[k], CY],
            [DX[k], CY],
          ],
          u
        );
        return chip(p, n, "cmp", u < 0.35) + drop(p, u);
      }).join(""),
    })
  );
  const end = draw(h, {
    screen: "cmp",
    note: "type 없음",
    noteAt: [495, 200],
    body: disk(false),
  });
  return sc(
    "모델을 다시 직렬화해 저장하면 직렬화 때 type 을 쓰지 않아서, 저장된 값에 type 이 빠집니다.",
    [...steps, end]
  );
}

function sceneReopen(): Scene {
  const h = "오프라인에서 다시 열기";
  const path = (k: number): [number, number][] => {
    const ex = DEC[0] + (k - 1) * 52;
    return [
      [DX[k], CY],
      [DX[k], TOP],
      [ex, TOP],
      [ex, DE[1] - 6],
    ];
  };
  const go = ts(7).map(t =>
    draw(h, {
      body: NAMES.map((n, k) =>
        chip(along(path(k), lag(t, k)), n, "cmp", false)
      ).join(""),
    })
  );
  const unk = draw(h, {
    body: models(false, "off", ["Unknown", "Unknown", "Unknown"]),
  });
  const end = draw(h, {
    screen: "soft",
    note: "빈 화면",
    body: models(false, "off", ["Unknown", "Unknown", "Unknown"]),
  });
  return sc(
    "저장본에는 type 이 없어서 다시 읽으면 모든 컴포넌트가 Unknown 이 되고 화면이 비어 버립니다.",
    [...go, unk, end]
  );
}

function sceneRaw(): Scene {
  const h = "응답 원문 저장";
  const SAVE_Y = 54;
  const save: [number, number][] = [
    [SV[0] + 35, SV[1]],
    [SV[0] + 35, SAVE_Y],
    [DK[0] + DK[2] / 2, SAVE_Y],
    [DK[0] + DK[2] / 2, CY - 12],
  ];
  const saveLine =
    line(SV[0] + 35, SV[1], SV[0] + 35, SAVE_Y, "wire faint") +
    line(SV[0] + 35, SAVE_Y, DK[0] + DK[2] / 2, SAVE_Y, "wire faint") +
    arrow(
      DK[0] + DK[2] / 2,
      SAVE_Y,
      DK[0] + DK[2] / 2,
      DK[1] - 2,
      "wire faint"
    );
  const out = ts(5).map(t => draw(h, { body: saveLine + RAW(along(save, t)) }));
  const stored = RAW([DK[0] + DK[2] / 2, CY]);
  const back: [number, number][] = [
    [DK[0] + DK[2] / 2, CY],
    [DK[0] + DK[2] / 2, TOP],
    [DEC[0], TOP],
    [DEC[0], DE[1] - 6],
  ];
  const read = ts(5).map(t =>
    draw(h, { body: saveLine + RAW(along(back, t)) })
  );
  const modelsBack = draw(h, { body: saveLine + stored + models() });
  const end = draw(h, { screen: "cmp", body: saveLine + stored + models() });
  return sc(
    "응답 원문 문자열을 그대로 저장하면, 다시 읽을 때 같은 디코딩이 type 을 읽어 정상으로 그립니다.",
    [...out, ...read, modelsBack, end]
  );
}

export const viz: NetViz = {
  title: "오프라인 캐시에는 응답 원문을 저장합니다",
  label:
    "디코딩한 모델을 다시 직렬화해 저장하면 type 이 빠져 다시 읽을 때 모두 Unknown 이 되고, 응답 원문 문자열을 저장하면 정상으로 그려지는 과정",
  W: 680,
  H: 220,
  scenes(): Scene[] {
    return [sceneOnline(), sceneResave(), sceneReopen(), sceneRaw()];
  },
};
