import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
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
const XW = (t: number) => 130 + (t - EVENT_T) * 55;
const PL = { ours: 58, prov: 104 };
const WH = { ours: 222, prov: 272 };
const N = 3;

type Dot = { x: number; y: number; cls: string; r: number };
type PS = {
  cur: number | null;
  done: number;
  dot: Dot | null;
  evt: number;
  delay: number;
};
type Chip = { x: number; y: number };
type Tag = { t: number; s: string; cls: string };
type HS = {
  cur: number | null;
  evt: number;
  chip: Chip | null;
  dot: Dot | null;
  wait: Dot | null;
  backoff: number;
  sigs: Tag[];
  codes: Tag[];
  db: "ok" | "down";
  stored: boolean;
  sent: number;
  flash: boolean;
};

const chip = (c: Chip) =>
  rect(c.x - 26, c.y - 8, 52, 16, "panel", 8) +
  rect(c.x - 26, c.y - 8, 52, 16, "cmp", 8) +
  text(c.x, c.y + 4, "evt_123", "mono sm hot");
const dotSvg = (d: Dot | null) => (d ? circle(d.x, d.y, d.r, d.cls) : "");

function pollPanel(p: PS, fin: boolean): string {
  const sim = pollingSim();
  let g =
    rect(4, 4, 672, 156, "panel", 8) +
    text(14, 24, "폴링 · GET /payments/123", "b", "start") +
    text(14, PL.ours + 4, "우리 서버", "sm mut", "start") +
    text(14, PL.prov + 4, "결제사", "sm mut", "start") +
    line(90, PL.ours, 660, PL.ours, "wire faint") +
    line(90, PL.prov, 660, PL.prov, "wire faint");
  if (p.cur !== null) g += line(X(p.cur), 52, X(p.cur), 118, "wire dash");
  sim.polls.forEach((x, i) => {
    g += text(X(x.t), 46, x.t + "초", "sm mut");
    if (i < p.done)
      g += text(
        X(x.t) + 14,
        86,
        x.status,
        x.status === "PAID" ? "sm b hot" : "sm mut",
        "start"
      );
  });
  if (p.evt > 0) g += circle(X(EVENT_T), PL.prov, p.evt, "act");
  if (p.evt >= 6) g += text(X(EVENT_T), 124, "결제 완료", "sm b hot");
  if (p.delay > 0)
    g += arrow(
      X(EVENT_T) + 8,
      138,
      lerp(X(EVENT_T) + 8, X(POLL_END), p.delay),
      138,
      "wire hot"
    );
  g += text(612, 78, "요청 " + p.done, fin ? "h hot" : "b");
  if (p.delay >= 1) g += text(612, 128, "지연 " + sim.delay + "초", "h hot");
  return g + dotSvg(p.dot);
}

function hookPanel(h: HS, fin: boolean): string {
  let g =
    rect(4, 166, 672, 172, "panel", 8) +
    text(14, 186, "웹훅 · POST /webhooks/payments", "b", "start") +
    text(14, WH.ours + 4, "우리 서버", "sm mut", "start") +
    text(14, WH.prov + 4, "결제사", "sm mut", "start") +
    line(90, WH.ours, 540, WH.ours, "wire faint") +
    line(90, WH.prov, 540, WH.prov, "wire faint");
  if (h.cur !== null) g += line(XW(h.cur), 222, XW(h.cur), 284, "wire dash");
  for (const t of [12, 15, 18]) g += text(XW(t), 200, t + "초", "sm mut");
  if (h.evt > 0) g += circle(XW(EVENT_T), WH.prov, h.evt, "act");
  if (h.evt >= 6) g += text(XW(EVENT_T), 292, "결제 완료", "sm b hot");
  if (h.backoff > 0) {
    g += arrow(
      XW(12) + 34,
      282,
      lerp(XW(12) + 34, XW(15) - 10, h.backoff),
      282,
      "wire dash"
    );
    if (h.backoff >= 1)
      g += text((XW(12) + XW(15)) / 2 + 12, 304, "백오프", "sm mut");
  }
  for (const s of h.sigs) g += text(XW(s.t), 212, s.s, s.cls);
  for (const c of h.codes) g += text(XW(c.t) + 42, 250, c.s, c.cls, "start");
  g +=
    rect(
      566,
      206,
      92,
      66,
      h.flash ? "cmp" : h.db === "down" ? "off" : "panel",
      6
    ) + text(612, 224, "DB", "b");
  if (h.db === "down") g += text(612, 254, "장애", "sm b hot");
  if (h.stored) g += chip({ x: 612, y: 248 });
  g += text(
    612,
    296,
    "전달 " + h.sent + " · 저장 " + (h.stored ? 1 : 0),
    fin ? "sm b hot" : "sm b"
  );
  if (h.chip) g += chip(h.chip);
  return g + dotSvg(h.dot) + dotSvg(h.wait);
}

