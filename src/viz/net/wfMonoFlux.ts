import { arrow, circle, line, rect, text, type NetViz } from "./svg.ts";
import { scene, seg } from "./wfMotion.ts";

export const SOURCE = [1, 2, 3];
/** map { it * 10 } 연산자가 각 값에 적용하는 변환. */
export const times10 = (xs: number[]) => xs.map(x => x * 10);

const SINK = 470;
const GATE = 345;
const SPAN = 450;

function lazy(p: number): string {
  const sig = seg(p, 0.4, 0.65);
  const s = seg(p, 0.65, 1);
  const sx = 565 - sig * 450;
  const hotAt = (x: number) => (sig > 0 && sx <= x ? "wire hot" : "wire dash");
  const lit = sig >= 1;
  let g =
    rect(20, 50, 190, 44, "box") +
    text(115, 77, "Flux.just(1, 2, 3)", "mono sm b") +
    arrow(210, 72, 250, 72, hotAt(230)) +
    rect(250, 50, 190, 44, "box") +
    text(345, 77, ".map { it * 10 }", "mono sm b") +
    arrow(440, 72, 480, 72, hotAt(460)) +
    rect(480, 50, 170, 44, sig > 0 ? "cmp" : "off") +
    text(565, 77, "subscribe", "mono sm b" + (sig > 0 ? " hot" : " mut"));
  if (sig > 0 && sig < 1)
    g += line(565, 112, sx, 112, "wire hot") + circle(sx, 112, 7, "act");
  SOURCE.forEach((v, i) => {
    const x = 140 - i * 40 + s * 470;
    const past = x >= GATE;
    g +=
      circle(x, 150, 16, !lit ? "off" : past ? "act" : "cmp") +
      text(
        x,
        155,
        past ? times10(SOURCE)[i] : v,
        "mono b" + (!lit ? " mut" : past ? " inv" : " hot")
      );
  });
  return (
    g +
    text(340, 205, lit ? "구독 후" : "구독 전", "b" + (lit ? " hot" : " mut"))
  );
}

type Item = { v: string; out?: string; err?: boolean };

/** 컨베이어: 항목들이 같은 속도로 오른쪽 sink 로 들어간다. */
function lane(
  p: number,
  y: number,
  label: string,
  items: Item[],
  gate: boolean,
  empty = false
): string {
  let g =
    text(20, y - 30, label, "sm b mut", "start") +
    arrow(20, y, SINK, y, "wire");
  if (gate) g += rect(GATE - 15, y - 32, 30, 64, "cmp", 4);
  let got: string[] = [];
  let end = (empty && p >= 0.5 ? "done" : "none") as "none" | "done" | "err";
  let dots = "";
  items.forEach((it, i) => {
    const x = 110 - i * 40 + p * SPAN;
    if (x >= SINK - 10) {
      if (it.err) end = "err";
      else got.push(it.out ?? it.v);
    } else if (it.err)
      dots += circle(x, y, 14, "act") + text(x, y + 5, "X", "h inv");
    else {
      const past = gate && x >= GATE;
      dots +=
        circle(x, y, 16, past ? "act" : "box") +
        text(
          x,
          y + 5,
          past ? (it.out ?? it.v) : it.v,
          "mono b" + (past ? " inv" : "")
        );
    }
  });
  if (!empty && !items.some(i => i.err) && got.length === items.length)
    end = "done";
  const cls = end === "err" ? "act" : end === "done" ? "cmp" : "box";
  g += rect(SINK, y - 24, 180, 48, cls);
  const inv = end === "err" ? " inv" : "";
  if (got.length)
    g += text(SINK + 90, y - 2, got.join(", "), "mono sm b" + inv);
  if (end === "done") g += text(SINK + 90, y + 16, "완료", "sm b hot");
  if (end === "err")
    g += text(SINK + 90, got.length ? y + 16 : y + 5, "오류", "sm b inv");
  return g + dots;
}

const vals = (xs: number[]): Item[] => xs.map(x => ({ v: String(x) }));

export const viz: NetViz = {
  title: "Flux, Mono 와 연산자의 신호 흐름",
  label:
    "Flux 가 1, 2, 3 을 내보내고 map 연산자가 각 값에 10 을 곱해 10, 20, 30 을 내보내며, Mono 는 값 하나와 완료 신호, 오류가 나면 X 로 종료되는 marble diagram",
  W: 680,
  H: 240,
  scenes() {
    return [
      scene(
        16,
        lazy,
        "구독 전에는 값이 멈춰 있고, 구독 신호가 상류로 올라가면 값이 하류로 흐릅니다.",
        120
      ),
      scene(
        14,
        p =>
          text(20, 86, "Flux.just(1, 2, 3)", "mono sm b", "start") +
          text(GATE, 86, ".map { it * 10 }", "mono sm b") +
          lane(
            p,
            130,
            "",
            SOURCE.map((v, i) => ({
              v: String(v),
              out: String(times10(SOURCE)[i]),
            })),
            true
          ),
        "구독하면 값이 흘러 map 이 각 값에 10 을 곱해 10, 20, 30 으로 내보냅니다."
      ),
      scene(
        12,
        p =>
          lane(p, 70, "Flux · 0개에서 N개", vals(SOURCE), false) +
          lane(p, 135, "Mono · 0개 또는 1개", vals([1]), false) +
          lane(p, 200, "Mono · 값 없이 완료", [], false, true),
        "Flux 는 0개에서 N개, Mono 는 0개 또는 1개를 내보낸 뒤 완료 신호로 끝납니다."
      ),
      scene(
        12,
        p =>
          lane(p, 90, "Flux", [...vals([1, 2]), { v: "X", err: true }], false) +
          lane(p, 170, "Mono", [{ v: "X", err: true }], false),
        "오류 신호가 오면 시퀀스는 X 로 끝납니다."
      ),
    ];
  },
};
