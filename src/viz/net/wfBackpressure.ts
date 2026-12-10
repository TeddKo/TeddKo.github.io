import { arrow, circle, lerp, rect, text, type NetViz } from "./svg.ts";
import { scene, seg } from "./wfMotion.ts";

const gx = (v: number) => 30 + ((v - 1) % 3) * 44;
const gy = (v: number) => 62 + Math.floor((v - 1) / 3) * 32;
const stack = (k: number) => 164 - k * 24;

function frame(held: number[], right: string, mid: string, note: string) {
  let g =
    rect(20, 50, 150, 140, "box") +
    text(95, 208, "Publisher", "b") +
    rect(510, 50, 150, 140, "box") +
    text(585, 208, "Subscriber", "b");
  held.forEach(v => {
    g +=
      rect(gx(v), gy(v), 38, 26, "off") +
      text(gx(v) + 19, gy(v) + 18, v, "mono sm mut");
  });
  return g + right + mid + text(340, 244, note, "b hot");
}

const chip = (k: number, v: number, cls: string) =>
  rect(545, stack(k), 60, 20, cls, 4) +
  text(575, stack(k) + 15, v, "mono sm b" + (cls === "act" ? " inv" : " hot"));

function pile(p: number): string {
  const vals = [1, 2, 3, 4, 5, 6];
  const held: number[] = [];
  let right = "";
  let mid = "";
  let arrived = 0;
  vals.forEach((v, i) => {
    const u = seg(p, i * 0.1, i * 0.1 + 0.4);
    if (u === 0) held.push(v);
    else if (u < 1)
      mid +=
        circle(lerp(172, 508, u), 120, 10, "cmp") +
        text(lerp(172, 508, u), 124, v, "mono sm b hot");
    else right += chip(arrived++, v, arrived > 5 ? "act" : "cmp");
  });
  return frame(held, right, mid, arrived > 5 ? "넘침" : "제동 없음");
}

/** 요청 토큰이 구독자에서 생산자로 가고, 요청한 수만큼 값이 구독자로 흐른다. */
function exchange(
  got0: number[],
  send: number[],
  rest: number[],
  req: string,
  unlimited: boolean
) {
  const st = send.length > 2 ? 0.08 : 0.1;
  return (p: number) => {
    const uq = seg(p, 0, 0.3);
    let mid = "";
    if (p > 0)
      mid +=
        arrow(508, 70, 172, 70, "wire blue") +
        text(340, 60, req, "mono sm blue");
    if (uq > 0 && uq < 1) mid += circle(lerp(508, 172, uq), 70, 8, "bluebox");
    const held = [...rest];
    let right = got0.map((v, k) => chip(k, v, "cmp")).join("");
    let k = got0.length;
    let left = uq >= 1 ? send.length : 0;
    send.forEach((v, i) => {
      const s = 0.35 + i * st;
      const u = seg(p, s, s + 0.4);
      if (u === 0) held.push(v);
      else if (u < 1) {
        left--;
        mid +=
          circle(lerp(172, 508, u), 120, 10, "cmp") +
          text(lerp(172, 508, u), 124, v, "mono sm b hot");
      } else {
        left--;
        right += chip(k++, v, "cmp");
      }
    });
    if (p > 0.35) mid += arrow(172, 120, 508, 120, "wire hot");
    const demand = unlimited
      ? uq >= 1
        ? "요청 무제한"
        : "요청 0"
      : "요청 " + Math.max(0, left);
    return frame(held, right, mid + text(95, 180, demand, "mono sm b hot"), "");
  };
}

const STRATEGY = ["버퍼", "버림", "실패"];
const LY = 120;

/** 늦출 수 없는 생산자의 값 1~3 이 구독자 쪽 수용 한도를 넘을 때 전략별로 따로 재생한다. */
function sink(p: number): string {
  const ph = Math.min(2, Math.floor(p * 3));
  const q = Math.min(1, p * 3 - ph);
  let g =
    rect(20, 50, 150, 140, "box") +
    text(95, 208, "Publisher", "b") +
    text(95, 180, "요청 없이 계속 생산", "sm mut");
  STRATEGY.forEach((n, k) => {
    g +=
      rect(244 + k * 72, 14, 64, 22, ph === k ? "cmp" : "off", 4) +
      text(276 + k * 72, 30, n, "sm b" + (ph === k ? " hot" : " mut"));
  });
  let held = "";
  let dots = "";
  let chips = "";
  let kept = 0;
  let dropped = 0;
  let failed = false;
  [1, 2, 3].forEach((v, i) => {
    const u = seg(q, i * 0.2, i * 0.2 + 0.5);
    const tile =
      rect(gx(v), gy(v), 38, 26, "off") +
      text(gx(v) + 19, gy(v) + 18, v, "mono sm mut");
    if (u === 0 || (ph === 2 && i > 0)) {
      held += tile;
      return;
    }
    const dst = ph === 0 ? 530 + i * 46 : 545;
    const x = lerp(172, dst, u);
    const dot = (r: number, cls: string) =>
      circle(x, LY, r, cls) +
      (r > 8 ? text(x, LY + 4, v, "mono sm b hot") : "");
    if (u < 1) dots += dot(10, "cmp");
    else if (ph === 0) {
      kept++;
      chips +=
        rect(530 + i * 46 - 18, LY - 10, 36, 20, "cmp", 4) +
        text(530 + i * 46, LY + 5, v, "mono sm b hot");
    } else if (ph === 1) {
      dropped++;
      dots += circle(545, LY, 4, "off");
    } else failed = true;
  });
  g += rect(510, LY - 24, 150, 48, failed ? "act" : "box");
  if (ph === 1 && dropped)
    g += text(650, LY + 4, "버림 " + dropped, "sm b mut", "end");
  if (failed) g += text(585, LY + 5, "오류", "b inv");
  return (
    g + held + chips + dots + text(340, 244, "늦출 수 없는 생산자", "b hot")
  );
}

export const viz: NetViz = {
  title: "구독자가 생산자의 속도를 정하는 backpressure",
  label:
    "구독자가 Subscription 으로 request(n) 을 보내면 생산자가 그 수를 넘지 않게 onNext 로 값을 보내고, 요청 수가 무제한이면 push, 제한하면 push 와 pull 이 섞이는 과정",
  W: 680,
  H: 256,
  scenes() {
    return [
      scene(
        8,
        pile,
        "제동 장치 없이 값이 쏟아지면 느린 구독자 쪽에 쌓여 넘칩니다."
      ),
      scene(
        12,
        exchange([], [1, 2], [3, 4], "Subscription.request(2)", false),
        "구독자가 request(2) 로 알린 수만큼만 생산자가 onNext 로 보냅니다."
      ),
      scene(
        8,
        exchange([1, 2], [3, 4], [], "Subscription.request(2)", false),
        "요청 수를 제한하면 요청과 전송이 번갈아 이어지는 push 와 pull 의 혼합이 됩니다."
      ),
      scene(
        8,
        exchange([], [1, 2, 3, 4], [], "Subscription.request(무제한)", true),
        "요청을 무제한으로 주면 값이 오는 대로 받는 push 가 됩니다."
      ),
      scene(
        18,
        sink,
        "생산자가 늦출 수 없으면 버퍼에 쌓거나, 버리거나, 실패시키는 셋 중 하나를 고릅니다."
      ),
    ];
  },
};
