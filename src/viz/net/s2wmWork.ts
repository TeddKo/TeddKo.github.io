import {
  along,
  chip,
  circle,
  head,
  line,
  lerp,
  rect,
  sc,
  scm,
  seg,
  text,
  type NetViz,
  type Scene,
} from "./s2wmKit.ts";

type P = [number, number];
const IN_DB: P[] = [
  [87, 161],
  [245, 177],
];
const DB_GATE: P[] = [
  [245, 177],
  [395, 177],
];
const GATE_RUN: P[] = [
  [395, 177],
  [600, 186],
];
const RUN_GATE: P[] = [
  [600, 186],
  [395, 177],
];

type S = {
  head: string;
  appOff?: boolean;
  dark?: boolean;
  co: number;
  lamp?: boolean;
  tok: P;
  run?: number;
  res?: string;
  bo?: [number, number];
};

const tok = (p: P) => chip(p[0] - 27, p[1] - 13, 54, 26, "작업", "cmp");
const draw = (s: S) => {
  const off = s.appOff || s.dark;
  let g =
    head(s.head) +
    rect(20, 40, 110, 170, off ? "off" : "panel", 8) +
    text(75, 60, "앱", off ? "h mut" : "h") +
    chip(60, 78, 54, 26, "코루틴", off ? "off" : "cmp") +
    rect(30, 114, 90, 10, "panel", 3);
  if (s.co > 0) g += rect(30, 114, 90 * s.co, 10, off ? "off" : "act", 3);
  if (s.appOff) g += text(75, 144, "멈춤", "b hot");
  g +=
    rect(190, 131, 110, 70, s.dark ? "cmp" : "box", 6) +
    text(245, 149, "SQLite", "b" + (s.dark ? " hot" : "")) +
    rect(360, 131, 100, 70, s.dark ? "off" : s.lamp ? "cmp" : "box", 6) +
    text(410, 149, "네트워크", "b" + (s.dark ? " mut" : s.lamp ? " hot" : "")) +
    circle(445, 176, 7, s.lamp ? "act" : "off") +
    rect(540, 131, 120, 70, s.dark ? "off" : "box", 6) +
    text(600, 149, "실행", "b" + (s.dark ? " mut" : "")) +
    rect(552, 156, 96, 10, "panel", 3);
  if (s.run) g += rect(552, 156, 96 * s.run, 10, "act", 3);
  if (s.res) g += text(600, 220, s.res, "b hot");
  if (s.bo) {
    g += text(372, 227, "백오프", "sm mut", "end");
    if (s.bo[0] > 0) g += rect(380, 218, 24 * s.bo[0], 10, "act", 3);
    if (s.bo[1] > 0) g += rect(408, 218, 48 * s.bo[1], 10, "act", 3);
  }
  return g + tok(s.tok);
};

function retry(t: number): string {
  const gate = GATE_RUN[0];
  let p: P;
  if (t < 0.08) p = along(RUN_GATE, seg(t, 0, 0.08));
  else if (t < 0.28) p = gate;
  else if (t < 0.38) p = along(GATE_RUN, seg(t, 0.28, 0.38));
  else if (t < 0.45) p = along(RUN_GATE, seg(t, 0.38, 0.45));
  else if (t < 0.78) p = gate;
  else p = along(GATE_RUN, seg(t, 0.78, 0.88));
  const run =
    t < 0.08
      ? 0.6 * (1 - seg(t, 0, 0.08))
      : t < 0.28
        ? 0
        : t < 0.38
          ? 0.6 * seg(t, 0.33, 0.38)
          : t < 0.45
            ? 0.6 * (1 - seg(t, 0.38, 0.45))
            : t < 0.78
              ? 0
              : t < 0.88
                ? 0.6 * seg(t, 0.83, 0.88)
                : lerp(0.6, 1, seg(t, 0.88, 1));
  const fail = t < 0.28 || (t >= 0.4 && t < 0.78);
  return draw({
    head: "재시도",
    co: 0.75,
    appOff: true,
    lamp: true,
    tok: p,
    run,
    res: fail ? "실패" : t === 1 ? "성공" : "",
    bo: [seg(t, 0.08, 0.28), seg(t, 0.45, 0.78)],
  });
}

