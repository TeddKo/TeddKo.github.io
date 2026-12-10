import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

const Y1 = 104;
const Y2 = 160;
const A = 120;
const B = 560;
const SM = 70;

type Note = { c?: string; s?: string };

/** 클라이언트·서버 박스와 요청(위)·응답(아래) 길. note 는 박스 안 이름표. */
function stage(
  head: string,
  over: string,
  n: Note = {},
  cls: { c?: string; s?: string } = {}
): string {
  return (
    text(340, 22, head, "h") +
    rect(20, 78, 90, 110, cls.c ?? "box", 8) +
    text(65, 98, "클라이언트", "b") +
    (n.c ?? "") +
    rect(570, 78, 90, 110, cls.s ?? "box", 8) +
    text(615, 98, "서버", "b") +
    (n.s ?? "") +
    arrow(A, Y1, B, Y1, "wire faint") +
    arrow(B, Y2, A, Y2, "wire faint") +
    over
  );
}

const chip = (x: number, y: number, w: number, s: string, cls = "cmp") =>
  rect(x - w / 2, y - 13, w, 26, cls, 6) + text(x, y + 4, s, "mono sm");

const tag = (
  x: number,
  y: number,
  s: string,
  cls = "sm",
  anchor: "start" | "middle" = "middle"
) => text(x, y, s, cls, anchor);

/** Envelope: 겉 테두리 안에 칸(Header·Body·Fault)이 나란히 들어간다. */
function envelope(
  x: number,
  y: number,
  parts: [string, number][],
  cls = "cmp"
) {
  const w = parts.reduce((a, p) => a + p[1] + 6, 6);
  let g =
    rect(x - w / 2, y - 25, w, 50, cls, 6) +
    text(x, y - 12, "Envelope", "sm b hot");
  let px = x - w / 2 + 6;
  for (const [s, pw] of parts) {
    g += rect(px, y - 5, pw, 24, "box", 4) + text(px + pw / 2, y + 11, s, "sm");
    px += pw + 6;
  }
  return g;
}

const frames = (n: number, from: number, to: number) =>
  Array.from({ length: n }, (_, i) => from + ((to - from) * (i + 1)) / n);

const SOAP_REQ: [string, number][] = [
  ["Header", 60],
  ["Body", 60],
];

function soapSend(): Scene {
  const steps = [
    ...frames(8, 190, 470).map(x => stage("SOAP", envelope(x, Y1, SOAP_REQ))),
    stage("SOAP", envelope(470, Y1, SOAP_REQ), {}, { s: "cmp" }),
  ];
  return {
    svg: steps[steps.length - 1],
    steps,
    stepMs: SM,
    caption: "SOAP 는 Header 와 Body 를 Envelope 로 감싸 보냅니다.",
  };
}

function soapFault(): Scene {
  const head = "SOAP 오류";
  const fault: [string, number][] = [["Body: Fault", 100]];
  const sd: [number, number][] = [
    [190, 192],
    [190, 218],
    [300, 218],
  ];
  const rv: [number, number][] = [
    [190, 192],
    [190, 250],
    [540, 250],
    [615, 172],
  ];
  const labels =
    tag(24, 222, "Sender", "sm b", "start") +
    tag(24, 254, "Receiver", "sm b", "start");
  const steps = [
    ...frames(3, 190, 470).map(x => stage(head, envelope(x, Y1, SOAP_REQ))),
    ...frames(4, 470, 190).map(x =>
      stage(head, envelope(x, Y2, fault, "box"), {}, { s: "cmp" })
    ),
  ];
  const base = (extra: string) =>
    stage(head, envelope(190, Y2, fault, "box") + labels + extra);
  const sdN = 3;
  const rvN = 5;
  for (let f = 1; f <= rvN; f++) {
    const dot = (p: [number, number][], n: number, cls: string) =>
      moveAlong(p, n, (x, y) => circle(x, y, 7, cls))[Math.min(f, n) - 1];
    steps.push(base(dot(sd, sdN, "act") + dot(rv, rvN, "bluebox")));
  }
  const done =
    circle(300, 218, 7, "act") +
    tag(314, 222, "✕ 그대로 재전송", "sm hot b", "start") +
    circle(615, 172, 7, "bluebox") +
    tag(330, 254, "나중에 성공할 수 있음", "sm mut", "start");
  steps[steps.length - 1] = base(done);
  return {
    svg: steps[steps.length - 1],
    steps,
    stepMs: SM,
    caption:
      "Sender 는 그대로 재전송이 막히고, Receiver 는 나중에 다시 보냅니다.",
  };
}

