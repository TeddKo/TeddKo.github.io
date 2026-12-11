import {
  along,
  chip,
  circle,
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

export const QUESTIONS = ["화면 동안만?", "정확한 시각?", "진행 표시?"];
export const BUCKETS = [
  { name: "코루틴", sub: ["viewModelScope", "lifecycleScope"] },
  { name: "AlarmManager", sub: ["정확 알람"] },
  { name: "포그라운드 서비스", sub: ["타입 선언"] },
  { name: "WorkManager", sub: ["기본값"] },
];
export const TASKS = [
  { label: "화면 검색", w: 84, to: 0 },
  { label: "알람 7:00", w: 84, to: 1 },
  { label: "진행 표시 업로드", w: 120, to: 2 },
  { label: "주기 동기화", w: 92, to: 3 },
];

const CX = [130, 285, 440, 595];
const LY = 62;
const BY = 126;
const BH = 78;
const CY = BY + BH - 16;
const START: P = [62, LY];

const route = (to: number, hot: boolean): P[] => {
  const pts: P[] = [START];
  for (let k = 0; k < Math.min(to + 1, 3); k++) pts.push([CX[k], LY]);
  if (to === 3) pts.push([CX[3], LY]);
  pts.push([CX[to], hot ? BY - 9 : CY]);
  return pts;
};

/** 문(게이트)에 닿을 때마다 잠깐 멈추는 이동. 위치와 지나온 구간 수를 돌려준다. */
function travel(pts: P[], t: number): { p: P; leg: number } {
  const legs = pts.length - 1;
  const leg = Math.min(legs - 1, Math.floor(t * legs - 1e-9));
  const last = leg === legs - 1;
  const ts = leg / legs;
  const te = (leg + 1) / legs;
  const gate = !last && pts[leg + 1][1] === LY && pts[leg + 1][0] < CX[3];
  const dwell = gate ? 0.4 : 0;
  const u = seg(t, ts, ts + (te - ts) * (1 - dwell));
  const a = pts[leg];
  const b = pts[leg + 1];
  return { p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], leg };
}

function draw(
  cur: number,
  t: number,
  landed: number[],
  hotDot: boolean
): string {
  const pts = route(cur, hotDot);
  const { p, leg } = travel(pts, t);
  const done = t >= 1;
  let g = line(20, LY, CX[3], LY, "wire faint");
  CX.forEach((x, k) => {
    g += line(x, k < 3 ? LY + 22 : LY, x, BY, "wire faint");
  });
  if (hotDot)
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      if (i > leg) break;
      const b = i < leg ? pts[i + 1] : p;
      g += line(a[0], a[1], b[0], b[1], "wire hot");
    }
  const arrived = (k: number) => p[0] >= CX[k] - 0.5;
  QUESTIONS.forEach((q, k) => {
    g += rect(CX[k] - 6, LY - 22, 12, 44, arrived(k) ? "cmp" : "box", 3);
  });
  BUCKETS.forEach((b, k) => {
    const hit = k === cur && (hotDot ? done : p[1] >= CY - 0.5);
    g += rect(CX[k] - 70, BY, 140, BH, hit ? "cmp" : "box", 8);
    g += text(CX[k], BY + 18, b.name, "b" + (hit ? " hot" : ""));
    b.sub.forEach((s, j) => {
      g += text(
        CX[k],
        BY + 32 + j * 13,
        s,
        "sm mut" + (k === 0 ? " mono" : "")
      );
    });
  });
  QUESTIONS.forEach((q, k) => {
    g += text(CX[k], 30, q, "sm b" + (arrived(k) ? " hot" : " mut"));
    if (!arrived(k)) return;
    if (k === cur) g += text(CX[k] + 10, 108, "예", "sm b hot", "start");
    else if (k < cur || cur === 3)
      g += text(CX[k] + 36, 92, "아니오", "sm b mut");
  });
  landed.forEach(j => {
    g += chip(
      CX[j] - TASKS[j].w / 2,
      CY - 12,
      TASKS[j].w,
      24,
      TASKS[j].label,
      hotDot && j === 3 ? "cmp" : "box"
    );
  });
  if (hotDot) return g + circle(p[0], p[1], 7, "act");
  const w = TASKS[cur].w;
  return g + chip(p[0] - w / 2, p[1] - 12, w, 24, TASKS[cur].label, "cmp");
}

const CAPTIONS = [
  "화면 검색은 첫 질문에서 예가 나와 코루틴으로 갑니다.",
  "알람 7:00 은 둘째 질문에서 예가 나와 AlarmManager 로 갑니다.",
  "진행 표시 업로드는 셋째 질문에서 예가 나와 포그라운드 서비스로 갑니다.",
  "주기 동기화는 세 질문이 모두 아니오라 WorkManager 로 갑니다.",
  "세 문을 모두 지난 길이 기본값 WorkManager 로 이어집니다.",
];

export const viz: NetViz = {
  title: "세 질문을 차례로 거쳐 도구를 고르는 흐름",
  label:
    "작업 칩이 화면 동안만, 정확한 시각, 진행 표시 세 질문을 차례로 지나 처음 예가 나온 곳에서 코루틴, AlarmManager, 포그라운드 서비스로 가고, 모두 아니오이면 WorkManager 로 가는 선택 흐름",
  W: 680,
  H: 210,
  scenes(): Scene[] {
    const out: Scene[] = TASKS.map((tk, i) =>
      scm(CAPTIONS[i], 14, t =>
        draw(
          tk.to,
          t,
          TASKS.slice(0, i).map(x => x.to),
          false
        )
      )
    );
    out.push(scm(CAPTIONS[4], 14, t => draw(3, t, [0, 1, 2, 3], true)));
    return out;
  },
};
