import { line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, anim, chip, flying, lerp, prog } from "./cspKit.ts";

const XA = 145;
const XB = 535;
const PUSH: [number, number][] = [
  [605, 132],
  [605, 191],
  [75, 191],
  [75, 134],
];

type Fl = [number, number, 1 | -1, number, string, string, number];
const fl = (t: number, list: Fl[]) =>
  list
    .map(([a, d, dir, y, l, cls, w], i) =>
      flying(t, a, d, i === list.length - 1)
        ? chip(
            dir > 0 ? lerp(XA, XB, prog(t, a, d)) : lerp(XB, XA, prog(t, a, d)),
            y,
            l,
            cls,
            w
          )
        : ""
    )
    .join("");

const phone = (on: boolean, state: string) =>
  rect(30, 70, 90, 64, on ? "cmp" : "off", 8) +
  text(75, 94, "앱", "b") +
  text(75, 118, state, "sm mut");

const server = rect(560, 70, 90, 64, "box", 8) + text(605, 106, "서버", "b");

const fcmBox = (label: string, w: number) =>
  rect(340 - w / 2, 177, w, 28, "box", 6) + text(340, 196, label, "sm b");
const fcm = fcmBox("FCM · APNs", 100);

const base = (bat: number, wire: string) =>
  text(75, 40, "배터리", "sm mut") +
  rect(30, 46, 90, 8, "panel", 3) +
  rect(30, 46, 90 * bat, 8, bat < 0.8 ? "act" : "bluebox", 3) +
  line(75, 134, 75, 191, "wire faint") +
  line(75, 191, 605, 191, "wire faint") +
  line(605, 132, 605, 191, "wire faint") +
  line(120, 100, 560, 100, wire);

export const viz: NetViz = {
  title: "앱이 보일 때는 연결을, 백그라운드에서는 푸시를",
  label:
    "앱이 보이는 동안만 WebSocket 이나 SSE 연결을 유지하고, 백그라운드에서는 FCM 이나 APNs 푸시로 깨운 뒤 onMessageReceived 에서 WorkManager 로 동기화하는 과정",
  W: 680,
  H: 220,
  scenes(): Scene[] {
    return [
      anim(
        12,
        t =>
          base(1, "wire hot") +
          fl(t, [
            [0, 0.3, 1, 88, "메시지", "act", 46],
            [0.2, 0.3, -1, 112, "메시지", "act", 46],
            [0.45, 0.3, 1, 88, "메시지", "act", 46],
            [0.65, 0.3, -1, 112, "메시지", "act", 46],
          ]) +
          fcm +
          phone(true, "보임") +
          server,
        "앱이 보이는 동안에는 소켓을 열어 두고 메시지를 주고받습니다.",
        90
      ),
      anim(
        12,
        t =>
          text(340, 40, "소켓 유지", "h") +
          base(1 - 0.7 * t, "wire hot") +
          fl(t, [
            [0, 0.25, 1, 100, "ping", "bluebox", 38],
            [0.25, 0.25, -1, 100, "pong", "bluebox", 38],
            [0.5, 0.25, 1, 100, "ping", "bluebox", 38],
            [0.75, 0.25, -1, 100, "pong", "bluebox", 38],
          ]) +
          fcm +
          phone(false, "백그라운드") +
          server,
        "소켓을 계속 열어 두는 설계에서는 백그라운드에서도 ping 이 오갑니다.",
        90
      ),
      anim(
        20,
        t => {
          const [px, py] = along(PUSH, prog(t, 0, 0.5));
          return (
            text(340, 40, "푸시로 깨움", "h") +
            base(1, t >= 0.55 ? "wire" : "wire dash faint") +
            (t >= 0.5 ? chip(190, 146, "WorkManager", "bluebox", 86) : "") +
            fl(t, [
              [0.55, 0.2, 1, 100, "동기화", "bluebox", 50],
              [0.75, 0.2, -1, 100, "데이터", "box", 50],
            ]) +
            (flying(t, 0, 0.5) ? chip(px, py, "푸시", "act", 36) : "") +
            fcmBox("OS 연결 1개 · FCM", 130) +
            phone(t >= 0.5, t >= 0.5 ? "깨어남" : "백그라운드") +
            server
          );
        },
        "안드로이드에서는 푸시가 FCM 을 거쳐 앱을 깨우면 onMessageReceived 에서 WorkManager 로 동기화합니다.",
        80
      ),
      anim(
        12,
        t =>
          base(1, t >= 0.5 ? "wire hot" : "wire dash faint") +
          fl(t, [
            [0, 0.25, 1, 100, "연결", "bluebox", 40],
            [0.25, 0.25, -1, 100, "연결", "bluebox", 40],
            [0.55, 0.22, 1, 88, "메시지", "act", 46],
            [0.75, 0.22, -1, 112, "메시지", "act", 46],
          ]) +
          fcm +
          phone(true, "보임") +
          server,
        "앱이 다시 보이면 소켓을 열고 실시간 연결로 돌아옵니다.",
        90
      ),
    ];
  },
};
