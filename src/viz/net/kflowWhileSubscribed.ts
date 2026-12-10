import { line, lerp, rect, text, type NetViz } from "./svg.ts";
import { chip, prog, scene } from "./kflowKit.ts";

export const TIMEOUT_MS = 200;
export const FRAME_MS = 20;
export const INITIAL = -1;

/** 구독자가 떠나 있던 시간(ms) 목록에서 상류가 시작된 횟수. 첫 구독도 한 번이다. */
export const startCount = (awayMs: number[]) =>
  1 + awayMs.filter(g => g > TIMEOUT_MS).length;

type S = {
  subY: number;
  up: boolean;
  started: number;
  value: number;
  timer: number;
  dots: string;
};

const SUB_ON = 101;
const SUB_OFF = 176;
const UP_R = 160;
const SF_L = 270;
const SF_R = 400;
const SUB_L = 540;
const MY = 120;

const head = text(340, 20, "stateIn(…, WhileSubscribed(200), -1)", "h mono");

function draw(s: S): string {
  const on = s.subY <= SUB_ON + 1;
  const ms = Math.round(s.timer * TIMEOUT_MS);
  let g =
    head +
    line(UP_R, MY, SF_L, MY, "wire faint") +
    text(95, 78, "upstream", "sm mut") +
    rect(30, 84, 130, 70, s.up ? "cmp" : "off", 6) +
    chip(50, 104, "", s.up ? "act" : "off", 6) +
    text(110, 112, "flow { }", s.up ? "b mono hot" : "b mono mut") +
    text(95, 140, "started " + s.started, "b") +
    text(335, 78, "StateFlow", "sm mut") +
    rect(SF_L, 84, SF_R - SF_L, 70, "cmp", 6) +
    chip(335, 120, s.value, "act", 16);
  if (on) g += line(SF_R, MY, SUB_L, MY, "wire");
  g +=
    rect(SUB_L, s.subY, 90, 38, on ? "cmp" : "off", 6) +
    text(SUB_L + 45, s.subY + 24, "구독자", on ? "b hot" : "b mut");
  g +=
    text(335, 200, "구독자 없는 시간", "sm mut") +
    rect(SF_L, 208, SF_R - SF_L, 12, "panel", 3) +
    (s.timer > 0
      ? rect(SF_L, 208, (SF_R - SF_L) * s.timer, 12, "act", 3)
      : "") +
    text(SF_R + 12, 219, ms + "ms", "b hot", "start");
  return g + s.dots;
}

const subscribeDot = (t: number, t0: number) => {
  const p = prog(t, t0, 6);
  return p > 0 && p < 1
    ? chip(lerp(SUB_L, UP_R, p), MY + 60, "", "bluebox", 5) +
        text(lerp(SUB_L, UP_R, p), MY + 48, "구독", "sm b blue")
    : "";
};
const emitChip = (t: number, t0: number, v: number) => {
  const p = prog(t, t0, 4);
  return p > 0 && p < 1
    ? chip(lerp(UP_R + 11, SF_L - 11, p), MY, v, "act", 10)
    : "";
};

const first = (t: number) =>
  draw({
    subY: lerp(SUB_OFF, SUB_ON, prog(t, 0, 4)),
    up: t >= 10,
    started: t >= 10 ? 1 : 0,
    value: t >= 14 ? 1 : INITIAL,
    timer: 0,
    dots: subscribeDot(t, 4) + emitChip(t, 10, 1),
  });

const quick = (t: number) =>
  draw({
    subY:
      t < 8
        ? lerp(SUB_ON, SUB_OFF, prog(t, 0, 3))
        : lerp(SUB_OFF, SUB_ON, prog(t, 8, 3)),
    up: true,
    started: 1,
    value: 1,
    timer: t < 11 ? prog(t, 3, 10) : 0,
    dots: "",
  });

const late = (t: number) =>
  draw({
    subY: lerp(SUB_ON, SUB_OFF, prog(t, 0, 3)),
    up: t < 13,
    started: 1,
    value: 1,
    timer: prog(t, 3, 10),
    dots: t >= 13 ? text(95, 176, "멈춤", "sm b hot") : "",
  });

const back = (t: number) =>
  draw({
    subY: lerp(SUB_OFF, SUB_ON, prog(t, 0, 4)),
    up: t >= 10,
    started: t >= 10 ? 2 : 1,
    value: t >= 14 ? 2 : 1,
    timer: t >= 4 ? 0 : 1,
    dots: subscribeDot(t, 4) + emitChip(t, 10, 2),
  });

export const viz: NetViz = {
  title:
    "WhileSubscribed(200) 는 구독자가 떠난 뒤 200ms 가 지나야 상류를 멈춥니다",
  label:
    "stateIn 과 WhileSubscribed(200) 에서 구독자가 오고 가는 동안 상류의 시작 횟수 started 와 value 가 바뀌는 과정, 200ms 안에 돌아오면 상류가 그대로이고 넘기면 다시 시작되는 애니메이션",
  W: 680,
  H: 246,
  scenes: () => [
    scene(
      "구독 전에는 started 가 0 이고 구독하면 상류가 시작됩니다.",
      16,
      first,
      85
    ),
    scene(
      "200ms 안에 돌아오면 상류가 그대로여서 started 는 1 입니다.",
      12,
      quick,
      85
    ),
    scene(
      "200ms 를 넘기면 상류가 멈추고 value 는 1 로 남습니다.",
      17,
      late,
      85
    ),
    scene(
      "다시 구독하면 상류가 재시작되어 started 는 2, 2 를 내보내야 value 가 바뀝니다.",
      16,
      back,
      85
    ),
  ],
};