export const viz: NetViz = {
  title: "폴링은 계속 묻고, 웹훅은 일이 생기면 부른다",
  label:
    "결제 상태를 폴링으로 확인하는 과정과 웹훅으로 받는 과정의 시간 순서 비교",
  W: 680,
  H: 346,
  scenes(): Scene[] {
    const sim = pollingSim();
    const dl = webhookSim();
    const p: PS = { cur: null, done: 0, dot: null, evt: 0, delay: 0 };
    const h: HS = {
      cur: null,
      evt: 0,
      chip: null,
      dot: null,
      wait: null,
      backoff: 0,
      sigs: [],
      codes: [],
      db: "ok",
      stored: false,
      sent: 0,
      flash: false,
    };
    const out: Scene[] = [];
    let steps: string[] = [];
    const snap = () => steps.push(pollPanel(p, false) + hookPanel(h, false));
    const end = (caption: string, fin = false) => {
      const svg = fin
        ? pollPanel(p, true) + hookPanel(h, true)
        : steps[steps.length - 1];
      out.push({ svg, caption, ...(fin ? {} : { steps, stepMs: 60 }) });
      steps = [];
    };
    const cursor = (from: number, to: number, n: number) =>
      tween(n, f => {
        p.cur = lerp(from, to, f);
        snap();
      });
    const poll = (i: number) => {
      const x = X(sim.polls[i].t);
      p.cur = sim.polls[i].t;
      moveAlong(
        [
          [x, PL.ours],
          [x, PL.prov],
        ],
        N,
        (a, b) => {
          p.dot = { x: a, y: b, cls: "act", r: 5 };
          snap();
        }
      );
      moveAlong(
        [
          [x + 12, PL.prov],
          [x + 12, PL.ours],
        ],
        N,
        (a, b) => {
          p.dot = { x: a, y: b, cls: "bluebox", r: 5 };
          snap();
        }
      );
      p.dot = null;
      p.done = i + 1;
      snap();
    };

    poll(0);
    cursor(0, 5, 2);
    poll(1);
    cursor(5, 10, 2);
    poll(2);
    end("폴링은 5초마다 묻고 PENDING 만 돌아옵니다.");

    cursor(10, 12, 2);
    tween(2, f => {
      p.evt = lerp(2, 6, f);
      snap();
    });
    cursor(12, 15, 3);
    poll(3);
    tween(3, f => {
      p.delay = f;
      snap();
    });
    end("12초에 끝난 결제를 15초 폴링에서야 PAID 로 받습니다.");

    p.cur = null;
    h.cur = 12;
    tween(2, f => {
      h.evt = lerp(2, 6, f);
      snap();
    });
    moveAlong(
      [
        [XW(12), WH.prov - 12],
        [XW(12), WH.ours],
      ],
      N,
      (x, y) => {
        h.chip = { x, y };
        snap();
      }
    );
    h.sent = 1;
    h.db = "down";
    h.sigs.push({ t: 12, s: "서명 ✓", cls: "sm mut" });
    snap();
    h.chip = null;
    moveAlong(
      [
        [XW(12) + 34, WH.ours],
        [XW(12) + 34, WH.prov - 12],
      ],
      N,
      (x, y) => {
        h.dot = { x, y, cls: "bluebox", r: 5 };
        snap();
      }
    );
    h.dot = null;
    h.codes.push({ t: 12, s: String(dl[0].status), cls: "sm b" });
    snap();
    end("웹훅은 결제가 끝난 12초에 결제사가 먼저 POST 하고 500 이 돌아옵니다.");

    h.db = "ok";
    moveAlong(
      [
        [XW(12) + 34, 282],
        [XW(15) - 10, 282],
      ],
      4,
      (x, y) => {
        h.wait = { x, y, cls: "act", r: 4 };
        h.backoff = (x - (XW(12) + 34)) / (XW(15) - 10 - XW(12) - 34);
        h.cur = lerp(12, 15, h.backoff);
        snap();
      }
    );
    h.wait = null;
    moveAlong(
      [
        [XW(15), WH.prov - 12],
        [XW(15), WH.ours],
      ],
      N,
      (x, y) => {
        h.chip = { x, y };
        snap();
      }
    );
    h.sent = 2;
    h.sigs.push({ t: 15, s: "서명 ✓ · 저장 ✓", cls: "sm b hot" });
    snap();
    moveAlong(
      [
        [XW(15), WH.ours],
        [540, WH.ours],
        [612, 248],
      ],
      N,
      (x, y) => {
        h.chip = { x, y };
        snap();
      }
    );
    h.chip = null;
    h.stored = true;
    snap();
    moveAlong(
      [
        [XW(15) + 34, WH.ours],
        [XW(15) + 34, 247],
      ],
      2,
      (x, y) => {
        h.dot = { x, y, cls: "bluebox", r: 5 };
        snap();
      }
    );
    h.dot = null;
    h.codes.push({ t: 15, s: "끊김", cls: "sm b hot" });
    snap();
    end("백오프 뒤 재전송은 저장되지만 200 이 도중에 끊깁니다.");

    tween(2, t => {
      h.cur = lerp(15, 18, t);
      snap();
    });
    moveAlong(
      [
        [XW(18), WH.prov - 12],
        [XW(18), WH.ours],
      ],
      N,
      (x, y) => {
        h.chip = { x, y };
        snap();
      }
    );
    h.sent = 3;
    h.sigs.push({ t: 18, s: "서명 ✓ · 이미 처리", cls: "sm mut" });
    snap();
    h.flash = true;
    h.chip = { x: XW(18) + 14, y: WH.ours };
    snap();
    h.flash = false;
    h.chip = { x: XW(18), y: WH.ours };
    snap();
    h.chip = null;
    moveAlong(
      [
        [XW(18) + 34, WH.ours],
        [XW(18) + 34, WH.prov - 12],
      ],
      N,
      (x, y) => {
        h.dot = { x, y, cls: "bluebox", r: 5 };
        snap();
      }
    );
    h.dot = null;
    h.codes.push({ t: 18, s: String(dl[2].status), cls: "sm b blue" });
    snap();
    end("같은 evt_123 은 저장 없이 200 만 돌려줍니다.");

    p.cur = null;
    h.cur = null;
    end("폴링은 요청 4번에 지연 3초, 웹훅은 전달 3번에 저장 1번입니다.", true);
    return out;
  },
};
