import { circle, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { at, node, scene, wire, wireArrow, type Pt } from "./fsfmKit.ts";

type St = {
  hl?: number;
  heart?: number;
  drift?: number;
  ids?: number;
  tab?: number;
  dots?: Pt[];
  label?: string;
};

const HEART: Pt = [156, 97];
const TAP: Pt[] = [HEART, [180, 75], [225, 75]];
const TO_DB: Pt[] = [
  [349, 75],
  [395, 75],
  [465, 75],
  [510, 75],
];
const STREAM_A: Pt[] = [
  [590, 150],
  [590, 190],
  [270, 190],
  [270, 140],
];
const STREAM_B: Pt[] = [
  [590, 150],
  [590, 190],
  [304, 190],
  [304, 216],
];
const BACK: Pt[] = [
  [225, 126],
  [196, 126],
  [196, 97],
  [163, 97],
];
const TAB: Pt[] = [
  [225, 235],
  [184, 235],
];

const row = (x: number, y: number, w: number, label: string, cls = "box") =>
  rect(x, y, w, 22, cls, 4) + text(x + 8, y + 15, label, "sm", "start");

function draw(s: St): string {
  const heart = s.heart ?? 0;
  let g =
    rect(10, 30, 170, 120, "panel", 8) + text(95, 46, "검색 목록", "b sm");
  for (let i = 0; i < 3; i++) {
    const y = 56 + i * 30;
    g += row(20, y, 150, "Repository " + (i + 1), s.hl === i ? "cmp" : "box");
    g += circle(HEART[0], y + 11, 6, i === 1 && heart >= 0.5 ? "act" : "box");
  }
  g +=
    rect(510, 30, 160, 120, "panel", 8) +
    text(590, 46, "drift (SQLite)", "b sm");
  for (let i = 0; i < 3; i++) g += rect(522, 58 + i * 28, 136, 22, "panel", 4);
  if (s.drift)
    g +=
      rect(522, 58, 136 * s.drift, 22, "bluebox", 4) +
      (s.drift > 0.6 ? text(590, 73, "repoId 2", "sm b inv") : "");
  g +=
    rect(10, 200, 170, 90, "panel", 8) + text(95, 216, "즐겨찾기 탭", "b sm");
  if (s.tab) g += row(20, 226, 150, "Repository 2", "cmp");
  g += node(225, 70, 124, 34, "SearchViewModel");
  g += node(395, 70, 70, 34, "UseCase");
  g += node(225, 218, 124, 34, "FavoritesViewModel");
  g +=
    rect(225, 114, 124, 24, "panel", 4) +
    text(231, 130, "favoriteIds", "sm mut", "start");
  if (s.ids)
    g += rect(318, 118, 24, 16, "bluebox", 3) + text(330, 130, "2", "sm b inv");
  g +=
    wireArrow(TAP.slice(1), "wire") +
    wireArrow(TO_DB.slice(0, 2), "wire") +
    wireArrow(TO_DB.slice(2), "wire");
  g +=
    wire(STREAM_A.slice(0, 3), "wire dash") +
    wireArrow(STREAM_A.slice(2), "wire") +
    wireArrow(STREAM_B.slice(2), "wire") +
    circle(304, 190, 3.5, "bluebox");
  g += wireArrow(BACK, "wire dash") + wireArrow(TAB, "wire");
  g += text(450, 184, "id 스트림", "sm mut");
  if (s.label) g += s.label;
  for (const [x, y] of s.dots ?? []) g += circle(x, y, 5, "act");
  return g;
}

const lab = (x: number, t: string) => text(x, 62, t, "sm hot b");
const dotAlong = (p: Pt[], t: number) => [at(p, t * 0.9)];

export const viz: NetViz = {
  title: "하트 한 번이 목록과 즐겨찾기 탭에 닿는 길 (예시 값)",
  label:
    "하트 탭이 drift 에 저장되고 id 스트림이 검색 목록의 하트와 즐겨찾기 탭을 갱신하며 다시 누르면 삭제되는 흐름",
  W: 680,
  H: 302,
  scenes(): Scene[] {
    const s1 = [...tween(5, t => draw({ hl: 1, dots: dotAlong(TAP, t) }))];
    const s2 = [
      ...tween(5, t =>
        draw({
          hl: 1,
          label: lab(430, "추가"),
          dots: dotAlong(TO_DB, t),
        })
      ),
      draw({ hl: 1, drift: 1, label: lab(430, "추가") }),
    ];
    const s3 = tween(8, t =>
      draw({
        hl: 1,
        drift: 1,
        dots: [at(STREAM_A, t * 0.9), at(STREAM_B, t * 0.9)],
      })
    );
    const s4 = [
      draw({ hl: 1, drift: 1, ids: 1 }),
      ...tween(6, t =>
        draw({
          hl: 1,
          drift: 1,
          ids: 1,
          heart: t >= 1 ? 1 : 0,
          tab: t >= 1 ? 1 : 0,
          dots: t >= 1 ? [] : [at(BACK, t * 0.9), at(TAB, t * 0.9)],
        })
      ),
    ];
    const s5 = [
      ...tween(6, t =>
        draw({
          hl: 1,
          heart: 1,
          drift: 1,
          ids: 1,
          tab: 1,
          label: lab(430, "삭제"),
          dots: dotAlong([HEART, [180, 75], [225, 75], ...TO_DB], t),
        })
      ),
      ...tween(2, t =>
        draw({
          hl: 1,
          heart: 1,
          drift: 1 - t,
          ids: 1,
          tab: 1,
          label: lab(430, "삭제"),
        })
      ),
      ...tween(5, t =>
        draw({
          hl: 1,
          heart: 1,
          drift: 0,
          ids: 1,
          tab: 1,
          dots: [at(STREAM_A, t * 0.9), at(STREAM_B, t * 0.9)],
        })
      ),
      draw({ hl: 1 }),
    ];
    return [
      scene(
        "하트 탭이 SearchViewModel 로 가도 목록의 하트는 그대로입니다.",
        s1,
        100
      ),
      scene(
        "favoriteIds 에 R2 가 없어서 추가 UseCase 가 repoId 2 를 drift 에 저장합니다.",
        s2,
        100
      ),
      scene("drift 가 새 id 목록을 스트림으로 내보냅니다.", s3, 100),
      scene(
        "스트림을 받은 쪽에서 R2 의 하트가 채워지고 즐겨찾기 탭에도 R2 가 들어옵니다.",
        s4,
        100
      ),
      scene(
        "다시 누르면 삭제 UseCase 가 repoId 2 를 지우고 같은 스트림으로 하트와 탭이 비워집니다.",
        s5,
        100
      ),
    ];
  },
};
