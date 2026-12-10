import {
  arrow,
  circle,
  line,
  lerp,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

const LX = 80;
const RX = 600;
const STEP = 100;

const seg = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));
const frames = (n: number, draw: (t: number) => string) =>
  Array.from({ length: n }, (_, k) => draw((k + 1) / n));

const scene = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEP,
  caption,
});

const note = (s: string) => text(340, 252, s, "b hot");

function endpoints(l: string, r: string, hlLeft = false): string {
  return (
    rect(20, 16, 120, 32, hlLeft ? "cmp" : "box", 6) +
    text(LX, 37, l, "b") +
    rect(540, 16, 120, 32, "box", 6) +
    text(RX, 37, r, "b") +
    line(LX, 50, LX, 222, "wire faint dash") +
    line(RX, 50, RX, 222, "wire faint dash")
  );
}

/** N+1: 글 목록 쿼리 하나 뒤에 글마다 작성자 쿼리가 따로 DB 로 날아간다. */
const NPLUS1 = [
  "SELECT * FROM posts  (글 목록 1번)",
  "SELECT * FROM users WHERE id = 1",
  "SELECT * FROM users WHERE id = 2",
  "SELECT * FROM users WHERE id = 3",
];

function nPlusOne(t: number): string {
  let g = endpoints("GraphQL 리졸버", "DB");
  let landed = 0;
  NPLUS1.forEach((msg, i) => {
    const y = 74 + i * 38;
    const p = seg(t, i * 0.15, i * 0.15 + 0.5);
    if (p <= 0) return;
    if (p >= 1) landed++;
    g +=
      arrow(LX + 8, y, RX - 8, y, i ? "wire hot" : "wire") +
      text(340, y - 7, msg, "mono sm") +
      circle(lerp(LX + 14, RX - 14, p), y, 5, i ? "act" : "bluebox");
  });
  return g + note("쿼리 " + landed + "개 (글 3개 예시)");
}

/** DataLoader: 키 1, 2, 3 이 모이고(DB 호출 없음) IN 쿼리 하나로 나간다. */
function dataLoader(t: number): string {
  const gather = seg(t, 0, 0.45);
  const sent = seg(t, 0.6, 1);
  let g = endpoints("GraphQL 리졸버", "DB");
  g +=
    arrow(LX + 8, 74, RX - 8, 74, "wire") +
    text(340, 67, "SELECT * FROM posts  (글 목록 1번)", "mono sm") +
    circle(RX - 14, 74, 5, "bluebox");
  const hit = t > 0.45 && t < 0.62;
  g +=
    text(250, 104, "DataLoader", "sm mut") +
    rect(200, 112, 100, 80, hit ? "cmp" : "panel", 8);
  [1, 2, 3].forEach((id, i) => {
    if (sent > 0) return;
    const y = 128 + i * 24;
    g +=
      circle(
        lerp(LX + 22, 250, gather),
        lerp(122 + i * 30, y, gather),
        9,
        "box"
      ) +
      text(
        lerp(LX + 22, 250, gather),
        lerp(122 + i * 30, y, gather) + 4,
        id,
        "sm b"
      );
  });
  if (sent > 0)
    g +=
      arrow(304, 152, RX - 8, 152, "wire hot") +
      text(450, 145, "SELECT … WHERE id IN (1, 2, 3)", "mono sm");
  if (sent > 0) g += rect(lerp(310, RX - 50, sent), 146, 40, 12, "act", 6);
  return g + note("쿼리 " + (sent >= 1 ? 2 : 1) + "개");
}