function quota(t: number): string {
  const q = 1 - seg(t, 0.05, 0.5);
  const wall = seg(t, 0.5, 0.6);
  const u2 = seg(t, 0.55, 0.95);
  const u3 = seg(t, 0.55, 0.78);
  let g =
    head("expedited 쿼터") +
    text(20, 56, "백그라운드 쿼터", "sm mut", "start") +
    rect(20, 62, 190, 12, "panel", 3);
  if (q > 0) g += rect(20, 62, 190 * q, 12, "act", 3);
  if (q === 0) g += text(210, 56, "소진", "sm b hot", "end");
  g +=
    line(20, 104, 520, 104, "wire faint") +
    line(20, 164, 520, 164, "wire faint") +
    line(20, 208, 330, 208, "wire faint") +
    text(20, 144, "RUN_AS_NON_EXPEDITED_WORK_REQUEST", "sm mono mut", "start") +
    text(20, 190, "DROP_WORK_REQUEST", "sm mono mut", "start") +
    rect(520, 84, 130, 40, "box", 6) +
    text(585, 108, "즉시 실행", "b") +
    rect(520, 144, 130, 40, u2 >= 1 ? "cmp" : "box", 6) +
    text(585, 168, "일반 작업", "b" + (u2 >= 1 ? " hot" : ""));
  if (wall > 0) g += rect(330, 140 + 80 * (1 - wall), 10, 80 * wall, "off", 3);
  if (q === 0 && wall > 0.9)
    g += text(335, 134, "쿼터 소진", "sm b hot", "start");
  [0, 1, 2].forEach(k => {
    const u = seg(t, 0.03 + k * 0.1, 0.25 + k * 0.1);
    if (u > 0 && u < 1)
      g += chip(lerp(40, 500, u) - 22, 91, 44, 26, "작업", "cmp");
  });
  if (t >= 0.55) {
    const x2 = lerp(40, 500, u2);
    g += chip(x2 - 22, 151, 44, 26, "작업", x2 < 330 ? "cmp" : "box");
  }
  if (t >= 0.55 && u3 > 0 && u3 <= 1) {
    const x3 = lerp(40, 290, u3);
    if (t < 0.9) g += chip(x3 - 22, 195, 44, 26, "작업", "cmp");
    else g += text(350, 212, "취소", "sm b hot", "start");
  }
  return g;
}

export const viz: NetViz = {
  title: "코루틴은 앱과 함께 멈추고 WorkManager 작업은 남습니다",
  label:
    "코루틴은 앱을 떠나면 멈추고 WorkManager 작업은 SQLite 에 저장되어 재부팅 뒤 제약 조건이 맞을 때 실행되며, 실패하면 대기 간격을 늘려 재시도하고, expedited 쿼터가 바닥나면 일반 작업이 되거나 취소되는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    return [
      sc("코루틴은 앱 안에서 돌고, 작업은 SQLite 에 저장됩니다.", 10, t =>
        draw({
          head: "작업 등록",
          co: 0.6 * t,
          tok: along(IN_DB, seg(t, 0, 0.8)),
        })
      ),
      sc("앱이 닫혀도 저장된 작업은 남습니다.", 9, t =>
        draw({
          head: "앱을 떠남",
          co: lerp(0.6, 0.75, seg(t, 0, 0.4)),
          appOff: t >= 0.4,
          tok: IN_DB[1],
        })
      ),
      sc("앱 재시작이나 재부팅 뒤에도 작업이 남습니다.", 12, t =>
        draw({
          head: "재부팅 · 앱 재시작",
          co: 0.75,
          appOff: true,
          dark: t >= 0.1 && t < 0.45,
          tok: along(DB_GATE, seg(t, 0.5, 1)),
        })
      ),
      sc("제약 조건이 맞으면 작업이 실행되지만 실패할 수 있습니다.", 9, t =>
        draw({
          head: "제약 조건 충족",
          co: 0.75,
          appOff: true,
          lamp: t >= 0.15,
          tok: along(GATE_RUN, seg(t, 0.25, 0.75)),
          run: 0.6 * seg(t, 0.5, 1),
          res: t === 1 ? "실패" : "",
        })
      ),
      scm("실패할 때마다 대기 간격이 길어지다 성공합니다.", 18, retry, 60),
      scm("쿼터가 바닥나면 일반 작업이 되거나 취소됩니다.", 14, quota),
    ];
  },
};
