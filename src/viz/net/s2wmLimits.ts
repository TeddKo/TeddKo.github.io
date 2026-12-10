import {
  along,
  chip,
  circle,
  dot,
  line,
  lerp,
  rect,
  scm,
  seg,
  text,
  type NetViz,
  type Scene,
} from "./s2wmKit.ts";

type P = [number, number];

export const VERSIONS = [
  { v: "6.0", api: 23 },
  { v: "8.0", api: 26 },
  { v: "12", api: 31 },
  { v: "13", api: 33 },
  { v: "14", api: 34 },
  { v: "15", api: 35 },
];

const X0 = 62;
const PITCH = 110;
const cx = (i: number) => X0 + PITCH * i;
const bump = (t: number, a: number, b: number, d = 14) =>
  d * Math.sin(Math.PI * seg(t, a, b));

function strip(k: number, t: number, moving: boolean): string {
  const mx = moving ? lerp(k ? cx(k - 1) : 24, cx(k), seg(t, 0, 0.3)) : cx(k);
  let g = line(20, 30, 660, 30, "wire faint");
  VERSIONS.forEach((ver, i) => {
    const reached = i < k || (i === k && (!moving || t >= 0.3));
    g += circle(cx(i), 30, 5, reached ? "cmp" : "box");
    g += text(
      cx(i),
      50,
      `${ver.v} · API ${ver.api}`,
      "sm b" + (reached ? " hot" : " mut")
    );
  });
  return g + circle(mx, 30, 7, "act");
}

function doze(t: number): string {
  const x = lerp(30, 246, seg(t, 0, 0.55)) - bump(t, 0.55, 0.8);
  return (
    rect(450, 88, 200, 96, "panel", 8) +
    text(550, 106, "실행", "sm mut") +
    rect(370, 88, 10, 96, "off", 3) +
    text(375, 80, "Doze · App Standby", "sm b hot") +
    chip(x, 124, 112, 26, "백그라운드 작업", t >= 0.55 ? "off" : "act")
  );
}

function idle(t: number): string {
  const fill = seg(t, 0.05, 0.8);
  const stop = t >= 0.85;
  const run = lerp(150, 290, (t * 3) % 1);
  return (
    line(142, 120, 298, 120, "wire faint") +
    rect(300, 94, 130, 52, stop ? "off" : "cmp", 6) +
    text(365, 114, "Service", "b" + (stop ? " mut" : " hot")) +
    (stop ? text(365, 134, "중지", "b hot") : "") +
    rect(300, 170, 130, 10, "panel", 3) +
    (fill > 0 ? rect(300, 170, 130 * fill, 10, "act", 3) : "") +
    text(365, 164, "몇 분", "sm mut") +
    chip(30, 107, 112, 26, "백그라운드 앱", "cmp") +
    (stop ? "" : dot([run, 120], "act", 5))
  );
}

const EXC = [
  { label: "UI 상호작용", w: 92, y: 160 },
  { label: "높은 우선순위 FCM", w: 138, y: 186 },
  { label: "정확 알람", w: 80, y: 212 },
];

function fgsStart(t: number): string {
  const x = lerp(30, 198, seg(t, 0, 0.4)) - bump(t, 0.4, 0.6);
  const blocked = t >= 0.4;
  let g =
    text(30, 78, "targetSdk 31 이상 · 백그라운드에서 시작", "sm mut", "start") +
    rect(330, 66, 12, 64, "off", 3) +
    text(350, 82, "시작 제한", "sm b hot", "start") +
    text(30, 146, "예외", "sm b mut", "start") +
    rect(470, 148, 190, 84, "panel", 8);
  EXC.forEach(e => {
    g += line(20, e.y, 470, e.y, "wire faint");
  });
  const u = EXC.map((_, i) => seg(t, 0.4 + i * 0.1, 0.7 + i * 0.1));
  g += text(565, 142, "시작됨", "sm b" + (u[0] > 0.9 ? " hot" : " mut"));
  EXC.forEach((e, i) => {
    g += chip(
      lerp(30, 484, u[i]),
      e.y - 11,
      e.w,
      22,
      e.label,
      u[i] > 0.9 ? "cmp" : "box"
    );
  });
  g += chip(x, 84, 126, 26, "포그라운드 서비스", blocked ? "off" : "act");
  if (blocked && t >= 0.5) g += text(240, 128, "시작 불가", "sm b hot");
  return g;
}

