import { arrow, circle, line, path, rect, text, type NetViz } from "./svg.ts";
import { at, dotAt, node, play, seg } from "./supaKit.ts";

const N = 10;
const MS = 90;

/** 꺾은선 pts 의 앞 비율 t 만 그린 선. */
const trail = (pts: [number, number][], t: number, cls: string) => {
  const d = Array.from({ length: 41 }, (_, i) => at(pts, (t * i) / 40))
    .map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1))
    .join("");
  return path(d, cls);
};

const axes = (x: string, y: string) =>
  arrow(40, 214, 650, 214, "wire") +
  arrow(40, 214, 40, 30, "wire") +
  text(645, 234, x, "sm mut", "end") +
  text(48, 34, y, "sm mut", "start");

const bar = (x: number, y: number, w: number, p: number, over = 0) =>
  rect(x, y, w, 18, "box", 4) +
  (p > 0 ? rect(x, y, w * p, 18, "bluebox", 4) : "") +
  (over > 0 ? rect(x + w, y, over, 18, "act", 4) : "");

const SUP: [number, number][] = [
  [40, 200],
  [190, 200],
  [190, 150],
  [330, 150],
  [370, 140],
  [370, 112],
  [520, 112],
  [560, 104],
];
const supChart = (t: number) =>
  axes("데이터 · 트래픽 증가", "월 요금") +
  trail(SUP, 1, "wire faint") +
  trail(SUP, t, "wire blue") +
  dotAt(SUP, t, "bluebox") +
  text(115, 190, "Free $0", "b") +
  text(260, 140, "Pro $25부터", "b") +
  text(335, 131, "초과분", "sm mut", "end") +
  text(445, 102, "컴퓨트 · 디스크 ↑", "sm mut") +
  text(645, 50, "Team $599부터", "sm b", "end");

const FIRE: [number, number][] = [
  [40, 196],
  [200, 184],
  [290, 60],
  [400, 168],
  [600, 140],
];
const SUP2: [number, number][] = [
  [40, 150],
  [600, 132],
];

const meter = (y: number, label: string, val: string, p: number, over = 0) =>
  text(16, y + 14, label, "b", "start") +
  rect(230, y, 260, 18, "box", 4) +
  (p > 0 ? rect(230, y, 260 * p, 18, "bluebox", 4) : "") +
  (over > 0 ? rect(490, y, 70 * over, 18, "act", 4) : "") +
  line(490, y - 4, 490, y + 22, "wire dash") +
  (p > 0 && (p < 1 || (over > 0 && over < 1))
    ? circle(230 + 260 * p + 70 * over, y + 9, 5, "act")
    : "") +
  (over >= 1 ? text(525, y + 13, "청구", "sm inv") : "") +
  text(664, y + 14, val, "b", "end");

const projects = (y: number, t: number) => {
  const slot = (i: number) => 230 + i * 86;
  const fall = (i: number) => seg(t, i * 0.25, i * 0.25 + 0.3);
  const third = seg(t, 0.55, 0.95);
  const [, ty] = at(
    [
      [0, y - 24],
      [0, y - 2],
      [0, y - 24],
    ],
    third
  );
  return (
    text(16, y + 14, "활성 프로젝트", "b", "start") +
    text(664, y + 14, "2개", "b", "end") +
    [0, 1, 2]
      .map(i =>
        rect(
          slot(i),
          y,
          76,
          18,
          i < 2 && fall(i) >= 1 ? "bluebox" : i < 2 ? "box" : "off",
          4
        )
      )
      .join("") +
    [0, 1]
      .map(i =>
        fall(i) > 0 && fall(i) < 1
          ? rect(slot(i), y - 24 + 24 * fall(i), 76, 18, "bluebox", 4)
          : ""
      )
      .join("") +
    (third > 0 ? rect(slot(2), ty, 76, 18, "act", 4) : "") +
    (third > 0.4 && third < 0.9
      ? text(slot(2) + 38, y - 30, "3번째 막힘", "sm hot")
      : "")
  );
};

const plan = (px: number, title: string, off: number) =>
  node(px, 50, 300, 150) +
  (off > 0 ? rect(px, 50, 300, 150, "off") : "") +
  text(px + 150, 72, title, "h");

