import { circle, rect, text, arrow, type NetViz, type Scene } from "./svg.ts";
import { anim, chip, cross, lerp, prog } from "./cspKit.ts";

const LY = [26, 68, 110, 152, 194];
const CY = LY.map(y => y + 17);
const COLS = [
  {
    x: 20,
    labels: ["REST · GraphQL", "HTTP/1.1 · HTTP/2", "TLS 1.3", "TCP", "IP"],
    segs: ["IP", "TCP", "TLS", "HTTP/2", "본문"],
    w: [30, 40, 40, 58, 46],
  },
  {
    x: 360,
    labels: ["REST · GraphQL", "HTTP/3", "QUIC (TLS 1.3 포함)", "UDP", "IP"],
    segs: ["IP", "UDP", "QUIC", "HTTP/3", "본문"],
    w: [30, 40, 46, 58, 46],
  },
];
const FULL = [1, 1, 1, 1, 1];

/** 열 하나: 층 5개(위가 0), p[k] 는 층이 올라오는 정도, dot 은 내려가는 점(0~1), bar 는 붙은 헤더 수. */
function col(ci: number, p: number[], dot: number | null, bar: number): string {
  const c = COLS[ci];
  const dy = dot === null ? -99 : lerp(10, CY[4], dot);
  let g = "";
  for (let k = 4; k >= 0; k--) {
    if (p[k] <= 0) continue;
    const y = LY[k] + (1 - p[k]) * 20;
    const hot = Math.abs(dy - CY[k]) <= 17;
    g += rect(c.x, y, 300, 34, hot ? "cmp" : "box", 6);
    g += text(c.x + 150, y + 21, c.labels[k], "b");
  }
  if (dot !== null) g += circle(c.x + 14, dy, 7, "act");
  const end = c.x + 292;
  let x = end;
  for (let j = 4; j >= 5 - bar; j--) {
    x -= c.w[j];
    g += chip(
      x + c.w[j] / 2,
      250,
      c.segs[j],
      j === 4 ? "act" : "cmp",
      c.w[j] - 2
    );
  }
  return g;
}

const passed = (dot: number) =>
  CY.filter(y => lerp(10, CY[4], dot) >= y).length;

const LANE = [78, 146, 214];
const SEND = [0.02, 0.16, 0.3, 0.44];

/** TCP 와 UDP 레인에 번호 점 4개를 보낸다. 2번은 중간에서 유실된다. */
function lanes(t: number): string {
  let g =
    rect(14, 40, 76, 200, "panel", 8) +
    text(52, 140, "클라이언트", "b") +
    rect(566, 40, 100, 200, "panel", 8) +
    text(616, 54, "서버", "b");
  ["TCP", "UDP", "QUIC · UDP 위"].forEach((name, li) => {
    const y = LANE[li];
    g += text(330, y - 26, name, "h") + arrow(96, y, 558, y, "wire faint");
    for (let i = 0; i < 4; i++) {
      const s = SEND[i];
      const p = prog(t, s, 0.32);
      let arrived = p >= 1;
      if (i === 1) {
        const lost = prog(t, s, 0.32) >= 0.5;
        if (lost) {
          g += cross(330, y);
          arrived = false;
          const r = prog(t, 0.5, 0.32);
          if (li !== 1) {
            if (r > 0 && r < 1) g += chip(lerp(112, 548, r), y, 2, "act", 26);
            arrived = r >= 1;
          }
        } else if (p > 0) g += chip(lerp(112, 548, p), y, 2, "act", 26);
      } else if (p > 0 && p < 1)
        g += chip(lerp(112, 548, p), y, i + 1, "act", 26);
      const cx = 574 + i * 22;
      const missing = i === 1 && li === 1 && t >= 0.7;
      g += rect(
        cx,
        y - 10,
        20,
        20,
        arrived ? "act" : missing ? "off" : "box",
        4
      );
      if (arrived) g += text(cx + 10, y + 4, i + 1, "sm b inv");
    }
  });
  return g;
}

export const viz: NetViz = {
  title: "요청이 층을 내려가며 헤더가 붙고, 전송 방식에 따라 갈린다",
  label:
    "REST 요청이 HTTP, TLS 1.3 또는 QUIC, TCP 또는 UDP, IP 를 차례로 내려가며 헤더가 붙는 과정과, TCP 는 유실된 패킷을 재전송하고 UDP 는 그대로 두는 차이",
  W: 680,
  H: 276,
  scenes(): Scene[] {
    const rise = (t: number) =>
      [0, 1, 2, 3, 4].map(k => prog(t, ((4 - k) / 5) * 0.75, 0.25));
    return [
      anim(
        10,
        t => col(0, rise(t), null, 0) + col(1, rise(t), null, 0),
        "IP 위에 전송, 보안, HTTP, API 스타일이 차례로 쌓입니다.",
        110
      ),
      anim(
        14,
        t => col(0, FULL, t, passed(t)) + col(1, FULL, null, 0),
        "HTTP/1.1 과 HTTP/2 요청은 TLS 1.3 을 거쳐 TCP 위로 내려가며 헤더가 앞에 붙습니다.",
        100
      ),
      anim(
        14,
        t => col(0, FULL, null, 5) + col(1, FULL, t, passed(t)),
        "HTTP/3 요청은 TLS 1.3 을 품은 QUIC 을 거쳐 UDP 위로 내려갑니다.",
        100
      ),
      anim(
        24,
        lanes,
        "TCP 는 유실된 2번을 다시 보내 채우고, UDP 는 비워 두며, UDP 위의 QUIC 은 스스로 재전송합니다.",
        80
      ),
    ];
  },
};
