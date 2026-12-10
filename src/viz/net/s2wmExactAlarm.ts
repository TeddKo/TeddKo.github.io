import {
  along,
  chip,
  dot,
  head,
  lerp,
  line,
  rect,
  scm,
  seg,
  text,
  circle,
  type NetViz,
  type Scene,
} from "./s2wmKit.ts";

type S = {
  perm: boolean;
  declared?: boolean;
  alarms?: number;
  tog: number;
  appOff?: boolean;
  note?: string;
};
type P = [number, number][];

const AIM = 122;
const SLOT = [305, 353, 401];
const BACK: P = [
  [150, AIM],
  [268, AIM],
  [150, AIM],
];
const TO_SET: P = [
  [85, 210],
  [85, 236],
  [605, 236],
  [605, 212],
];
const slotPath = (i: number): P => [
  [150, AIM],
  [268, AIM],
  [SLOT[i], AIM],
  [SLOT[i], 148],
];

const draw = (h: string, s: S, over = "") => {
  const n = s.alarms ?? 0;
  let g =
    head(h) +
    rect(20, 44, 130, 166, s.appOff ? "off" : "panel", 8) +
    text(85, 64, "앱", s.appOff ? "h mut" : "h") +
    rect(270, 44, 170, 166, "panel", 8) +
    text(355, 64, "AlarmManager", "h") +
    rect(550, 44, 110, 166, "panel", 8) +
    text(605, 64, "설정 화면", "h");
  if (s.declared) g += chip(33, 140, 104, 24, "권한 선언", "cmp");
  if (s.note) g += text(85, 196, s.note, "sm b hot");
  g +=
    text(290, 92, "정확 알람 권한", "sm mut", "start") +
    circle(415, 88, 7, s.perm ? "act" : "off");
  SLOT.forEach((x, i) => {
    g += rect(x - 20, 150, 40, 24, i < n ? "act" : "soft", 4);
  });
  g += text(355, 196, "예약된 알람", "sm mut");
  g +=
    text(605, 98, "정확 알람", "sm mut") +
    rect(580, 110, 50, 24, s.tog >= 0.5 ? "act" : "off", 12) +
    circle(lerp(592, 618, s.tog), 122, 9, "box");
  return g + over;
};

const PATHS = [
  { chip: "새 설치", keep: false },
  { chip: "14 로 업그레이드", keep: true },
  { chip: "백업 복원", keep: false },
];

function states(t: number): string {
  let g = text(
    16,
    24,
    "targetSdk 33 이상 · SCHEDULE_EXACT_ALARM",
    "h",
    "start"
  );
  PATHS.forEach((p, k) => {
    const y = 84 + k * 56;
    const u = seg(t, 0.08 + k * 0.28, 0.38 + k * 0.28);
    const cxp = lerp(30, 250, u);
    g +=
      line(20, y, cxp, y, "wire faint") +
      line(cxp + 136, y, 410, y, "wire faint");
    g += circle(430, y, 8, u < 1 ? "box" : p.keep ? "act" : "off");
    if (u >= 1)
      g += text(
        450,
        y + 4,
        p.keep ? "유지" : "거부",
        "b" + (p.keep ? " hot" : " mut"),
        "start"
      );
    g += chip(
      lerp(30, 250, u),
      y - 14,
      136,
      28,
      p.chip,
      u >= 1 ? "cmp" : "box"
    );
  });
  return g;
}

export const viz: NetViz = {
  title: "정확 알람 권한 확인부터 철회 뒤 재예약까지",
  label:
    "권한 없이 정확 알람을 걸면 SecurityException, 확인하면 false, 설정 화면에서 허용하면 예약되고, 철회하면 알람이 모두 취소되며 다시 허용되면 앱이 재예약하고, 새 설치·업그레이드·백업 복원의 권한 상태가 갈리는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      scm("선언 없이 걸면 예외, 허용 전에 확인하면 false 입니다.", 16, t => {
        const decl = t >= 0.5;
        const u1 = seg(t, 0, 0.35);
        const u2 = seg(t, 0.5, 0.85);
        const over = !decl
          ? u1 < 1
            ? dot(along(BACK, u1))
            : ""
          : u2 < 1
            ? dot(along(BACK, u2), u2 < 0.5 ? "bluebox" : "off")
            : "";
        const note =
          t >= 0.88 ? "false" : t >= 0.38 && !decl ? "SecurityException" : "";
        return draw(
          decl ? "canScheduleExactAlarms()" : "권한 선언 없음",
          { perm: false, declared: decl, tog: 0, note },
          over
        );
      }),
      scm("권한이 없으면 설정 화면으로 보냅니다.", 12, t => {
        const tog = seg(t, 0.6, 0.9);
        return draw(
          "설정 화면으로",
          { perm: tog >= 0.5, declared: true, tog },
          t < 0.6 ? dot(along(TO_SET, seg(t, 0, 0.55))) : ""
        );
      }),
      scm("허용되면 정확 알람이 슬롯에 예약됩니다.", 12, t => {
        const u = [0, 1, 2].map(i => seg(t, i * 0.2, i * 0.2 + 0.4));
        return draw(
          "정확 알람 예약",
          {
            perm: true,
            declared: true,
            tog: 1,
            alarms: u.filter(x => x === 1).length,
          },
          u
            .map((x, i) => (x > 0 && x < 1 ? dot(along(slotPath(i), x)) : ""))
            .join("")
        );
      }),
      scm("권한을 철회하면 앱이 종료되고 알람이 취소됩니다.", 12, t => {
        const tog = 1 - seg(t, 0, 0.4);
        return draw("권한 철회", {
          perm: tog >= 0.5,
          declared: true,
          tog,
          appOff: t >= 0.5,
          note: t >= 0.5 ? "종료" : "",
          alarms: [0.6, 0.75, 0.9].filter(x => t < x).length,
        });
      }),
      scm("권한이 다시 허용되면 앱이 알람을 다시 예약합니다.", 16, t => {
        const back: P = [
          [605, 212],
          [605, 236],
          [85, 236],
          [85, 212],
        ];
        const tog = seg(t, 0, 0.1);
        const u = seg(t, 0.1, 0.4);
        const w = [0, 1, 2].map(i => seg(t, 0.45 + i * 0.12, 0.75 + i * 0.12));
        return draw(
          "권한 재허용",
          {
            perm: true,
            declared: true,
            tog,
            appOff: u < 1,
            alarms: w.filter(x => x === 1).length,
          },
          (u > 0 && u < 1 ? dot(along(back, u)) : "") +
            w
              .map((x, i) => (x > 0 && x < 1 ? dot(along(slotPath(i), x)) : ""))
              .join("")
        );
      }),
      scm("새 설치와 백업 복원은 거부, 업그레이드는 유지됩니다.", 16, states),
    ];
  },
};
