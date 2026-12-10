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

type St = "idle" | "now" | "ok" | "fail";
const STEPS = [
  "1 수신",
  "2 시각 확인",
  "3 서명 검증",
  "4 이력 + outbox",
  "5 응답",
];
const BX = [78, 198, 318, 438, 558];
const CX = BX.map(x => x + 54);
const SRC = 38;
const RY = 84;
const CLS: Record<St, string> = {
  idle: "soft",
  now: "cmp",
  ok: "box",
  fail: "off",
};
const HEADERS = ["webhook-id", "webhook-timestamp", "webhook-signature"];
const SLOT_P = { x: 270, y: 202 };
const SLOT_O = { x: 475, y: 202 };

type Chip = { x: number; y: number; cls?: string };
type Reply = { x: number; y: number };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const prog = (n: number, cur: St = "now"): St[] =>
  CX.map((_, i) => (i < n ? "ok" : i === n ? cur : "idle"));
const stFor = (x: number): St[] =>
  CX.map(c => (c < x - 10 ? "ok" : Math.abs(c - x) <= 10 ? "now" : "idle"));

const chipSvg = (c: Chip) =>
  rect(c.x - 28, c.y - 9, 56, 18, "panel", 9) +
  rect(c.x - 28, c.y - 9, 56, 18, c.cls ?? "cmp", 9) +
  text(c.x, c.y + 4, "evt_123", "mono sm hot");
const replySvg = (r: Reply) =>
  circle(r.x, r.y, 5, "bluebox") + text(r.x, r.y + 17, "200", "sm b blue");

function draw(
  st: St[],
  extra = "",
  chips: Chip[] = [],
  replies: Reply[] = []
): string {
  let g =
    rect(8, 22, 60, 36, "box", 6) +
    text(SRC, 45, "결제사", "b") +
    line(30, RY, 666, RY, "wire faint") +
    line(SRC, 58, SRC, RY, "wire faint");
  STEPS.forEach((s, i) => {
    g += rect(BX[i], 22, 108, 36, CLS[st[i]], 6);
    g += text(
      CX[i],
      45,
      s,
      "b" + (st[i] === "now" ? " hot" : st[i] === "idle" ? " mut" : "")
    );
    g += line(CX[i], 58, CX[i], RY, "wire faint");
    if (i < 4) g += arrow(BX[i] + 109, 40, BX[i + 1] - 2, 40, "wire");
  });
  g += arrow(69, 40, BX[0] - 2, 40, "wire");
  return (
    g + extra + chips.map(chipSvg).join("") + replies.map(replySvg).join("")
  );
}

const pills = (f: number) =>
  HEADERS.map((name, k) => {
    const p = clamp(f * 1.5 - k * 0.25);
    if (p <= 0) return "";
    const x = lerp(CX[0], 130 + k * 180, p);
    const y = lerp(RY + 10, 140, p);
    return (
      rect(x - 66, y - 11, 132, 22, "box", 11) + text(x, y + 4, name, "mono sm")
    );
  }).join("");

function clock(now: number): string {
  const out = Math.abs(now - 300) > 90;
  return (
    line(100, 176, 600, 176, "wire") +
    rect(now - 90, 150, 180, 52, "cmp", 6) +
    line(now, 150, now, 202, "wire hot") +
    text(now, 144, "지금", "b hot") +
    text(now, 218, "허용 오차 (예시 300초)", "sm mut") +
    circle(300, 176, 6, out ? "off" : "act") +
    text(300, 242, "webhook-timestamp", "mono sm") +
    (out ? text(300, 258, "400", "sm b hot") : "")
  );
}

const box = (x: number, y: number, w: number, h: number, label: string) =>
  rect(x, y, w, h, "box", 6) + text(x + w / 2, y + h / 2 + 4, label, "b");
const small = (x: number, y: number, w: number, label: string) =>
  rect(x - w / 2, y - 9, w, 18, "box", 9) + text(x, y + 4, label, "mono sm");

function sign(f: number, outF: number, hdrF: number, ok: boolean): string {
  let g =
    box(190, 128, 120, 44, "HMAC-SHA256") +
    small(250, 100, 80, "whsec_ 키") +
    line(250, 109, 250, 128, "wire") +
    box(430, 128, 120, 44, "상수 시간 비교");
  ["id", "timestamp", "본문 원본"].forEach((s, k) => {
    if (f < 1) g += small(lerp(70, 150, f), 112 + k * 32, 76, s);
  });
  if (outF > 0) g += small(lerp(250, 395, outF), 150, 60, "v1,서명");
  if (hdrF > 0) g += small(490, lerp(236, 196, hdrF), 134, "webhook-signature");
  return g + (ok ? text(600, 154, "✓ 일치", "b hot") : "");
}

