import {
  arrow,
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Box = [number, number, number, number];
const SV: Box = [15, 95, 80, 66];
const PA: Box = [140, 95, 80, 66];
const RE: Box = [262, 95, 190, 66];
const OW: Box = [262, 190, 190, 44];
const PH: Box = [490, 30, 180, 210];
const Y = 136;
const MODELS = ["Text", "Column", "Text", "Button"];
const chipX = (k: number) => 289 + k * 45;
const T: Box = [502, 62, 156, 30];
const C: Box = [502, 100, 156, 112];
const CT: Box = [514, 130, 132, 28];
const CB: Box = [514, 166, 132, 30];
const SLOT = [T, C, CT, CB];
const SLOT_LABEL = ["text", "column", "text", "button"];
const mid = (b: Box): [number, number] => [b[0] + b[2] / 2, b[1] + b[3] / 2];

const node = (b: Box, label: string, cls = "box") =>
  rect(b[0], b[1], b[2], b[3], cls, 6) +
  text(b[0] + b[2] / 2, b[1] + 18, label, "b");
const chip = (x: number, y: number, label: string, cls = "cmp") =>
  rect(x - 21, y - 10, 42, 20, cls, 4) +
  text(x, y + 4, label, "sm" + (cls === "act" ? " inv" : ""));
const dot = (p: [number, number], cls = "act") => circle(p[0], p[1], 5, cls);

const frame = (head: string, body: string) =>
  text(16, 22, head, "h", "start") + body;

/** 서버, 파서, 렌더러, 화면 뼈대. */
const base = () =>
  node(SV, "서버") +
  node(PA, "파서") +
  node(RE, "렌더러") +
  rect(PH[0], PH[1], PH[2], PH[3], "panel", 10) +
  text(PH[0] + PH[2] / 2, PH[1] - 6, "화면", "b") +
  arrow(SV[0] + SV[2], Y, PA[0], Y, "wire") +
  arrow(PA[0] + PA[2], Y, RE[0], Y, "wire") +
  arrow(RE[0] + RE[2], Y, PH[0], Y, "wire");

const slots = (on: number[], flash = -1) =>
  SLOT.map((b, i) => {
    const cls = i === flash ? "act" : on.includes(i) ? "cmp" : "soft";
    const label =
      i === 1
        ? text(b[0] + b[2] / 2, b[1] + 16, SLOT_LABEL[i], "sm mut")
        : text(
            mid(b)[0],
            mid(b)[1] + 4,
            SLOT_LABEL[i],
            "sm" + (i === flash ? " inv" : "")
          );
    return rect(b[0], b[1], b[2], b[3], cls, 5) + label;
  }).join("");

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 100,
  caption,
});

function sceneParse(): Scene {
  const head = "응답 도착과 파싱";
  const f = (extra: string) => frame(head, base() + slots([]) + extra);
  const json = moveAlong(
    [
      [SV[0] + 40, Y],
      [PA[0] + 40, Y],
    ],
    4,
    (x, y) => f(chip(x, y, "JSON", "act"))
  );
  const models = tween(4, t =>
    f(
      MODELS.map((m, k) => {
        const u = Math.max(0, Math.min(1, t * 2.2 - k * 0.4));
        return chip(lerp(PA[0] + 40, chipX(k), u), Y, m);
      }).join("")
    )
  );
  return sc(
    "서버가 내려준 JSON 을 파서가 type 에 맞는 sealed 모델로 바꿉니다.",
    [...json, ...models]
  );
}

function sceneRender(): Scene {
  const head = "렌더러가 화면 구성";
  const steps: string[] = [];
  const done: number[] = [];
  for (let k = 0; k < 4; k++) {
    const rest = MODELS.map((m, i) => (i > k ? chip(chipX(i), Y, m) : "")).join(
      ""
    );
    moveAlong(
      [
        [chipX(k), Y],
        [SLOT[k][0] + 8, mid(SLOT[k])[1]],
      ],
      2,
      (x, y) => [x, y]
    ).forEach(([x, y]) =>
      steps.push(frame(head, base() + slots(done) + rest + dot([x, y])))
    );
    done.push(k);
    steps.push(frame(head, base() + slots(done, k) + rest));
  }
  steps.push(frame(head, base() + slots(done)));
  return sc(
    "렌더러는 모델마다 맞는 컴포저블 하나를 골라 화면에 채웁니다.",
    steps
  );
}

function sceneAction(): Scene {
  const head = "버튼 탭";
  const all = [0, 1, 2, 3];
  const route = [
    [CB[0] + 6, mid(CB)[1]],
    [487, mid(CB)[1]],
    [487, 184],
    [mid(OW)[0], 184],
    [mid(OW)[0], OW[1] - 2],
  ] as [number, number][];
  const ow = (cls: string) => node(OW, "ViewModel·내비게이션", cls);
  const fr = (extra: string, cls = "box", note = "") =>
    frame(
      head,
      base() +
        slots(all, 3) +
        ow(cls) +
        text(420, 178, "onAction", "sm mut") +
        note +
        extra
    );
  const go = moveAlong(route, 7, (x, y) => fr(dot([x, y], "bluebox")));
  const end = fr(
    "",
    "cmp",
    text(mid(OW)[0], OW[1] + 36, "navigate · detail/42", "sm hot b") +
      text(mid(OW)[0], OW[1] + 54, "open_url 도 같은 경로", "sm mut")
  );
  return sc(
    "버튼 탭은 렌더러가 실행하지 않고 onAction 으로 ViewModel 에 넘기기만 합니다.",
    [...go, end]
  );
}

