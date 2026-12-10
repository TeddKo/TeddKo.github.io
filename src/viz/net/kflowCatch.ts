import { arrow, line, lerp, rect, text, type NetViz } from "./svg.ts";
import { chip, prog, scene } from "./kflowKit.ts";

const FX = 70;
const CX = 230;
const OX = 390;
const KX = 550;
const LY = 110;
const RY = 150;
const DY = 192;

const slot = (i: number) => 520 + i * 30;

type Opt = {
  lit?: boolean[];
  got?: number[];
  cause?: string;
  caller?: boolean;
  noCatch?: boolean;
  noCompletion?: boolean;
};

function base(o: Opt): string {
  const boxes: [number, string, number][] = [
    [FX, "flow { }", 90],
    [CX, "catch", 70],
    [OX, "onCompletion", 112],
    [KX, "collect", 90],
  ];
  let g = arrow(24, LY, 640, LY, "wire faint");
  boxes.forEach(([x, name, w], i) => {
    const ghost = (o.noCatch && i === 1) || (o.noCompletion && i === 2);
    const lit = o.lit?.[i] ?? false;
    g +=
      line(x, 64, x, LY - 14, "wire faint") +
      rect(x - w / 2, 34, w, 30, ghost ? "off" : lit ? "cmp" : "panel", 6) +
      text(x, 54, name, lit ? "b mono hot" : "b mono mut");
  });
  g += text(CX, 82, o.noCatch ? "없음" : "상류 예외만", "sm mut");
  if (o.noCompletion) g += text(OX, 82, "없음", "sm mut");
  if (o.cause) g += text(OX, 82, o.cause, "sm b hot");
  (o.got ?? []).forEach((v, i) => (g += chip(slot(i), RY, v, "bluebox")));
  g +=
    rect(470, DY, 160, 36, o.caller ? "cmp" : "panel", 6) +
    text(550, DY + 23, "호출자 try/catch", o.caller ? "b hot" : "b mut");
  return g;
}

/** 값 칩이 lane 끝까지 가서 slot 으로 떨어지는 위치. t0 에서 출발한다. */
function value(
  t: number,
  t0: number,
  x0: number,
  i: number,
  v: number
): string {
  const end = slot(i);
  const h = prog(t, t0, 8);
  const d = prog(t, t0 + 8, 2);
  if (h <= 0 || d >= 1) return "";
  return chip(lerp(x0, end, h), lerp(LY, RY, d), v, "bluebox");
}
const arrived = (t: number, t0: number) => t >= t0 + 10;

const exc = (x: number, y: number) => chip(x, y, "!", "act");

const normal = (t: number) => {
  const lit = [t >= 0, false, t >= 22, t >= 10];
  const got = [1, 2].filter((_, i) => arrived(t, i * 5));
  const dp = prog(t, 15, 9);
  const x = lerp(FX, KX, dp);
  return (
    text(340, 18, "정상 종료", "h") +
    base({ lit, got, cause: x >= OX && dp > 0 ? "cause = null" : "" }) +
    value(t, 0, FX, 0, 1) +
    value(t, 5, FX, 1, 2) +
    (dp > 0 && dp < 1
      ? chip(x, LY, "", "bluebox", 5) + text(x, LY + 26, "종료", "sm b blue")
      : "")
  );
};

const upstream = (t: number) => {
  const ep = prog(t, 10, 6);
  const caught = t >= 16;
  const dp = prog(t, 22, 9);
  const dx = lerp(CX, KX, dp);
  const lit = [false, caught, dx >= OX && dp > 0, false];
  return (
    text(340, 18, "상류에서 예외", "h") +
    base({
      lit,
      got: [1, 0].filter((_, i) => arrived(t, i ? 18 : 0)),
      cause: dx >= OX && dp > 0 ? "cause = null" : "",
    }) +
    value(t, 0, FX, 0, 1) +
    (ep > 0 && ep < 1 ? exc(lerp(FX, CX, ep), LY) : "") +
    (t >= 16 && t < 18 ? chip(CX, LY, "!", "off") : "") +
    value(t, 18, CX, 1, 0) +
    (dp > 0 && dp < 1
      ? chip(dx, LY, "", "bluebox", 5) + text(dx, LY + 26, "종료", "sm b blue")
      : "")
  );
};

const downstream = (t: number) => {
  const dp = prog(t, 10, 7);
  return (
    text(340, 18, "수집 블록에서 예외", "h") +
    base({
      lit: [false, false, false, t >= 10],
      got: [1].filter(() => arrived(t, 0)),
      caller: t >= 17,
      noCompletion: true,
    }) +
    value(t, 0, FX, 0, 1) +
    (dp > 0 && dp < 1 ? exc(KX, lerp(LY, DY, dp)) : "")
  );
};

const noCatch = (t: number) => {
  const a = prog(t, 0, 10);
  const b = prog(t, 11, 6);
  const c = prog(t, 17, 6);
  let g =
    text(340, 18, "catch 가 없을 때", "h") +
    base({
      lit: [false, false, t >= 10, t >= 17],
      noCatch: true,
      cause: t >= 10 ? "cause = 예외" : "",
      caller: t >= 23,
    });
  if (t < 10) g += exc(lerp(FX, OX, a), LY);
  else if (t < 17) g += exc(lerp(OX, KX, b), LY);
  else if (t < 23) g += exc(KX, lerp(LY, DY, c));
  return g;
};

export const viz: NetViz = {
  title: "catch 는 상류 예외만 잡고 수집 블록의 예외는 호출자로 갑니다",
  label:
    "flow 에서 collect 까지 값이 흐르다 상류에서 던진 예외는 catch 가 잡고 값 0 을 내보내며 onCompletion 의 cause 는 null 이 되고, 수집 블록의 예외는 catch 를 지나 호출자로 가는 과정",
  W: 680,
  H: 244,
  scenes: () => [
    scene(
      "값이 끝까지 가고 종료되면 onCompletion 이 cause = null 로 불립니다.",
      26,
      normal,
      55
    ),
    scene(
      "상류의 예외는 catch 가 잡아 0 을 내보내고 cause 는 null 입니다.",
      32,
      upstream,
      55
    ),
    scene(
      "수집 블록에서 던진 예외는 catch 를 지나 호출자에게 갑니다.",
      19,
      downstream,
      55
    ),
    scene(
      "catch 가 없으면 예외가 onCompletion 의 cause 로 오고 호출자까지 갑니다.",
      25,
      noCatch,
      55
    ),
  ],
};
