import {
  arrow,
  circle,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, anim, chip, cross, flying, lerp, prog } from "./cspKit.ts";

const WIFI: [number, number] = [222, 66];
const CELL: [number, number] = [222, 184];
const SRV: [number, number] = [558, 125];

/** 폰이 와이파이에서 셀룰러로 옮겨 가는 동안 패킷이 서버로 간다. */
function migrate(t: number, quic: boolean): string {
  const mv = prog(t, 0.3, 0.2);
  const py = lerp(66, 184, mv);
  const ip = mv >= 0.5 ? "IP B" : "IP A";
  const cid = mv >= 0.5 ? "ID 8" : "ID 7";
  const wifi = t < 0.3;
  const cell = t >= 0.5;
  const dead = !quic && t >= 0.8;
  let g =
    rect(20, 28, 200, 76, "panel", 8) +
    text(36, 46, "Wi-Fi", "sm mut", "start") +
    rect(20, 146, 200, 76, "panel", 8) +
    text(36, 164, "셀룰러", "sm mut", "start");
  g += arrow(
    WIFI[0],
    WIFI[1],
    SRV[0],
    SRV[1],
    wifi ? "wire hot" : "wire faint"
  );
  g += arrow(
    CELL[0],
    CELL[1],
    SRV[0],
    SRV[1],
    !cell ? "wire faint" : dead ? "wire dash" : "wire hot"
  );
  if (wifi || (cell && !dead)) {
    const a = wifi ? WIFI : CELL;
    for (let i = 0; i < 3; i++) {
      const u = (t * 2.5 + i / 3) % 1;
      g += circle(
        lerp(a[0], SRV[0], u),
        lerp(a[1], SRV[1], u),
        5,
        !quic && cell ? "off" : "act"
      );
    }
  }
  g +=
    rect(560, 100, 100, 50, quic && cell ? "cmp" : "box", 8) +
    text(610, 118, "서버", "b");
  g += quic
    ? chip(610, 140, cell ? "ID 7·8" : "ID 7", "act", 50)
    : chip(610, 140, "IP A", "bluebox", 40);
  if (!quic && t >= 0.6) g += cross(556, 125);
  if (dead) g += text(390, 176, "재연결", "b hot");
  g += rect(112, py - 12, 24, 24, "box", 6) + text(124, py + 4, "앱", "b");
  g += chip(162, py, ip, "bluebox", 38);
  if (quic) g += chip(202, py, cid, "act", 34);
  return g;
}

const X = (p: number, back: boolean) =>
  back ? lerp(540, 140, p) : lerp(140, 540, p);

/** 한 행: 선 위로 칩이 오가는 왕복. 각 비행은 [시작, 라벨, 색, 폭, 방향] 이고 0.25 동안 난다. */
type Fl = [number, string, string, number, 1 | -1];
function rtt(
  t: number,
  y: number,
  title: string,
  fl: Fl[],
  done: boolean,
  tally = ""
): string {
  let g = text(340, y - 32, title, "h") + line(70, y, 610, y, "wire faint");
  fl.forEach(([a, l, cls, w, dir], i) => {
    if (!flying(t, a, 0.25, i === fl.length - 1)) return;
    const x = X(prog(t, a, 0.25), dir < 0);
    g +=
      l === "combo"
        ? chip(x - 24, y, "핸드셰이크", "bluebox", 66) +
          chip(x + 30, y, "GET", "act", 36)
        : chip(x, y, l, cls, w);
  });
  if (done && tally) g += text(340, y + 24, tally, "sm b hot");
  return (
    g +
    rect(14, y - 20, 50, 40, done ? "cmp" : "box", 8) +
    text(39, y + 4, "앱", "b") +
    rect(616, y - 20, 50, 40, "box", 8) +
    text(641, y + 4, "서버", "b")
  );
}

const HS = (a: number, dir: 1 | -1): Fl => [
  a,
  "핸드셰이크",
  "bluebox",
  66,
  dir,
];

/** 0-RTT 패킷이 복제돼 서버에 한 번 더 닿는다. 두 행이 같은 시간표를 쓴다. */
function replay(t: number): string {
  let g = "";
  [
    ["GET", "조회 2번", "cmp"],
    ["POST", "주문 2건", "act"],
  ].forEach(([name, tally, cls2], i) => {
    const y = 60 + i * 110;
    const p = prog(t, 0, 0.4);
    const c = prog(t, 0.213, 0.55);
    const got1 = p >= 1;
    const got2 = c >= 1;
    g += line(70, y, 578, y, "wire faint");
    g +=
      rect(216, y + 34, 80, 22, "box", 6) + text(256, y + 49, "공격자", "sm b");
    if (p > 0 && p < 1) g += chip(lerp(100, 550, p), y, name, "act", 44);
    if (c > 0 && !got2) {
      const [x, yy] = along(
        [
          [340, y],
          [340, y + 45],
          [560, y + 45],
          [560, y],
        ],
        c
      );
      g += chip(x, yy, name, "box", 44);
    }
    g +=
      rect(14, y - 22, 50, 44, "box", 8) +
      text(39, y + 4, "앱", "b") +
      rect(584, y - 30, 82, 60, "box", 8) +
      text(625, y - 14, "서버", "sm b") +
      rect(594, y - 4, 24, 22, got1 ? "cmp" : "panel", 4) +
      rect(630, y - 4, 24, 22, got2 ? cls2 : "panel", 4);
    if (got1) g += text(606, y + 11, 1, "sm b");
    if (got2) g += text(642, y + 11, 2, cls2 === "act" ? "sm b inv" : "sm b");
    if (got2)
      g += text(625, y + 46, tally, cls2 === "act" ? "sm b hot" : "sm mut");
  });
  return g;
}

export const viz: NetViz = {
  title: "TCP 는 네트워크가 바뀌면 끊기고, QUIC 은 이어진다",
  label:
    "TCP 는 출발지 IP 와 포트 등으로 연결을 식별해 와이파이에서 셀룰러로 넘어가면 끊기고, QUIC 은 연결 ID 로 경로가 바뀌어도 이어지며, 0-RTT 에는 반복돼도 되는 요청만 싣는 과정",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    return [
      anim(
        18,
        t => migrate(t, false),
        "Wi-Fi 에서 셀룰러로 넘어가 IP 가 바뀌면 서버는 새 패킷을 기존 TCP 연결로 알아보지 못해 연결이 끊깁니다.",
        80
      ),
      anim(
        18,
        t => migrate(t, true),
        "QUIC 은 연결 ID 로 같은 연결을 알아보기 때문에 IP 가 바뀌어도 이어집니다.",
        80
      ),
      anim(
        16,
        t =>
          rtt(
            t,
            76,
            "첫 연결",
            [
              HS(0, 1),
              HS(0.25, -1),
              [0.5, "GET", "act", 36, 1],
              [0.75, "응답", "box", 40, -1],
            ],
            t >= 1,
            "2 RTT"
          ) +
          rtt(
            t,
            176,
            "재접속 · 0-RTT",
            [
              [0, "combo", "act", 0, 1],
              [0.25, "응답", "box", 40, -1],
            ],
            t >= 0.5,
            "1 RTT"
          ),
        "이전에 접속한 서버에는 첫 패킷에 GET 요청을 같이 실어 보내 왕복 한 번을 아낍니다.",
        80
      ),
      anim(
        18,
        replay,
        "0-RTT 패킷이 복제되면 GET 은 같은 조회가 한 번 더 되지만, POST 는 주문이 두 번 처리됩니다.",
        80
      ),
    ];
  },
};