function lock(t: number): string {
  const ax =
    t < 0.65
      ? lerp(30, 190, seg(t, 0, 0.3)) - bump(t, 0.3, 0.45)
      : lerp(190, 520, seg(t, 0.65, 1));
  const ky = lerp(72, 90, seg(t, 0.45, 0.6));
  const open = t >= 0.6;
  return (
    line(20, 128, 660, 128, "wire faint") +
    rect(330, 100, 80, 56, open ? "cmp" : "off", 6) +
    text(
      370,
      148,
      open ? "열림" : "선언 필요",
      "sm b" + (open ? " hot" : " mut")
    ) +
    text(370, 178, "또는", "sm mut") +
    chip(300, 188, 140, 24, "USE_EXACT_ALARM", "box") +
    chip(
      281,
      ky - 12,
      178,
      24,
      "SCHEDULE_EXACT_ALARM",
      t >= 0.45 ? "cmp" : "box"
    ) +
    chip(ax, 116, 84, 24, "정확 알람", open ? "act" : t >= 0.3 ? "off" : "act")
  );
}

function typed(t: number): string {
  const ax = lerp(30, 164, seg(t, 0, 0.28)) - bump(t, 0.28, 0.4);
  const open = t >= 0.6;
  const cx2 = t < 0.65 ? ax : lerp(164, 380, seg(t, 0.65, 1));
  const tag = seg(t, 0.4, 0.6);
  const tagP: P = [lerp(60, cx2 + 27 + 36, tag), lerp(150, 120, tag)];
  const bx = lerp(30, 90, seg(t, 0, 0.28)) - bump(t, 0.28, 0.4);
  return (
    text(30, 76, "targetSdk 34 이상", "sm mut", "start") +
    text(30, 158, "targetSdk 33 이상", "sm mut", "start") +
    line(20, 96, 660, 96, "wire faint") +
    line(20, 176, 660, 176, "wire faint") +
    rect(300, 76, 10, 50, open ? "cmp" : "off", 3) +
    text(305, 70, open ? "열림" : "타입 필수", "sm b hot", "start") +
    rect(300, 150, 10, 56, "off", 3) +
    text(305, 220, "새 설치 기본 거부", "sm b hot", "start") +
    rect(520, 70, 140, 56, "panel", 8) +
    text(590, 90, "실행", "sm mut") +
    chip(bx, 165, 178, 22, "SCHEDULE_EXACT_ALARM", t >= 0.28 ? "off" : "act") +
    chip(
      cx2,
      83,
      126,
      26,
      "포그라운드 서비스",
      open ? "act" : t >= 0.28 ? "off" : "act"
    ) +
    (tag > 0 ? chip(tagP[0] - 36, tagP[1] - 10, 72, 20, "dataSync", "cmp") : "")
  );
}

function bars(t: number): string {
  const q =
    t < 0.35
      ? 0.55 * seg(t, 0, 0.3)
      : t < 0.5
        ? 0.55 * (1 - seg(t, 0.35, 0.5))
        : seg(t, 0.5, 0.8);
  const drain = t >= 0.35 && t < 0.5;
  const out = seg(t, 0.82, 0.92);
  const p = along(
    [
      [204, 172],
      [204, 152],
    ],
    seg(t, 0.3, 0.4)
  );
  let g = text(
    140,
    76,
    "targetSdk 35 이상 · 24시간 동안 타입마다 6시간",
    "sm b mut",
    "start"
  );
  [96, 140].forEach((y, i) => {
    g += text(
      30,
      y + 4,
      i ? "mediaProcessing" : "dataSync",
      "sm b mut",
      "start"
    );
    g += rect(140, y - 6, 300, 12, "panel", 3);
    if (q > 0) g += rect(140, y - 6, 300 * q, 12, "act", 3);
  });
  g += text(
    448,
    100,
    drain ? "초기화" : "6시간",
    "sm b" + (drain ? " hot" : " mut"),
    "start"
  );
  g += rect(520, 84, 130, 64, t >= 0.9 ? "cmp" : "box", 6);
  g += text(585, 108, "Service", "b" + (t >= 0.9 ? " hot" : ""));
  if (t >= 0.9) g += text(585, 134, "onTimeout()", "sm b hot");
  g += chip(140, 172, 128, 24, "앱 포그라운드", drain ? "cmp" : "box");
  if (t >= 0.3 && t < 0.42) g += dot(p, "act", 5);
  if (out > 0 && out < 1)
    g += dot(
      along(
        [
          [444, 96],
          [520, 112],
        ],
        out
      ),
      "act",
      6
    );
  return g;
}

