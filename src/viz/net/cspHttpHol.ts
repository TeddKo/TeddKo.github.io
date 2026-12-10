import { line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { anim, chip, cross, lerp, prog } from "./cspKit.ts";

const X0 = 555;
const X1 = 125;
const XS = 360;
const LY = [78, 116, 154];

const base = (head: string, ys: number[]) =>
  text(340, 38, head, "h") +
  rect(100, 46, 480, 140, "panel", 8) +
  ys.map(y => line(104, y, 576, y, "wire faint")).join("") +
  rect(10, 66, 76, 100, "box", 8) +
  text(48, 120, "클라이언트", "b") +
  rect(594, 66, 76, 100, "box", 8) +
  text(632, 120, "서버", "b");

/** 서버에서 응답이 만들어지는 중인 칩: 위 막대가 f 만큼 찬다. */
const building = (x: number, y: number, l: string, f: number) =>
  rect(x - 15, y - 18, 30, 4, "panel", 2) +
  rect(x - 15, y - 18, 30 * f, 4, "act", 2) +
  chip(x, y, l, "box", 30);

const stall = (t: number) =>
  t < 0.35
    ? lerp(X0, XS, t / 0.35)
    : t < 0.65
      ? XS
      : lerp(XS, X1, prog(t, 0.65, 0.35));

const lost = (t: number) => t >= 0.35 && t < 0.65;

export const viz: NetViz = {
  title: "HTTP/1.1, HTTP/2, HTTP/3 은 지연이 번지는 범위가 다르다",
  label:
    "HTTP/1.1 은 응답이 순서대로, HTTP/2 는 스트림 다중화지만 TCP 패킷 유실에 모두 멈추고, HTTP/3 은 유실된 스트림만 늦어지는 과정",
  W: 680,
  H: 214,
  scenes(): Scene[] {
    return [
      anim(
        14,
        t => {
          const y = 116;
          const ax = lerp(480, X1, prog(t, 0.4, 0.6));
          const wait = t < 0.4;
          return (
            base("HTTP/1.1 · TCP 연결 1개", [y]) +
            (wait
              ? building(ax, y, "A", prog(t, 0, 0.4))
              : chip(ax, y, "A", "cmp", 30)) +
            chip(ax + 36, y, "B", wait ? "off" : "cmp", 30) +
            chip(ax + 72, y, "C", wait ? "off" : "cmp", 30)
          );
        },
        "느린 A 응답 뒤로 B, C 가 줄을 서고, 응답은 요청 순서대로 도착합니다.",
        90
      ),
      anim(
        14,
        t => {
          const ax = lerp(X0, X1, prog(t, 0.35, 0.5));
          const bx = lerp(X0, X1, prog(t, 0, 0.5));
          return (
            base("HTTP/2 · TCP 연결 1개", LY) +
            (t < 0.35
              ? building(X0, LY[0], "A", prog(t, 0, 0.35))
              : chip(ax, LY[0], "A", "cmp", 30)) +
            chip(bx, LY[1], "B", "cmp", 30) +
            chip(bx, LY[2], "C", "cmp", 30)
          );
        },
        "B 와 C 는 A 를 기다리지 않고 한 연결의 스트림으로 먼저 도착합니다.",
        90
      ),
      anim(
        14,
        t => {
          const x = stall(t);
          const cls = lost(t) ? "off" : "cmp";
          return (
            base("HTTP/2 · TCP 연결 1개", LY) +
            (t >= 0.25 && t < 0.65
              ? line(340, 62, 340, 94, "wire hot") +
                cross(340, 78, 6) +
                text(340, 204, "패킷 유실", "sm b hot")
              : "") +
            LY.map((y, i) => chip(x, y, "ABC"[i], cls, 30)).join("")
          );
        },
        "A 의 패킷 하나가 유실되면 같은 TCP 바이트 스트림 위의 B, C 도 재전송을 기다리며 멈춥니다.",
        90
      ),
      anim(
        14,
        t => {
          const x = stall(t);
          const bx = lerp(X0, X1, prog(t, 0, 0.7));
          return (
            base("HTTP/3 · QUIC 연결 1개", LY) +
            (t >= 0.25 && t < 0.65
              ? line(340, 62, 340, 94, "wire hot") +
                cross(340, 78, 6) +
                text(340, 204, "패킷 유실", "sm b hot")
              : "") +
            chip(x, LY[0], "A", lost(t) ? "off" : "cmp", 30) +
            chip(bx, LY[1], "B", "cmp", 30) +
            chip(bx, LY[2], "C", "cmp", 30)
          );
        },
        "HTTP/3 은 유실된 A 스트림만 멈추고 B, C 는 그대로 도착합니다.",
        90
      ),
    ];
  },
};
