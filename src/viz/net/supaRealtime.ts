import { arrow, circle, rect, text, type NetViz } from "./svg.ts";
import { at, dotAt, node, play, seg } from "./supaKit.ts";

const N = 12;
const app = (x: number, cy: number, label: string, on = false) =>
  node(x, cy - 18, 64, 36, on) + text(x + 32, cy + 4, label, "b");
const sq = (pts: [number, number][], t: number) => {
  const [x, y] = at(pts, t);
  return rect(x - 5, y - 5, 10, 10, "bluebox", 2);
};

const three = (t: number) => {
  const cy = [66, 136, 206];
  const a = seg(t, 0, 0.45);
  const b = seg(t, 0.3, 0.7);
  const c = seg(t, 0.55, 1);
  const wire = (y: number) => arrow(234, y, 552, y, "wire faint");
  return (
    text(16, cy[0] + 4, "Broadcast", "h", "start") +
    text(16, cy[1] + 4, "Presence", "h", "start") +
    text(16, cy[2] + 4, "Postgres Changes", "h", "start") +
    wire(cy[0]) +
    arrow(234, cy[1], 360, cy[1], "wire faint") +
    arrow(552, cy[1], 476, cy[1], "wire faint") +
    wire(cy[2]) +
    (a > 0
      ? dotAt(
          [
            [234, cy[0]],
            [556, cy[0]],
          ],
          a
        )
      : "") +
    (b > 0
      ? dotAt(
          [
            [234, cy[1]],
            [360, cy[1]],
          ],
          b,
          "bluebox"
        ) +
        dotAt(
          [
            [552, cy[1]],
            [476, cy[1]],
          ],
          b,
          "bluebox"
        )
      : "") +
    (c > 0
      ? dotAt(
          [
            [234, cy[2]],
            [556, cy[2]],
          ],
          c
        )
      : "") +
    app(170, cy[0], "앱") +
    app(556, cy[0], "앱", a >= 1) +
    app(170, cy[1], "앱") +
    app(556, cy[1], "앱") +
    node(362, cy[1] - 24, 112, 48, b >= 1) +
    text(418, cy[1] - 8, "공유 상태", "sm b") +
    rect(388, cy[1] + 2, 16, 12, b >= 0.5 ? "bluebox" : "off", 3) +
    rect(432, cy[1] + 2, 16, 12, b >= 1 ? "bluebox" : "off", 3) +
    app(170, cy[2], "테이블", c > 0 && c < 0.2) +
    app(556, cy[2], "앱", c >= 1) +
    node(362, cy[0] - 18, 112, 36, a > 0.4 && a < 0.75) +
    text(418, cy[0] + 4, "Realtime", "sm b") +
    node(362, cy[2] - 18, 112, 36, c > 0.4 && c < 0.75) +
    text(418, cy[2] + 4, "Realtime", "sm b")
  );
};

const alter = (k: number) => {
  if (k <= 0) return "";
  const [x, y] = at(
    [
      [104, 104],
      [205, 104],
      [104, 104],
    ],
    k
  );
  return (
    rect(x - 24, y - 9, 48, 18, "act", 4) + text(x, y + 4, "ALTER", "sm inv")
  );
};

const locked = (t: number) => {
  const l1 = 70;
  const l2 = 180;
  const d = seg(t, 0, 0.8);
  const x = at(
    [
      [80, l1],
      [168, l1],
      [300, l1],
    ],
    d
  )[0];
  return (
    arrow(80, l1, 168, l1, "wire faint") +
    arrow(80, l2, 552, l2, "wire faint") +
    rect(230, l1 - 44, 300, 88, "off") +
    dotAt(
      [
        [80, l1],
        [168, l1],
        [300, l1],
      ],
      d
    ) +
    sq(
      [
        [80, l2],
        [556, l2],
      ],
      seg(t, 0.1, 1)
    ) +
    app(16, l1, "앱") +
    node(170, l1 - 26, 14, 52, x > 160 && x < 190, 3) +
    text(177, l1 - 34, "RLS 정책", "sm b") +
    text(380, l1 - 28, "realtime 스키마 수정 불가", "sm b") +
    text(380, l1 + 38, "2026-07-14", "sm mut") +
    node(300, l1 - 12, 160, 30, d >= 1) +
    text(380, l1 + 8, "realtime.messages", "sm b") +
    app(16, l2, "앱") +
    app(556, l2, "앱", t >= 1) +
    text(
      320,
      l2 - 22,
      "Broadcast 바이너리 페이로드 · 2026-06-11",
      "sm b blue"
    ) +
    alter(seg(t, 0.15, 0.85))
  );
};