function tx(p: boolean, o: boolean, committed: boolean, extra = ""): string {
  const row = (s: { x: number; y: number }) =>
    chipSvg({ x: s.x, y: s.y, cls: committed ? "box" : "cmp" });
  return (
    rect(150, 122, 420, 150, "panel", 8) +
    text(162, 142, "트랜잭션", "b", "start") +
    (committed ? text(558, 142, "커밋", "sm b hot", "end") : "") +
    text(SLOT_P.x, 180, "processedEvents", "mono sm mut") +
    rect(190, 188, 160, 28, "box", 6) +
    text(SLOT_O.x, 180, "outbox", "mono sm mut") +
    rect(400, 188, 150, 28, "box", 6) +
    (p ? row(SLOT_P) : "") +
    (o ? row(SLOT_O) : "") +
    extra
  );
}

function lanes(a: number, b: number, extra = ""): string {
  const cut = 230;
  const w = 330 * b;
  return (
    text(20, 154, "큐로 넘김", "sm b", "start") +
    rect(120, 144, 330, 14, "panel", 3) +
    (a > 0 ? rect(120, 144, 60 * a, 14, "bluebox", 3) : "") +
    text(20, 234, "직접 처리", "sm b", "start") +
    rect(120, 224, 330, 14, "panel", 3) +
    (b > 0 ? rect(120, 224, Math.min(w, cut - 120), 14, "bluebox", 3) : "") +
    (w > cut - 120 ? rect(cut, 224, w - (cut - 120), 14, "act", 3) : "") +
    line(cut, 128, cut, 246, "wire hot dash") +
    text(cut, 122, "제한 시간 15~30초", "sm b hot") +
    rect(560, 164, 80, 28, "box", 6) +
    text(600, 183, "큐", "b") +
    extra
  );
}

