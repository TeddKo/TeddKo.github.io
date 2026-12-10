import { line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { anim, chip, cross, flying, lerp, prog } from "./cspKit.ts";

const YC = 100;
const XA = 120;
const XB = 560;

const ends = (y: number, hl = false) =>
  rect(14, y - 22, 60, 44, hl ? "cmp" : "box", 8) +
  text(44, y + 4, "앱", "b") +
  rect(606, y - 22, 60, 44, "box", 8) +
  text(636, y + 4, "서버", "b");

const dx = (p: number, dir: 1 | -1) =>
  dir > 0 ? lerp(XA, XB, p) : lerp(XB, XA, p);

/** 연결 전 HTTP 요청과 응답, 이어서 채널이 양방향으로 바뀐다. */
function open(
  t: number,
  head: string,
  req: [string, string],
  res: [string, string],
  lanes: boolean,
  pre = ""
): string {
  const s = t;
  if (pre) t = (t - 0.2) / 0.8;
  const up = t >= 0.7;
  let g = text(340, 34, up ? "WebSocket" : head, up ? "h hot" : "h");
  if (lanes)
    g +=
      line(80, YC - 40, 600, YC - 40, "wire faint") +
      line(80, YC + 40, 600, YC + 40, "wire faint");
  g += up ? line(80, YC, 600, YC, "wire hot") : line(80, YC, 600, YC, "wire");
  if (pre && flying(s, 0, 0.2))
    g += chip(dx(prog(s, 0, 0.2), -1), YC - 26, pre, "bluebox", 66);
  if (lanes && up) {
    g += chip(lerp(XA, XB, prog(t, 0.7, 0.3)), YC - 40, "요청", "box", 34);
    g += chip(lerp(XB, XA, prog(t, 0.7, 0.3)), YC + 40, "응답", "box", 34);
  }
  if (up) {
    const u = prog(t, 0.7, 0.3);
    g +=
      chip(lerp(XA, XB, u), YC - 10, "", "act", 14) +
      chip(lerp(XB, XA, u), YC + 10, "", "bluebox", 14);
  }
  if (flying(t, 0, 0.3)) {
    const x = dx(prog(t, 0, 0.3), 1);
    g +=
      chip(x, YC, req[0], "bluebox", 66) +
      chip(x + 50, YC - 26, req[1], "bluebox", req[1].length > 4 ? 70 : 44);
  }
  if (flying(t, 0.35, 0.3)) {
    const x = dx(prog(t, 0.35, 0.3), -1);
    g +=
      chip(x, YC, res[0], "act", 44) + chip(x + 46, YC - 26, res[1], "act", 60);
  }
  return g + ends(YC, up);
}

type Fl = [number, number, 1 | -1, string, string, number];
const FR: Fl[] = [
  [0, 0.25, 1, "메시지", "act", 46],
  [0.15, 0.25, -1, "메시지", "act", 46],
  [0.35, 0.25, 1, "메시지", "act", 46],
  [0.55, 0.22, 1, "ping", "bluebox", 38],
  [0.75, 0.22, -1, "pong", "bluebox", 38],
];

function frames(t: number): string {
  let g =
    line(80, YC - 16, 600, YC - 16, "wire hot") +
    line(80, YC + 16, 600, YC + 16, "wire hot");
  FR.forEach(([a, d, dir, l, cls, w], i) => {
    if (!flying(t, a, d, i === FR.length - 1)) return;
    g += chip(dx(prog(t, a, d), dir), YC + dir * -16, l, cls, w);
  });
  return g + ends(YC, true);
}

const PINGS = [0.05, 0.35, 0.65];

/** 위 행은 조용한 연결이 끊기고, 아래 행은 ping 이 타이머를 되돌려 유지된다. */
function idle(t: number): string {
  const resets = PINGS.flatMap(s => [s + 0.1, s + 0.3]).filter(r => r <= t);
  let g = "";
  [52, 162].forEach((y, i) => {
    const ping = i === 1;
    const fill = Math.min(1, (t - (ping ? Math.max(0, ...resets) : 0)) / 0.8);
    const cut = !ping && fill >= 1;
    g += text(340, y - 30, ping ? "ping 있음" : "ping 없음", "h");
    g += cut ? line(80, y, 600, y, "wire dash") : line(80, y, 600, y, "wire");
    if (ping)
      PINGS.forEach(s => {
        if (flying(t, s, 0.2))
          g += chip(lerp(XA, XB, prog(t, s, 0.2)), y, "ping", "bluebox", 38);
        if (flying(t, s + 0.2, 0.2))
          g += chip(
            lerp(XB, XA, prog(t, s + 0.2, 0.2)),
            y + 12,
            "pong",
            "bluebox",
            38
          );
      });
    g +=
      rect(275, y - 16, 110, 32, "box", 6) +
      text(330, y + 4, "NAT·통신사 장비", "sm b") +
      rect(285, y + 22, 90, 8, "panel", 3) +
      rect(285, y + 22, 90 * fill, 8, cut ? "act" : "bluebox", 3) +
      text(330, y + 46, "조용한 시간", "sm mut");
    if (cut) g += cross(240, y, 9);
    g += ends(y);
  });
  return g;
}

/** 끊긴 연결에 재시도 간격을 늘려 가며 붙고, 마지막 id 다음 메시지부터 이어받는다. */
function reconnect(t: number): string {
  const ok = t >= 0.55;
  let g = line(80, YC, 600, YC, ok ? "wire hot" : "wire dash");
  if (!ok) g += cross(330, YC, 9);
  [
    [0.02, 0.1],
    [0.2, 0.1],
  ].forEach(([a, d]) => {
    if (flying(t, a, d)) {
      const p = prog(t, a, d);
      g += chip(
        lerp(XA, 330, 1 - Math.abs(2 * p - 1)),
        YC,
        "재연결",
        "bluebox",
        50
      );
    }
  });
  if (flying(t, 0.45, 0.2))
    g += chip(dx(prog(t, 0.45, 0.2), 1), YC, "재연결", "bluebox", 50);
  if (flying(t, 0.68, 0.14))
    g += chip(dx(prog(t, 0.68, 0.14), 1), YC, "42", "bluebox", 34);
  if (flying(t, 0.8, 0.14))
    g += chip(dx(prog(t, 0.8, 0.14), -1), YC - 14, "43", "act", 34);
  if (flying(t, 0.86, 0.14, true))
    g += chip(dx(prog(t, 0.86, 0.14), -1), YC + 14, "44", "act", 34);
  [
    [0.12, 0.2],
    [0.3, 0.45],
  ].forEach(([a, b]) => {
    if (t < a || t >= b) return;
    const wd = 480 * (b - a);
    g +=
      rect(100, YC + 44, wd, 8, "panel", 3) +
      rect(100, YC + 44, wd * prog(t, a, b - a), 8, "bluebox", 3) +
      text(100 + wd / 2, YC + 68, "대기", "sm mut");
  });
  return g + ends(YC, t >= 1);
}

export const viz: NetViz = {
  title: "WebSocket 은 HTTP 로 열고, 연결 관리는 앱이 한다",
  label:
    "GET Upgrade 요청과 101 응답, HTTP/2 의 확장 CONNECT, 이어지는 프레임과 ping/pong, 오래 조용한 연결이 끊기는 과정과 재연결·이어받기",
  W: 680,
  H: 224,
  scenes(): Scene[] {
    return [
      anim(
        18,
        t => open(t, "HTTP/1.1", ["Upgrade", "Key"], ["101", "Accept"], false),
        "Upgrade 요청에 서버가 101 로 답하면 같은 TCP 연결이 WebSocket 채널로 바뀝니다.",
        60
      ),
      anim(
        20,
        t =>
          open(
            t,
            "HTTP/2",
            ["CONNECT", "websocket"],
            ["2xx", "응답"],
            true,
            "SETTINGS"
          ),
        "SETTINGS 로 알린 뒤 확장 CONNECT 와 2xx 응답으로 스트림 하나가 WebSocket 이 됩니다.",
        60
      ),
      anim(
        14,
        frames,
        "열린 채널에서는 양쪽이 아무 때나 메시지 프레임을 보내고, ping 에는 pong 으로 답합니다.",
        70
      ),
      anim(
        16,
        idle,
        "오래 조용한 연결은 중간 장비가 끊고, ping 이 오가는 연결은 유지됩니다.",
        60
      ),
      anim(
        22,
        reconnect,
        "끊기면 대기 간격을 늘려 가며 다시 붙고, 마지막으로 받은 메시지(예: 42) 다음부터 이어받습니다.",
        55
      ),
    ];
  },
};