const listener = (t: number) => {
  const rows = [0.25, 0.5, 0.75].map(k => seg(t, k - 0.2, k));
  return (
    text(90, 36, "Firestore · Realtime Database", "h") +
    arrow(170, 130, 396, 130, "wire blue") +
    text(283, 118, "addSnapshotListener", "sm mono blue") +
    [0, 1, 2]
      .map(i => {
        const p = seg(t, i * 0.25, i * 0.25 + 0.3);
        return p > 0 && p < 1
          ? dotAt(
              [
                [170, 130],
                [420, 130],
              ],
              p
            )
          : "";
      })
      .join("") +
    node(16, 60, 150, 140) +
    text(91, 80, "문서", "b") +
    [0, 1, 2]
      .map(i =>
        rect(
          30,
          92 + i * 30,
          122,
          20,
          seg(t, i * 0.25, i * 0.25 + 0.1) > 0 &&
            seg(t, i * 0.25 + 0.3, i * 0.25 + 0.4) < 1 &&
            rows[i] < 1
            ? "cmp"
            : "box",
          4
        )
      )
      .join("") +
    node(400, 40, 264, 180) +
    text(532, 62, "앱 SDK", "h") +
    rect(414, 74, 112, 24, "bluebox", 12) +
    text(470, 90, "오프라인 캐시", "sm inv") +
    rect(538, 74, 112, 24, "bluebox", 12) +
    text(594, 90, "재연결", "sm inv") +
    [0, 1, 2]
      .map(
        i =>
          rect(414, 112 + i * 32, 236, 24, rows[i] >= 1 ? "cmp" : "off", 4) +
          (rows[i] >= 1
            ? text(532, 128 + i * 32, "콜백 " + (i + 1), "sm b")
            : "")
      )
      .join("")
  );
};

const subway = (t: number) => {
  const lane = (y: number, fire: boolean) => {
    const resume = fire ? t > 0.62 : t > 0.85;
    const rec = !fire && t > 0.62 && t <= 0.85;
    const stale = t > 0.3 && !resume;
    const dots = [0, 1, 2]
      .map(k => {
        const x = 106 + ((t * 1.6 + k / 3) % 1) * 320;
        const stop = 184 - k * 12;
        return circle(
          stale && x > stop ? stop : x,
          y,
          5,
          fire ? "act" : "bluebox"
        );
      })
      .join("");
    return (
      text(16, y - 30, fire ? "Firebase" : "Supabase", "h", "start") +
      rect(190, y - 20, 140, 40, stale ? "off" : "soft") +
      dots +
      (rec
        ? dotAt(
            [
              [430, y],
              [106, y],
              [430, y],
            ],
            seg(t, 0.62, 0.85),
            "act"
          )
        : "") +
      text(260, y - 26, stale ? "끊김" : "지하철", "sm mut") +
      node(16, y - 18, 90, 36) +
      text(61, y + 4, "서버", "b") +
      node(430, y - 30, 234, 60) +
      (fire
        ? rect(440, y - 22, 84, 20, "bluebox", 10) +
          text(482, y - 8, "SDK 캐시", "sm inv")
        : rect(440, y - 22, 124, 20, rec ? "bluebox" : "soft", 10) +
          text(502, y - 8, "복구 · 캐시는 앱", rec ? "sm inv" : "sm mut")) +
      rect(578, y - 22, 76, 44, fire || !stale ? "cmp" : "soft", 4) +
      text(616, y + 4, "목록", "sm b")
    );
  };
  return lane(70, true) + lane(170, false);
};

export const viz: NetViz = {
  title: "Supabase Realtime 세 가지와 Firebase 실시간 리스너",
  label:
    "Supabase Realtime 의 Broadcast, Presence, Postgres Changes 와 Firebase 실시간 리스너, 모바일 연결 복구 책임을 비교한 과정",
  W: 680,
  H: 250,
  scenes: () => [
    play(
      14,
      three,
      "Supabase Realtime 은 클라이언트 메시지, 공유 상태, 테이블 변경으로 나뉩니다."
    ),
    play(
      N,
      locked,
      "올해 realtime 스키마는 수정이 막혔어도 RLS 정책은 쓰이고 Broadcast 는 바이너리를 받습니다."
    ),
    play(
      N,
      listener,
      "Firebase 는 리스너 하나로 변경이 콜백으로 오고 캐시와 재연결이 SDK 안에 있습니다."
    ),
    play(
      16,
      subway,
      "연결이 끊기면 Firebase 목록은 캐시로 버티고, Supabase 는 복구와 캐시를 앱이 더 책임집니다."
    ),
  ],
};
