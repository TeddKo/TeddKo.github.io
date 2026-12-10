import {
  along,
  arrow,
  chip,
  circle,
  dot,
  head,
  lerp,
  line,
  rect,
  sc,
  seg,
  text,
  type NetViz,
  type Scene,
} from "./s2wmKit.ts";

const SVC: [number, number, number, number] = [300, 50, 150, 50];
const NOTI: [number, number, number, number] = [540, 50, 100, 50];
const track = (t: number): [number, number] => [lerp(315, 435, t), 86];

const app = (fg: boolean, mark = 0) =>
  rect(30, 40, 170, 150, "panel", 8) +
  text(115, 60, "앱", "h") +
  chip(45, 84, 140, 30, "포그라운드", fg ? "cmp" : "box") +
  chip(45, 124, 140, 30, "백그라운드", fg ? "box" : "cmp") +
  (mark ? text(115, 178, "ANR", "b hot") : "");

const service = (state: "run" | "off" | "none", t = 0) =>
  state === "none"
    ? rect(...SVC, "soft", 6) + text(375, 80, "Service", "b mut")
    : rect(...SVC, state === "run" ? "cmp" : "off", 6) +
      text(375, 70, "Service", state === "run" ? "b hot" : "b mut") +
      (state === "run"
        ? line(315, 86, 435, 86, "wire faint") + dot(track(t), "act", 5)
        : text(375, 120, "중지", "b hot"));

const bar = (label: string, fill: number) =>
  text(375, 146, label, "sm mut") +
  rect(300, 152, 150, 12, "panel", 3) +
  (fill > 0 ? rect(300, 152, 150 * fill, 12, "act", 3) : "");

const noti = (on: boolean) =>
  on
    ? chip(...NOTI, "알림", "cmp")
    : rect(...NOTI, "soft", 6) + text(590, 80, "알림", "b mut");

export const viz: NetViz = {
  title: "백그라운드 서비스 중지와 포그라운드 서비스 5초 규칙",
  label:
    "앱이 백그라운드로 가고 몇 분 뒤 서비스가 중지되는 과정과, startForegroundService() 뒤 5초 안에 알림을 띄우는 경우와 못 띄워 ANR 이 나는 경우",
  W: 680,
  H: 200,
  scenes(): Scene[] {
    return [
      sc("앱이 백그라운드로 가도 서비스는 잠시 이어집니다.", 10, t => {
        const y = lerp(99, 139, seg(t, 0, 0.6));
        return (
          head("Android 8.0 · 백그라운드로") +
          app(t < 0.6) +
          circle(58, y, 6, "act") +
          service("run", t) +
          bar("몇 분", 0.4 * seg(t, 0, 1))
        );
      }),
      sc(
        "몇 분 뒤 앱이 idle 이 되면 서비스가 중지됩니다.",
        10,
        t =>
          head("Android 8.0 · idle") +
          app(false) +
          service(t >= 0.8 ? "off" : "run", t) +
          bar("몇 분", lerp(0.4, 1, t))
      ),
      sc("startForegroundService() 뒤 5초가 흐릅니다.", 10, t => {
        const u = seg(t, 0, 0.6);
        const p = along(
          [
            [200, 139],
            [298, 75],
          ],
          u
        );
        return (
          head("Android 8.0 · startForegroundService()") +
          app(false) +
          service(u === 1 ? "run" : "none", t) +
          (u < 1 ? dot(p) : "") +
          bar("5초", 0.4 * seg(t, 0.5, 1)) +
          noti(false)
        );
      }),
      sc("5초 안에 알림이 뜨면 서비스가 계속 실행됩니다.", 10, t => {
        const u = seg(t, 0, 0.7);
        return (
          head("Android 8.0 · startForeground()") +
          app(false) +
          service("run", t) +
          arrow(452, 75, 538, 75, "wire") +
          noti(u === 1) +
          (u < 1 ? dot([lerp(452, 538, u), 75], "bluebox") : "") +
          bar("5초", lerp(0.4, 0.7, u))
        );
      }),
      sc(
        "알림 없이 5초가 지나면 서비스가 중지되고 ANR 입니다.",
        10,
        t =>
          head("Android 8.0 · 5초 초과") +
          app(false, t >= 0.8 ? 1 : 0) +
          service(t >= 0.8 ? "off" : "run", t) +
          noti(false) +
          bar("5초", lerp(0.4, 1, t))
      ),
    ];
  },
};
