import { line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { anim, chip, cross, flying, lerp, prog } from "./cspKit.ts";

const XA = 120;
const XB = 560;
const back = (p: number) => lerp(XB, XA, p);
const fwd = (p: number) => lerp(XA, XB, p);

const ends = (y: number) =>
  rect(14, y - 22, 60, 44, "box", 8) +
  text(44, y + 4, "앱", "b") +
  rect(606, y - 22, 60, 44, "box", 8) +
  text(636, y + 4, "서버", "b");

/** 받은 이벤트 칸. n 번째 칸은 arrived[n] 이 true 일 때 채워진다. */
const tray = (ids: number[], arrived: boolean[]) =>
  ids
    .map((id, i) =>
      arrived[i]
        ? chip(26 + i * 28, 140, id, "act", 26)
        : rect(13 + i * 28, 130, 26, 20, "panel", 4)
    )
    .join("");

type Ev = [number, number, string, string, number];

/** 서버에서 앱 쪽으로 나는 칩들. [시작, 길이, 라벨, 색, 폭] */
const evs = (t: number, y: number, list: Ev[]) =>
  list
    .map(([a, d, l, cls, w], i) =>
      flying(t, a, d, i === list.length - 1)
        ? chip(back(prog(t, a, d)), y, l, cls, w)
        : ""
    )
    .join("");

const EV1: Ev[] = [
  [0.3, 0.3, "42", "act", 34],
  [0.5, 0.3, "43", "act", 34],
  [0.7, 0.3, "44", "act", 34],
];
const EV2: Ev[] = [
  [0, 0.3, "43", "act", 34],
  [0.15, 0.3, ":", "off", 24],
  [0.3, 0.3, "44", "act", 34],
  [0.45, 0.3, ":", "off", 24],
  [0.6, 0.3, "45", "act", 34],
];

export const viz: NetViz = {
  title: "SSE 는 응답을 끊지 않고 서버가 계속 내려 준다",
  label:
    "서버가 text/event-stream 으로 이벤트를 내려 주고, 콜론으로 시작하는 keep-alive 주석은 이벤트가 아니며, 연결이 끊기면 클라이언트가 Last-Event-ID 로 이어받고, 클라이언트의 전송은 일반 HTTP 요청으로 하는 과정",
  W: 680,
  H: 210,
  scenes(): Scene[] {
    return [
      anim(
        14,
        t => {
          const y = 100;
          const open = t >= 0.3;
          return (
            (open ? text(340, 62, "text/event-stream", "sm mono hot") : "") +
            line(80, y, 600, y, open ? "wire hot" : "wire") +
            (flying(t, 0, 0.3)
              ? chip(fwd(prog(t, 0, 0.3)), y, "GET", "bluebox", 40)
              : "") +
            evs(t, y, EV1) +
            ends(y)
          );
        },
        "한 번 요청하면 서버가 응답을 끊지 않고 이벤트를 계속 내려 줍니다.",
        90
      ),
      anim(
        14,
        t => {
          const y = 90;
          const p = (a: number) => prog(t, a, 0.3) >= 1;
          const last = Math.max(
            ...EV2.map(e => e[0] + 0.15).filter(m => m <= t),
            0
          );
          const fill = Math.min(1, (t - last) / 0.4);
          return (
            text(340, 40, "text/event-stream", "sm mono hot") +
            line(80, y, 600, y, "wire hot") +
            rect(280, y + 22, 100, 8, "panel", 3) +
            rect(280, y + 22, 100 * fill, 8, "bluebox", 3) +
            text(330, y + 46, "프록시 유휴 시간", "sm mut") +
            evs(t, y, EV2) +
            tray([43, 44, 45], [p(0), p(0.3), p(0.6)]) +
            ends(y)
          );
        },
        "콜론으로 시작하는 줄은 주석이라 이벤트로 쌓이지 않고, 프록시가 보는 유휴 시간만 되돌립니다.",
        90
      ),
      anim(
        22,
        t => {
          const y = 90;
          const cut = t >= 0.3 && t < 0.62;
          const p = (a: number, d: number) => prog(t, a, d) >= 1;
          return (
            line(80, y, 600, y, cut ? "wire dash" : "wire hot") +
            (cut ? cross(340, y, 9) : "") +
            (flying(t, 0, 0.15)
              ? chip(back(prog(t, 0, 0.15)), y, "43", "act", 34)
              : "") +
            (flying(t, 0.12, 0.15)
              ? chip(back(prog(t, 0.12, 0.15)), y - 24, "retry", "bluebox", 46)
              : "") +
            (t >= 0.3 && t < 0.55
              ? rect(285, y + 26, 90, 8, "panel", 3) +
                rect(285, y + 26, 90 * prog(t, 0.3, 0.25), 8, "bluebox", 3) +
                text(330, y + 52, "retry 대기", "sm mut")
              : "") +
            (flying(t, 0.55, 0.2)
              ? chip(
                  fwd(prog(t, 0.55, 0.2)),
                  y,
                  "Last-Event-ID 43",
                  "bluebox",
                  122
                )
              : "") +
            (flying(t, 0.72, 0.15)
              ? chip(back(prog(t, 0.72, 0.15)), y - 14, "44", "act", 34)
              : "") +
            (flying(t, 0.82, 0.18, true)
              ? chip(back(prog(t, 0.82, 0.18)), y + 14, "45", "act", 34)
              : "") +
            tray([43, 44, 45], [p(0, 0.15), p(0.72, 0.15), p(0.82, 0.18)]) +
            ends(y)
          );
        },
        "끊기면 retry 로 정한 간격만큼 기다렸다가 Last-Event-ID 로 마지막 id 를 알려 이어받습니다.",
        80
      ),
      anim(
        14,
        t => {
          const ys = [62, 150];
          return (
            text(340, 34, "text/event-stream", "sm mono hot") +
            line(80, ys[0], 600, ys[0], "wire hot") +
            evs(t, ys[0], [
              [0, 0.35, "43", "act", 34],
              [0.3, 0.35, "44", "act", 34],
              [0.6, 0.35, "45", "act", 34],
            ]) +
            ends(ys[0]) +
            text(340, 122, "HTTP 요청", "sm mono mut") +
            line(80, ys[1], 600, ys[1], "wire") +
            (flying(t, 0.15, 0.3)
              ? chip(fwd(prog(t, 0.15, 0.3)), ys[1], "POST", "bluebox", 44)
              : "") +
            (flying(t, 0.5, 0.3, true)
              ? chip(back(prog(t, 0.5, 0.3)), ys[1], "응답", "box", 40)
              : "") +
            ends(ys[1])
          );
        },
        "서버에서 앱으로는 스트림으로, 앱에서 서버로는 일반 HTTP 요청으로 따로 보냅니다.",
        90
      ),
    ];
  },
};