function etag(): Scene {
  const head = "REST · ETag";
  const cache = (cls: string, s: string) =>
    rect(28, 128, 74, 26, cls, 6) + text(65, 145, s, "sm");
  const rq = (x: number, ss = "box") =>
    stage(
      head,
      chip(x, Y1, 176, 'If-None-Match: "v42"'),
      { c: cache("box", "v42 캐시") },
      { s: ss }
    );
  const steps = [
    ...frames(4, 210, 470).map(x => rq(x)),
    rq(470, "cmp"),
    ...frames(4, 470, 210).map(x =>
      stage(
        head,
        chip(x, Y2, 124, "304 · 본문 없음", "box"),
        { c: cache("box", "v42 캐시") },
        { s: "cmp" }
      )
    ),
    stage(
      head,
      chip(210, Y2, 124, "304 · 본문 없음", "box"),
      { c: cache("cmp", "v42 사용") },
      { s: "cmp" }
    ),
  ];
  return {
    svg: steps[steps.length - 1],
    steps,
    stepMs: SM,
    caption: "ETag 를 들고 가 묻고, 바뀌지 않았으면 본문 없는 304 만 옵니다.",
  };
}

const LV = [
  ["0단계", "엔드포인트 하나"],
  ["1단계", "자원별 URL"],
  ["2단계", "메서드·상태 코드"],
  ["3단계", "HATEOAS 링크"],
];
const BX = [150, 270, 390, 510];
const BASE = 232;
const top = (i: number) => BASE - 30 - i * 40;

function maturity(): Scene {
  const draw = (x: number, y: number, back: boolean) => {
    let g = text(340, 22, "Richardson 성숙도 모델", "h");
    LV.forEach(([lv, sub], i) => {
      const reached = x >= BX[i] - 4;
      const cls =
        i === 3
          ? back
            ? "off"
            : reached
              ? "cmp"
              : "panel"
          : reached
            ? "cmp"
            : "panel";
      g +=
        rect(BX[i] - 50, top(i), 100, BASE - top(i), cls, 6) +
        text(BX[i], BASE + 18, lv, "b") +
        text(BX[i], BASE + 34, sub, "sm mut");
    });
    if (back) g += text(BX[2], top(2) - 30, "대부분의 REST API", "sm b hot");
    return g + circle(x, y, 7, "act");
  };
  const tops: [number, number][] = BX.map((x, i) => [x, top(i) - 14]);
  const steps = [
    ...moveAlong(tops, 9, (x, y) => draw(x, y, false)),
    ...moveAlong([tops[3], tops[2]], 2, (x, y) => draw(x, y, true)),
  ];
  return {
    svg: steps[steps.length - 1],
    steps,
    stepMs: SM,
    caption: "REST 성숙도는 네 단계이고 대부분 2단계입니다.",
  };
}

function rpcCall(): Scene {
  const head = "JSON-RPC 2.0";
  const pend = (s: string, cls = "sm mut") => tag(65, 140, s, cls);
  const req = (x: number, n: Note, c?: string) =>
    stage(head, chip(x, Y1, 196, "subtract [42, 23] · id 1"), n, { s: c });
  const steps = [
    ...frames(4, 215, 460).map(x => req(x, { c: pend("id 1 대기") })),
    req(
      460,
      { c: pend("id 1 대기"), s: tag(615, 140, "42 − 23", "mono sm b hot") },
      "cmp"
    ),
    ...frames(4, 460, 215).map(x =>
      stage(
        head,
        chip(x, Y2, 136, "result 19 · id 1", "box"),
        { c: pend("id 1 대기") },
        { s: "cmp" }
      )
    ),
    stage(
      head,
      chip(215, Y2, 136, "result 19 · id 1", "box"),
      { c: pend("id 1 = 19", "sm b hot") },
      { c: "cmp" }
    ),
  ];
  return {
    svg: steps[steps.length - 1],
    steps,
    stepMs: SM,
    caption: "요청의 id 와 같은 id 의 응답에 result 가 담겨 옵니다.",
  };
}

function rpcEdge(): Scene {
  const head = "JSON-RPC 2.0";
  const none = tag(340, Y2 + 22, "응답 없음", "sm mut");
  const steps = [
    ...frames(3, 190, 470).map(x =>
      stage(head, chip(x, Y1, 150, "notification · id 없음"))
    ),
    stage(head, none, {}, { s: "cmp" }),
    ...frames(3, 190, 470).map(x =>
      stage(
        head,
        chip(x, Y1, 150, "없는 method · id 2") + none,
        {},
        { s: "cmp" }
      )
    ),
    ...frames(4, 470, 215).map(x =>
      stage(
        head,
        chip(x, Y2, 196, "-32601 Method not found", "box"),
        {},
        { s: "cmp" }
      )
    ),
    stage(
      head,
      chip(215, Y2, 196, "-32601 Method not found", "box"),
      {},
      { c: "cmp", s: "cmp" }
    ),
  ];
  return {
    svg: steps[steps.length - 1],
    steps,
    stepMs: SM,
    caption: "notification 은 무응답, 없는 method 는 -32601 입니다.",
  };
}

export const viz: NetViz = {
  title: "SOAP, REST, JSON-RPC 가 요청과 응답을 주고받는 모양",
  label:
    "SOAP Envelope 와 Fault, REST ETag 304, Richardson 성숙도, JSON-RPC 요청 응답과 notification, 오류 코드를 차례로 보여 주는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [soapSend(), soapFault(), etag(), maturity(), rpcCall(), rpcEdge()];
  },
};