function sceneState(): Scene {
  const head = "다시 내려온 화면";
  const TT: Box = [502, 62, 156, 40];
  const II: Box = [502, 118, 156, 44];
  const form = (
    typed: string,
    tid: string,
    flash: boolean,
    iid: string,
    jsonChip = ""
  ) =>
    frame(
      head,
      base() +
        rect(TT[0], TT[1], TT[2], TT[3], flash ? "act" : "cmp", 5) +
        text(
          TT[0] + 8,
          TT[1] + 16,
          "text · 서버 소유",
          "sm" + (flash ? " inv" : ""),
          "start"
        ) +
        text(
          TT[0] + 8,
          TT[1] + 32,
          "id " + tid,
          "sm mono" + (flash ? " inv" : " mut"),
          "start"
        ) +
        rect(II[0], II[1], II[2], II[3], "cmp", 5) +
        text(II[0] + 8, II[1] + 16, "입력창 · 클라이언트 소유", "sm", "start") +
        text(
          II[0] + 8,
          II[1] + 34,
          "id " + iid + "  " + typed,
          "sm mono b",
          "start"
        ) +
        jsonChip
    );
  const typing = ["a", "ab", "abc"].map(s => form(s, "t1", false, "i1"));
  const path1: [number, number][] = [
    [SV[0] + 40, SV[1] - 6],
    [SV[0] + 40, 20],
    [580, 20],
    [580, TT[1] - 2],
  ];
  const fly = (typed: string, iid: string) =>
    moveAlong(path1, 4, (x, y) =>
      form(typed, "t1", false, iid, chip(x, y, "id " + iid, "act"))
    );
  const kept = form("abc", "t1", true, "i1");
  const fly2 = moveAlong(path1, 4, (x, y) =>
    form("abc", "t1", false, "i1", chip(x, y, "id i9", "act"))
  );
  const lost = form("", "t1", true, "i9");
  return sc(
    "서버가 같은 화면을 다시 내려줘도 key 로 쓰는 id 가 같으면 입력 중인 글자가 남고, id 가 바뀌면 비워집니다.",
    [...typing, ...fly("abc", "i1"), kept, ...fly2, lost]
  );
}

function sceneShip(): Scene {
  const lane = (y: number, label: string, names: string[]) =>
    text(100, y - 10, label, "h", "start") +
    names
      .map((n, i) => {
        const x = names.length === 4 ? 100 + i * 150 : i ? 550 : 100;
        return rect(x, y, 100, 40, "box", 6) + text(x + 50, y + 18, n, "b");
      })
      .join("");
  const YA = 60;
  const YB = 160;
  const A = ["앱 코드 변경", "앱 릴리스", "스토어 심사", "사용자 기기"];
  const B = ["서버 변경", "사용자 기기"];
  const N = 8;
  const frames: string[] = [];
  for (let f = 0; f <= N; f++) {
    const u = f / N;
    const ax =
      u < 0.25
        ? lerp(150, 300, u / 0.25)
        : u < 0.4
          ? lerp(300, 450, (u - 0.25) / 0.15)
          : u < 0.75
            ? 450
            : lerp(450, 600, (u - 0.75) / 0.25);
    const bar = u < 0.4 ? 0 : u < 0.75 ? (u - 0.4) / 0.35 : 1;
    const bx = lerp(150, 600, Math.min(1, u / 0.15));
    const aDone = u >= 1;
    const bDone = u >= 0.15;
    frames.push(
      lane(YA, "데이터 중심 UI", A) +
        lane(YB, "SDUI", B) +
        (aDone
          ? rect(550, YA, 100, 40, "cmp", 6) +
            text(600, YA + 18, "사용자 기기", "b")
          : "") +
        (bDone
          ? rect(550, YB, 100, 40, "cmp", 6) +
            text(600, YB + 18, "사용자 기기", "b")
          : "") +
        rect(410, YA + 26, 80, 6, "panel", 3) +
        (bar ? rect(410, YA + 26, 80 * bar, 6, "act", 3) : "") +
        arrow(200, YA + 20, 250, YA + 20, "wire") +
        arrow(350, YA + 20, 400, YA + 20, "wire") +
        arrow(500, YA + 20, 550, YA + 20, "wire") +
        arrow(200, YB + 20, 550, YB + 20, "wire") +
        dot([ax, YA + 54]) +
        (bDone ? "" : dot([bx, YB + 54]))
    );
  }
  return sc(
    "화면 변경은 서버에서 다음 응답부터 기기에 반영되고, 데이터 중심 UI 에서는 앱 릴리스와 스토어 심사를 거칩니다.",
    frames
  );
}

export const viz: NetViz = {
  title: "서버가 화면 구조를 내려주면 앱은 해석해서 그립니다",
  label:
    "서버가 JSON 으로 화면 구조를 내려주면 파서가 모델로 바꾸고 렌더러가 컴포저블로 그리며, 탭은 액션으로 올라가는 과정",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    return [
      sceneParse(),
      sceneRender(),
      sceneAction(),
      sceneState(),
      sceneShip(),
    ];
  },
};