export const viz: NetViz = {
  title: "웹훅 수신: 시각 확인, 서명 검증, 멱등 처리, 큐 전달",
  label:
    "웹훅 요청이 시각 확인, HMAC 서명 검증, 이력과 outbox 트랜잭션을 거쳐 200 으로 응답하고 재전송은 저장 없이 200 으로 넘어가는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    const out: Scene[] = [];
    let steps: string[] = [];
    const snap = (
      st: St[],
      extra = "",
      chips: Chip[] = [],
      replies: Reply[] = []
    ) => steps.push(draw(st, extra, chips, replies));
    const end = (caption: string) => {
      out.push({ svg: steps[steps.length - 1], steps, stepMs: 50, caption });
      steps = [];
    };
    const rail = (a: number, b: number, n: number, extra = "", cls?: string) =>
      moveAlong(
        [
          [a, RY],
          [b, RY],
        ],
        n,
        x => snap(stFor(x), extra, [{ x, y: RY, cls }])
      );

    rail(SRC, CX[0], 3);
    tween(3, f => snap(prog(0), pills(f), [{ x: CX[0], y: RY }]));
    end("헤더 세 개가 붙은 요청이 도착합니다.");

    rail(SRC, CX[1], 3, clock(320));
    tween(6, f => {
      const now = lerp(320, 560, f);
      const off = Math.abs(now - 300) > 90;
      snap(prog(1, off ? "fail" : "now"), clock(now), [
        { x: CX[1], y: RY, cls: off ? "off" : undefined },
      ]);
    });
    end("예전 요청은 허용 오차를 벗어나 400 입니다.");

    rail(SRC, CX[2], 4);
    const hold = (f: number, o: number, h: number, ok: boolean) =>
      snap(prog(2), sign(f, o, h, ok), [{ x: CX[2], y: RY }]);
    tween(2, f => hold(f, 0, 0, false));
    tween(2, f => hold(1, f, 0, false));
    tween(2, f => hold(1, 1, f, false));
    hold(1, 1, 1, true);
    end("id, timestamp, 본문으로 HMAC 을 계산해 비교합니다.");

    const bad = (to: number, code: string, n: number, prev: string) => {
      moveAlong(
        [
          [SRC, RY],
          [CX[to], RY],
        ],
        n,
        x => snap(stFor(x), prev, [{ x, y: RY }])
      );
      const st = prog(to, "fail");
      st.fill("ok", 0, to);
      const tag =
        prev +
        rect(CX[to] - 24, 98, 48, 22, "off", 6) +
        text(CX[to], 113, code, "sm b hot");
      snap(st, tag, [{ x: CX[to], y: RY, cls: "off" }]);
      moveAlong(
        [
          [CX[to], RY],
          [SRC, RY],
        ],
        2,
        x => snap(st, tag, [{ x, y: RY, cls: "off" }])
      );
      return tag;
    };
    const t1 = bad(1, "400", 3, "");
    bad(2, "401", 4, t1);
    end("시각 초과는 400, 서명 불일치는 401 로 끝납니다.");

    const dx = CX[3];
    moveAlong(
      [
        [SRC, RY],
        [dx, RY],
      ],
      3,
      x =>
        snap(stFor(x), "", [
          { x, y: RY },
          { x: x - 6, y: RY + 20 },
        ])
    );
    const dive = [
      ...moveAlong(
        [
          [dx, RY],
          [SLOT_P.x, SLOT_P.y],
        ],
        2,
        (x, y) => ({ x, y })
      ),
    ];
    const bounce = moveAlong(
      [
        [dx, RY + 20],
        [340, 150],
      ],
      2,
      (x, y) => ({ x, y })
    );
    dive.forEach((a, i) =>
      snap(prog(3), tx(false, false, false), [a, { ...bounce[i], cls: "off" }])
    );
    const x2 =
      text(376, 154, "✕ 중복", "sm b hot", "start") +
      text(270, 262, "동시 2건 → 저장 1건", "sm b");
    snap(prog(3), tx(true, false, false, x2), [{ ...bounce[1], cls: "off" }]);
    moveAlong(
      [
        [340, 150],
        [dx, RY + 20],
      ],
      2,
      (x, y) =>
        snap(prog(3), tx(true, false, false, x2), [{ x, y, cls: "off" }])
    );
    moveAlong(
      [
        [SLOT_P.x, SLOT_P.y],
        [SLOT_O.x, SLOT_O.y],
      ],
      2,
      (x, y) => snap(prog(3), tx(true, false, false, x2), [{ x, y }])
    );
    snap(prog(3), tx(true, true, true, x2));
    moveAlong(
      [
        [SLOT_O.x, SLOT_O.y],
        [dx, RY],
      ],
      2,
      (x, y) => snap(prog(3), tx(true, true, true, x2), [{ x, y }])
    );
    end("동시에 두 번 와도 id 유니크 제약으로 한 건만 저장합니다.");

    const full = tx(true, true, true);
    const lost = text(300, 104, "✕", "b hot");
    moveAlong(
      [
        [dx, RY],
        [CX[4], RY],
      ],
      1,
      x => snap(prog(4), full, [{ x, y: RY }])
    );
    moveAlong(
      [
        [CX[4], RY],
        [300, RY],
      ],
      2,
      x =>
        snap(
          prog(4, "ok"),
          full + (x <= 300 ? lost : ""),
          [{ x: CX[4], y: RY }],
          [{ x, y: RY + 20 }]
        )
    );
    moveAlong(
      [
        [SRC, RY],
        [dx, RY],
      ],
      4,
      x => snap(stFor(x), full + lost, [{ x, y: RY }])
    );
    const dip = moveAlong(
      [
        [dx, RY],
        [SLOT_P.x + 40, 176],
      ],
      2,
      (x, y) => ({ x, y })
    );
    dip.forEach(c => snap(prog(3), full + lost, [c]));
    const again = text(270, 262, "이미 있음", "sm b hot");
    moveAlong(
      [
        [SLOT_P.x + 40, 176],
        [dx, RY],
      ],
      2,
      (x, y) => snap(prog(3), full + again, [{ x, y }])
    );
    moveAlong(
      [
        [dx, RY],
        [CX[4], RY],
      ],
      1,
      x => snap(prog(4), full + again, [{ x, y: RY }])
    );
    moveAlong(
      [
        [CX[4], RY + 20],
        [SRC, RY + 20],
      ],
      4,
      x =>
        snap(
          prog(4, "ok"),
          full + again,
          [{ x: CX[4], y: RY }],
          [{ x, y: RY + 20 }]
        )
    );
    end("응답이 끊겨 다시 와도 저장 없이 200 을 돌려줍니다.");

    const all = prog(5);
    const rail2: [number, number][] = [
      [SRC, RY],
      [CX[0], RY],
    ];
    tween(2, f => snap(all, lanes(f, 0)));
    moveAlong(
      [
        [180, 151],
        [180, 178],
        [560, 178],
      ],
      2,
      (x, y) => snap(all, lanes(1, 0), [{ x, y }])
    );
    moveAlong(
      [
        [560, 178],
        [560, RY + 20],
        [SRC, RY + 20],
      ],
      4,
      (x, y) => snap(all, lanes(1, 0), [], [{ x, y }])
    );
    tween(4, f => snap(all, lanes(1, f)));
    moveAlong(rail2, 5, (x, y) =>
      snap(
        all,
        lanes(1, 1) +
          text(300, 256, "✕ 시간 초과", "sm b hot") +
          text(120, 108, "재전송", "sm b hot"),
        [{ x, y }]
      )
    );
    end("큐로 넘기면 빨리 200, 오래 걸리면 시간 초과로 재전송됩니다.");
    return out;
  },
};