/** 수요 제어: 한도 검사에서 깊은 질의는 되돌아가고, persisted query 는 해시로 줄어 통과한다. */
function demand(t: number): string {
  const ys = [76, 140, 204];
  let g =
    text(70, 20, "클라이언트", "b") +
    text(RX - 10, 20, "서버", "b") +
    rect(20, 28, 100, 200, "panel", 8) +
    rect(540, 28, 100, 200, "panel", 8);
  ys.forEach(y => (g += line(120, y, 540, y, "wire faint")));
  ["일반 질의", "깊고 넓은 질의", "persisted query"].forEach(
    (s, i) => (g += text(132, ys[i] - 12, s, "sm mut", "start"))
  );
  const p = [0, 1, 2].map(i => seg(t, i * 0.1, i * 0.1 + 0.8));
  const bounce = p[1] > 0.5 && p[1] < 0.85;
  g +=
    rect(330, 28, 16, 190, bounce ? "cmp" : "box", 4) +
    text(338, 20, "한도 검사", "sm b hot");
  g += circle(lerp(130, 525, p[0]), ys[0], 5, "bluebox");
  const x1 =
    p[1] < 0.6
      ? lerp(130, 314, p[1] / 0.6)
      : lerp(314, 230, (p[1] - 0.6) / 0.4);
  g += circle(x1, ys[1], 9, p[1] >= 1 ? "off" : "act");
  const x2 = lerp(140, 525, p[2]);
  const w = lerp(80, 14, seg(p[2], 0, 0.4));
  g +=
    rect(x2 - w / 2, ys[2] - 7, w, 14, "bluebox", 3) +
    text(x2, ys[2] + 26, p[2] < 0.4 ? "질의 본문" : "해시", "sm b hot");
  return g;
}

/** 파싱 실패는 400, 검증 실패는 422 로 돌아오고 둘 다 data 가 없다. */
function statusCodes(t: number): string {
  let g =
    endpoints("클라이언트", "서버") +
    text(340, 20, "application/graphql-response+json", "mono sm hot");
  [
    ["문법 오류 질의", "400"],
    ["검증 실패 질의", "422"],
  ].forEach(([label, code], i) => {
    const y = 100 + i * 70;
    const a = i * 0.2;
    const req = seg(t, a, a + 0.4);
    const res = seg(t, a + 0.4, a + 0.8);
    g += text(150, y - 16, label, "sm mut", "start");
    g += line(LX + 8, y, RX - 8, y, "wire faint");
    if (res === 0) g += circle(lerp(LX + 14, RX - 14, req), y, 6, "act");
    else {
      const x = lerp(RX - 40, LX + 90, res);
      g +=
        rect(x - 22, y - 10, 44, 20, "act", 5) + text(x, y + 4, code, "b inv");
      if (res >= 1) g += text(x + 36, y + 4, "data 없음", "sm mut", "start");
    }
  });
  return g;
}

/** 일부 필드만 실패하면 200 번대에 data 와 errors 가 함께 오고 클라이언트가 errors 를 확인한다. */
function partial(t: number): string {
  const y = 120;
  const req = seg(t, 0, 0.4);
  const res = seg(t, 0.4, 0.85);
  const check = t > 0.88;
  let g = endpoints("클라이언트", "서버", check);
  g += text(150, y - 26, "일부 필드 실패 질의", "sm mut", "start");
  g += line(LX + 8, y, RX - 8, y, "wire faint");
  if (res === 0) g += circle(lerp(LX + 14, RX - 14, req), y, 6, "act");
  else {
    const left = lerp(440, 215, res) - 81;
    g +=
      rect(left, y - 10, 44, 20, "box", 5) +
      text(left + 22, y + 4, "200", "b") +
      rect(left + 48, y - 10, 52, 20, "bluebox", 5) +
      text(left + 74, y + 4, "data", "b inv") +
      rect(left + 104, y - 10, 58, 20, "act", 5) +
      text(left + 133, y + 4, "errors", "b inv");
  }
  if (check) g += text(340, 190, "본문 errors 확인", "b hot");
  return g;
}

export const viz: NetViz = {
  title: "GraphQL 의 N+1, 수요 제어, 오류와 HTTP 상태 코드",
  label:
    "글 목록 질의가 N+1 쿼리로 나가는 과정과 DataLoader 배칭, 질의 수요 제어, GraphQL over HTTP 의 400, 422, 200 번대 응답 규칙",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      scene(
        frames(10, nPlusOne),
        "글 목록 쿼리 1번 뒤 글마다 작성자 쿼리가 나가 N+1 이 됩니다."
      ),
      scene(
        frames(10, dataLoader),
        "DataLoader 는 리졸버들이 요청한 키를 모아 한 번에 DB 에 묻습니다."
      ),
      scene(
        frames(12, demand),
        "깊고 넓은 질의는 한도 검사에서 막히고 persisted query 는 해시만 보냅니다."
      ),
      scene(
        frames(12, statusCodes),
        "파싱 실패는 400, 검증 실패는 422 이고 둘 다 data 가 없습니다."
      ),
      scene(
        frames(12, partial),
        "일부 필드만 실패해도 200 번대 응답에 data 와 errors 가 함께 옵니다."
      ),
    ];
  },
};
