import { rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, chip, sceneOf, type Pt } from "./kdpUtil.ts";

export type Impl = "LegacyPrinter" | "PrinterLogger";

/** Logger 자리에는 Logger 를 구현한 타입만 들어간다. 확장 함수가 있어도 타입은 그대로다. */
export const fitsLogger = (type: Impl) => type === "PrinterLogger";

/** PrinterLogger.log 가 printLine 에 넘기는 문자열. */
export const adapt = (message: string) => "[LOG] " + message;

const ramp = (n: number) => Array.from({ length: n }, (_, k) => (k + 1) / n);
const client =
  rect(14, 60, 110, 90, "soft", 8) + text(69, 110, "클라이언트", "sm b");

function flow(hlLog: boolean, hlPrint: boolean, chips: string): string {
  return (
    client +
    rect(190, 40, 200, 130, "panel", 8) +
    text(290, 56, "PrinterLogger", "h") +
    text(290, 158, "Logger 구현", "sm mut") +
    rect(206, 82, 168, 28, hlLog ? "cmp" : "panel", 6) +
    text(216, 100, "log()", "sm mono b", "start") +
    rect(470, 40, 190, 130, "panel", 8) +
    text(565, 56, "LegacyPrinter", "h") +
    rect(484, 82, 162, 28, hlPrint ? "cmp" : "panel", 6) +
    text(494, 100, "printLine()", "sm mono b", "start") +
    rect(484, 128, 162, 32, "soft", 8) +
    text(494, 148, "출력", "sm mut", "start") +
    chips
  );
}

const call = (p: Pt) => chip(p[0], p[1], 80, 'log("hi")', "act", "sm b inv");
const adapted = (p: Pt) =>
  chip(p[0], p[1], 66, adapt("hi"), "bluebox", "sm b inv");

type Slot = "soft" | "off" | "cmp";
const stage = (slot: Slot, extra = "") =>
  client +
  rect(190, 78, 150, 44, slot, 8) +
  text(265, 104, "Logger", "sm mono b") +
  extra;

/** impl 이 Logger 자리에 들어가면 안착하고, 아니면 닿았다가 튕겨 나온다. */
function attempt(impl: Impl): string[] {
  const fits = fitsLogger(impl);
  const stop = fits ? 265 : 395;
  const chipOf = (x: number) =>
    chip(x, 100, 110, impl, fits ? "act" : "box", fits ? "sm b inv" : "sm b");
  const note = (x: number) =>
    fits ? "" : text(x, 82, "확장 log() 있음", "sm mut");
  const forward = ramp(fits ? 7 : 5).map(t => {
    const x = along(
      [
        [580, 100],
        [stop, 100],
      ],
      t
    )[0];
    const slot: Slot = t < 1 ? "soft" : fits ? "cmp" : "off";
    return stage(slot, chipOf(x) + note(x));
  });
  if (fits) return forward;
  const back = ramp(3).map(t => {
    const x = along(
      [
        [stop, 100],
        [500, 100],
      ],
      t
    )[0];
    return stage(
      "off",
      chipOf(x) + note(x) + text(265, 142, "Logger 가 아님", "sm hot b")
    );
  });
  return [...forward, ...back];
}

export const viz: NetViz = {
  title: "Adapter 가 log() 호출을 printLine() 으로 바꾸는 과정",
  label:
    "PrinterLogger 가 log() 호출을 LegacyPrinter 의 printLine() 호출로 바꿔 넘기는 과정과, LegacyPrinter 는 Logger 자리에 들어가지 못하고 PrinterLogger 는 들어가는 모습",
  W: 680,
  H: 184,
  scenes(): Scene[] {
    const toLog: Pt[] = [
      [69, 74],
      [330, 74],
      [330, 96],
    ];
    const toPrinter: Pt[] = [
      [330, 96],
      [330, 74],
      [610, 74],
      [610, 96],
      [610, 144],
    ];
    const s1 = ramp(9).map(t => flow(t === 1, false, call(along(toLog, t))));
    const s2 = [
      flow(true, false, call([330, 96])),
      flow(true, false, adapted([330, 96])),
      ...ramp(10).map(t => {
        const p = along(toPrinter, t);
        return flow(false, p[1] >= 90 && t < 1, adapted(p));
      }),
    ];
    return [
      sceneOf(
        s1,
        "클라이언트가 Logger 의 log() 로 부르면 PrinterLogger 가 받습니다."
      ),
      sceneOf(
        s2,
        "PrinterLogger 가 printLine() 호출로 바꿔 넘기면 LegacyPrinter 가 [LOG] hi 를 출력합니다."
      ),
      sceneOf(
        attempt("LegacyPrinter"),
        "확장 함수 log() 가 있어도 LegacyPrinter 는 Logger 자리에 들어가지 못합니다."
      ),
      sceneOf(
        attempt("PrinterLogger"),
        "Logger 를 구현한 PrinterLogger 는 그 자리에 들어갑니다."
      ),
    ];
  },
};