function outcome(t: number): string {
  const up = seg(t, 0.1, 0.5);
  const down = seg(t, 0.65, 0.9);
  const bar = seg(t, 0.1, 0.65);
  const crash = t >= 0.9;
  return (
    text(95, 84, "onTimeout()", "sm b hot") +
    rect(30, 96, 130, 56, "cmp", 6) +
    text(95, 128, "Service", "b hot") +
    line(160, 112, 300, 90, "wire faint") +
    line(300, 90, 500, 90, "wire faint") +
    line(160, 136, 220, 176, "wire faint") +
    line(340, 176, 500, 176, "wire faint") +
    text(230, 76, "stopSelf() 호출", "sm b mut", "start") +
    text(230, 156, "호출 안 함", "sm b mut", "start") +
    rect(500, 76, 150, 28, up >= 1 ? "cmp" : "box", 6) +
    text(575, 94, "정상 종료", "sm b" + (up >= 1 ? " hot" : "")) +
    rect(220, 164, 120, 10, "panel", 3) +
    (bar > 0 ? rect(220, 164, 120 * bar, 10, "act", 3) : "") +
    text(280, 192, "몇 초", "sm mut") +
    rect(500, 160, 150, 28, crash ? "cmp" : "box", 6) +
    text(575, 178, "RemoteServiceException", "sm b" + (crash ? " hot" : "")) +
    (crash ? text(575, 208, "앱 종료", "b hot") : "") +
    (up > 0 && up < 1
      ? dot(
          along(
            [
              [160, 112],
              [300, 90],
              [490, 90],
            ],
            up
          ),
          "act",
          6
        )
      : "") +
    (down > 0 && down < 1
      ? dot(
          along(
            [
              [340, 176],
              [490, 176],
            ],
            down
          ),
          "act",
          6
        )
      : "")
  );
}

const STAGES: [string, (t: number) => string, number, number][] = [
  ["벽에 막힌 작업이 그 앞에서 멈춥니다.", doze, 0, 10],
  ["타이머가 차면 백그라운드 서비스가 중지됩니다.", idle, 1, 10],
  ["시작 요청은 벽에서 튕기고 예외 경로는 통과합니다.", fgsStart, 2, 12],
  ["둘 중 하나를 선언하면 자물쇠가 열립니다.", lock, 3, 10],
  [
    "타입을 붙인 서비스는 통과, SCHEDULE_EXACT_ALARM 은 거부됩니다.",
    typed,
    4,
    12,
  ],
  ["6시간 막대가 차면 onTimeout() 이 불립니다.", bars, 5, 12],
  ["stopSelf() 를 부르면 종료, 아니면 앱이 종료됩니다.", outcome, 5, 10],
];

export const viz: NetViz = {
  title: "Android 버전마다 붙은 백그라운드 제한",
  label:
    "백그라운드 작업이 Android 6.0 Doze 의 벽, 8.0 의 서비스 중지, 12 의 시작 제한, 13·14 의 권한 자물쇠, 15 의 6시간 타임아웃에 차례로 막히는 과정",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    return STAGES.map(([cap, draw, k, n], i) =>
      scm(
        cap,
        n,
        t => strip(k, t, i === 0 || STAGES[i - 1][2] !== k) + draw(t),
        50
      )
    );
  },
};
