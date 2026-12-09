import {
  arrow,
  circle,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const EVENT_T = 12;
export const POLL_EVERY = 5;
export const POLL_END = 15;

export type Poll = { t: number; status: "PENDING" | "PAID" };

/** 5초마다 묻는다. 이벤트 시각 이후 첫 폴링에서 PAID 를 받는다. */
export function pollingSim() {
  const polls: Poll[] = [];
  for (let t = 0; t <= POLL_END; t += POLL_EVERY)
    polls.push({ t, status: t >= EVENT_T ? "PAID" : "PENDING" });
  const paidAt = polls.find(p => p.status === "PAID")!.t;
  return { polls, requests: polls.length, paidAt, delay: paidAt - EVENT_T };
}

export type Delivery = {
  t: number;
  eventId: string;
  status: 500 | 200;
  stored: boolean;
};

/** 첫 전달은 DB 장애로 500, 재시도는 저장 후 200, 같은 id 가 또 오면 저장 없이 200. */
export function webhookSim(): Delivery[] {
  const processed = new Set<string>();
  const plan: { t: number; dbDown: boolean }[] = [
    { t: 12, dbDown: true },
    { t: 15, dbDown: false },
    { t: 18, dbDown: false },
  ];
  return plan.map(({ t, dbDown }) => {
    const eventId = "evt_123";
    if (processed.has(eventId))
      return { t, eventId, status: 200, stored: false };
    if (dbDown) return { t, eventId, status: 500, stored: false };
    processed.add(eventId);
    return { t, eventId, status: 200, stored: true };
  });
}

const X = (t: number) => 96 + t * 29;
const H = 340;
const PL = { ours: 62, prov: 112 };
const WH = { ours: 218, prov: 268 };

function polling(step: number, done: boolean): string {
  const sim = pollingSim();
  let g =
    rect(4, 4, 672, 150, "panel", 8) +
    text(14, 24, "폴링: 5초마다 GET /payments/123 으로 묻습니다", "b", "start");
  g +=
    text(14, PL.ours + 4, "우리 서버", "sm mut", "start") +
    text(14, PL.prov + 4, "결제사", "sm mut", "start");
  g +=
    line(90, PL.ours, 660, PL.ours, "wire faint") +
    line(90, PL.prov, 660, PL.prov, "wire faint");
  const shown = sim.polls.slice(0, step === 4 ? 3 : step);
  for (const p of shown) {
    const paid = p.status === "PAID";
    g += text(X(p.t), PL.ours - 10, p.t + "초", "sm mut");
    g +=
      arrow(X(p.t), PL.ours + 4, X(p.t), PL.prov - 4, "wire hot") +
      arrow(X(p.t) + 10, PL.prov - 4, X(p.t) + 10, PL.ours + 4, "wire blue");
    g += text(X(p.t) + 18, 92, p.status, paid ? "sm b hot" : "sm mut", "start");
  }
  const evt = step >= 4;
  if (evt)
    g +=
      circle(X(EVENT_T), PL.prov, 6, "act") +
      text(X(EVENT_T), PL.prov + 22, "결제 완료", "sm b hot");
  const n = shown.length;
  if (step >= 5 && evt) {
    g +=
      arrow(
        X(EVENT_T) + 8,
        PL.prov + 32,
        X(POLL_END),
        PL.prov + 32,
        "wire hot"
      ) +
      text(
        (X(EVENT_T) + X(POLL_END)) / 2 + 4,
        PL.prov + 46,
        "지연 " + sim.delay + "초",
        "sm b hot"
      );
  }
  const note = done
    ? "요청 수와 지연이 폴링 간격에 묶입니다"
    : n
      ? "요청 " + n + "번" + (step >= 5 ? " · 지연 " + sim.delay + "초" : "")
      : "";
  return g + text(14, 146, note, done ? "sm b hot" : "sm b", "start");
}

function webhook(step: number, done: boolean): string {
  const d = webhookSim();
  let g =
    rect(4, 160, 672, 172, "panel", 8) +
    text(
      14,
      180,
      "웹훅: 일이 생기면 결제사가 POST /webhooks/payments 로 부릅니다",
      "b",
      "start"
    );
  g +=
    text(14, WH.ours + 4, "우리 서버", "sm mut", "start") +
    text(14, WH.prov + 4, "결제사", "sm mut", "start");
  g +=
    line(90, WH.ours, 660, WH.ours, "wire faint") +
    line(90, WH.prov, 660, WH.prov, "wire faint");
  if (step >= 1)
    g +=
      circle(X(EVENT_T), WH.prov, 6, "act") +
      text(X(EVENT_T), WH.prov + 20, "결제 완료", "sm b hot");
  const sends = [1, 3, 5];
  const replies = [2, 4, 6];
  d.forEach((x, i) => {
    if (step >= sends[i]) {
      g +=
        arrow(X(x.t), WH.prov - 4, X(x.t), WH.ours + 4, "wire hot") +
        text(X(x.t) - 8, 236, x.eventId, "mono sm hot", "end");
    }
    if (step >= replies[i]) {
      g +=
        arrow(X(x.t) + 10, WH.ours + 4, X(x.t) + 10, WH.prov - 4, "wire blue") +
        text(
          X(x.t) + 18,
          258,
          String(x.status),
          x.status === 500 ? "sm b" : "sm b blue",
          "start"
        );
    }
  });
  if (step >= 2) g += text(X(12) + 5, WH.ours - 8, "서명 ✓", "sm mut");
  if (step >= 3)
    g +=
      arrow(X(12) + 22, WH.prov + 8, X(15) - 6, WH.prov + 8, "wire dash") +
      text((X(12) + X(15)) / 2 + 8, WH.prov + 34, "백오프", "sm mut");
  if (step >= 4)
    g += text(X(15) + 5, WH.ours - 8, "서명 ✓ · 저장 ✓", "sm b hot");
  if (step >= 6)
    g += text(X(18) + 5, WH.ours - 8, "서명 ✓ · 이미 처리", "sm mut");
  const notes = [
    "",
    "본문 evt_123, 서명 헤더 포함",
    "서명 검증은 통과했지만 DB 장애로 500",
    "결제사가 백오프 후 같은 이벤트를 재전송",
    "이번에는 처리 완료, 200",
    "200 이 닿기 전 연결이 끊겨 재전달",
    "이미 처리한 id 라 저장 없이 200",
  ];
  const note = done
    ? "받는 쪽 책임: 공개 엔드포인트 · 서명 검증 · 멱등 처리"
    : notes[step];
  return g + text(14, 322, note, done ? "sm b hot" : "sm b", "start");
}

export const viz: NetViz = {
  title: "폴링은 계속 묻고, 웹훅은 일이 생기면 부른다",
  label:
    "결제 상태를 폴링으로 확인하는 과정과 웹훅으로 받는 과정의 시간 순서 비교",
  W: 680,
  H,
  scenes(): Scene[] {
    const out: Scene[] = [];
    const pc = [
      "먼저 폴링입니다. 우리 서버가 5초마다 결제 상태를 물어봅니다.",
      "0초에 물어보니 PENDING 입니다. 아직 결제 전입니다.",
      "5초에 다시 물어봐도 PENDING 입니다.",
      "10초에도 PENDING 입니다. 요청만 쌓입니다.",
      "12초에 결제가 끝나지만 우리 서버는 아직 모릅니다.",
      "15초 폴링에서 PAID 를 받습니다. 요청 4번, 지연 3초입니다.",
    ];
    pc.forEach((cap, i) =>
      out.push({ svg: polling(i, false) + webhook(0, false), caption: cap })
    );
    const wc = [
      "웹훅은 결제가 끝난 12초에 결제사가 먼저 POST 합니다. 서명 헤더가 붙습니다.",
      "우리 서버가 서명을 검증합니다. DB 장애가 나서 500 을 돌려줍니다.",
      "결제사는 백오프 후 같은 이벤트를 다시 보냅니다.",
      "이번에는 처리에 성공해 200 을 돌려줍니다.",
      "200 이 결제사에 닿기 전에 연결이 끊겨(또는 시간 초과로) 결제사가 같은 evt_123 을 다시 보냅니다.",
      "이미 처리한 id 라 저장 없이 200 만 돌려줍니다. 이것이 멱등 처리입니다.",
    ];
    wc.forEach((cap, i) =>
      out.push({ svg: polling(5, false) + webhook(i + 1, false), caption: cap })
    );
    out.push({
      svg: polling(5, true) + webhook(6, true),
      caption:
        "폴링은 요청 수와 지연이 간격에 묶입니다. 웹훅은 받는 쪽이 검증과 멱등 처리를 책임집니다.",
    });
    return out;
  },
};