export const viz: NetViz = {
  title: "Supabase 는 프로젝트 단위 고정 요금, Firebase 는 연산 단위 종량제",
  label:
    "Supabase 의 프로젝트 단위 고정 요금과 Firebase 의 연산 단위 종량제, 무료 플랜 제약을 비교한 과정",
  W: 680,
  H: 250,
  scenes: () => [
    play(
      N,
      t => supChart(t),
      "Supabase 는 플랜 단위 고정 요금이고, 한도를 넘으면 초과분이 붙거나 컴퓨트와 디스크를 올립니다.",
      MS
    ),
    play(
      N,
      t =>
        text(16, 24, "Supabase Free 포함량", "h", "start") +
        projects(70, t) +
        meter(126, "Realtime 동시 접속 피크", "200개", seg(t, 0.1, 0.7)) +
        meter(182, "월 메시지", "200만 건", seg(t, 0.3, 0.9)),
      "Free 플랜에는 활성 프로젝트와 Realtime 접속, 월 메시지 한도가 함께 들어 있습니다.",
      MS
    ),
    play(
      N,
      t =>
        text(
          16,
          24,
          "Firebase 무료 할당량 · Blaze 는 넘으면 과금",
          "h",
          "start"
        ) +
        meter(
          50,
          "Firestore 읽기 · 하루",
          "5만 건",
          seg(t, 0, 0.4),
          seg(t, 0.55, 0.95)
        ) +
        meter(
          88,
          "Firestore 쓰기 · 하루",
          "2만 건",
          seg(t, 0.08, 0.48),
          seg(t, 0.6, 1)
        ) +
        meter(
          126,
          "Firestore 삭제 · 하루",
          "2만 건",
          seg(t, 0.16, 0.56),
          seg(t, 0.65, 1)
        ) +
        meter(164, "네트워크 송신 · 월", "10 GiB", seg(t, 0.24, 0.64)) +
        meter(
          202,
          "Realtime Database · Spark",
          "동시 100개",
          seg(t, 0.3, 0.7)
        ) +
        (seg(t, 0.7, 1) > 0
          ? dotAt(
              [
                [205, 211],
                [486, 211],
                [205, 211],
              ],
              seg(t, 0.7, 1)
            ) +
            (seg(t, 0.7, 1) > 0.45
              ? text(500, 215, "101번째 막힘", "sm hot", "start")
              : "")
          : ""),
      "Firestore 는 할당량을 넘기면 Blaze 에서 청구되고, Realtime Database 동시 접속은 100개가 상한입니다.",
      MS
    ),
    play(
      N,
      t =>
        axes("시간 (월)", "청구") +
        trail(SUP2, 1, "wire faint") +
        trail(FIRE, 1, "wire faint") +
        trail(SUP2, t, "wire blue") +
        trail(FIRE, t, "wire hot") +
        dotAt(SUP2, t, "bluebox") +
        dotAt(FIRE, t) +
        text(600, 116, "Supabase 는 월말 청구가 비슷", "sm b blue", "end") +
        text(300, 50, "목록을 통째로 다시 읽음", "sm b hot", "start"),
      "Firebase 는 읽은 횟수만큼 청구서가 바로 움직이고 Supabase 는 플랜 안에서 비교적 예측됩니다.",
      MS
    ),
    play(
      N,
      t => {
        const q = seg(t, 0, 0.5);
        const bx = at(
          [
            [420, 0],
            [516, 0],
            [420, 0],
          ],
          seg(t, 0.3, 0.7)
        )[0];
        const ch = (y: number, name: string) =>
          rect(bx - 40, y, 80, 24, "bluebox", 12) +
          text(bx, y + 16, name, "sm inv");
        return (
          plan(16, "Supabase Free", seg(t, 0.55, 0.7)) +
          Array.from({ length: 7 }, (_, i) =>
            rect(46 + i * 36, 150, 28, 28, i < q * 7 ? "bluebox" : "box", 4)
          ).join("") +
          text(166, 196, "1주 비활동", "sm mut") +
          (t > 0.7 ? text(166, 118, "정지", "h hot") : "") +
          node(364, 50, 300, 150) +
          text(514, 72, "Firebase Spark", "h") +
          node(560, 80, 12, 100, false, 3) +
          text(566, 196, "Blaze 필요", "sm b") +
          ch(96, "Storage") +
          ch(136, "Functions") +
          (t > 0.8
            ? text(514, 236, "Blaze · 함수 200만/월 무료", "sm mut")
            : "")
        );
      },
      "무료 플랜은 Supabase 가 방치하면 정지되고 Firebase 는 Storage 와 Functions 를 쓸 수 없습니다.",
      MS
    ),
  ],
};
