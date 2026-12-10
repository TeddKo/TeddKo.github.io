import {
  chip,
  dot,
  head,
  lerp,
  line,
  rect,
  sc,
  scm,
  seg,
  text,
  type NetViz,
  type Scene,
} from "./s2wmKit.ts";

const ROWS = [62, 106, 150];
const TASKS = ["setExact() 알람", "JobScheduler 작업", "WorkManager 작업"];
const CONDS = ["충전 안 함", "화면 꺼짐", "움직임 없음"];
const WALL = 322;
const WAIT = 176;
const OUT = 506;

const wall = (h: number, y = 44) =>
  h > 0 ? rect(WALL, y, 10, h, "off", 3) : "";
const stage = (label: string, hot = false) =>
  rect(450, 44, 200, 142, "panel", 8) +
  text(550, 36, "실행", "sm mut") +
  text(WALL + 5, 36, label, "sm b" + (hot ? " hot" : " mut"));
const tasks = (xs: number[], cls: (x: number) => string) =>
  TASKS.map((s, i) => chip(xs[i], ROWS[i], 132, 30, s, cls(xs[i]))).join("");
const at = (x: number) => (x > WALL + 10 ? "act" : x >= WAIT ? "off" : "box");

const lane = (y: number, label: string) =>
  line(206, y, 450, y, "wire faint") +
  text(16, y + 4, label, "sm mono mut", "start");

export const viz: NetViz = {
  title: "Doze 중 알람과 작업이 유지 보수 창까지 밀리는 과정",
  label:
    "기기가 Doze 에 들어가면 알람과 작업이 벽 앞에 쌓이고 유지 보수 창에서 한꺼번에 실행되며, AllowWhileIdle 알람은 9분 간격으로, setAlarmClock() 은 그대로 통과하는 과정",
  W: 680,
  H: 200,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    scenes.push(
      sc("조건이 차례로 켜지면 벽이 세워집니다.", 9, t => {
        const g = seg(t, 0.6, 1);
        const on = (i: number) => t >= 0.3 + i * 0.17;
        return (
          head("기기 상태") +
          CONDS.map((s, i) =>
            chip(30, ROWS[i], 110, 30, s, on(i) ? "cmp" : "box")
          ).join("") +
          stage(g === 1 ? "Doze" : "", true) +
          wall(142 * g)
        );
      })
    );
    scenes.push(
      sc("알람과 작업이 유지 보수 창 앞에서 기다립니다.", 9, t => {
        const xs = TASKS.map((_, i) =>
          lerp(30, WAIT, seg(t, i * 0.12, i * 0.12 + 0.55))
        );
        return head("대기열") + stage("Doze", true) + wall(142) + tasks(xs, at);
      })
    );
    scenes.push(
      scm("네트워크 요청은 벽에 막히고 wake lock 은 무시됩니다.", 12, t => {
        const ph = t * 2;
        const x = lerp(150, 312, 1 - Math.abs(2 * (ph % 1) - 1));
        const ignored = t >= 0.45;
        return (
          head("Doze 의 제한") +
          rect(WALL, 44, 10, 142, "off", 3) +
          text(WALL + 5, 36, "Doze", "sm b hot") +
          line(90, 116, 90, 140, "wire") +
          rect(470, 86, 150, 30, "box", 6) +
          text(545, 105, "서버", "b") +
          line(150, 101, 470, 101, "wire faint") +
          (t >= 0.3 ? text(236, 84, "네트워크 막힘", "sm b hot") : "") +
          chip(40, 86, 100, 30, "작업", "box") +
          chip(40, 140, 100, 26, "wake lock", ignored ? "off" : "cmp") +
          (ignored ? text(152, 158, "무시", "sm b hot", "start") : "") +
          dot([x, 101], "bluebox", 5)
        );
      })
    );
    scenes.push(
      sc("창이 열리면 동기화·작업·알람이 한꺼번에 실행됩니다.", 9, t => {
        const o = seg(t, 0, 0.3);
        const xs = TASKS.map((_, i) =>
          lerp(WAIT, OUT, seg(t, 0.25 + i * 0.08, 0.7 + i * 0.08))
        );
        return (
          head("유지 보수 창") +
          stage("유지 보수 창", true) +
          wall(142 * (1 - o), 44 + 142 * o) +
          tasks(xs, at)
        );
      })
    );
    scenes.push(
      scm(
        "AllowWhileIdle 은 9분 간격, setAlarmClock() 은 간격 없이 울립니다.",
        12,
        t => {
          const a = lerp(250, 520, seg(t, 0, 0.3));
          const fill = seg(t, 0.3, 0.7);
          const d2 =
            t < 0.7
              ? lerp(215, 300, seg(t, 0.3, 0.7))
              : lerp(300, 560, seg(t, 0.7, 1));
          const c = lerp(215, 560, seg(t, 0.3, 0.6));
          return (
            head("Doze 중에도 울리는 알람") +
            stage("Doze", true) +
            wall(142) +
            lane(62, "setAndAllowWhileIdle()") +
            lane(106, "setExactAndAllowWhileIdle()") +
            lane(150, "setAlarmClock()") +
            rect(345, 78, 100, 8, "panel", 3) +
            (fill > 0 ? rect(345, 78, 100 * fill, 8, "act", 3) : "") +
            text(455, 86, "앱당 9분", "sm mut", "start") +
            dot([d2, 62], t < 0.7 ? "off" : "act") +
            dot([d2, 106], t < 0.7 ? "off" : "act") +
            dot([a, 62]) +
            dot([a, 106]) +
            dot([a, 150]) +
            dot([c, 150])
          );
        }
      )
    );
    return scenes;
  },
};
