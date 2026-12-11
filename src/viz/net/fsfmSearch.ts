import {
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { at, node, scene, type Pt } from "./fsfmKit.ts";

const BOXES: [number, number, string][] = [
  [8, 92, "SearchScreen"],
  [118, 116, "SearchViewModel"],
  [252, 76, "UseCase"],
  [346, 146, "SearchRepositoryImpl"],
  [520, 152, "GitHub API (dio)"],
];
const CX = BOXES.map(([x, w]) => x + w / 2);
const TY = 104;
const track = (a: number, b: number): Pt[] => [
  [CX[a], TY],
  [CX[b], TY],
];

type Chip = { x: number; kind: "q" | "json" | "repo" };

type St = {
  chips?: Chip[];
  bar?: number;
  rows?: number;
  thumb?: number;
  note?: string;
  wrap?: number;
  fav?: boolean;
  heart?: number;
};

const chip = (c: Chip) =>
  c.kind === "q"
    ? circle(c.x, TY, 6, "act")
    : rect(c.x - 8, TY - 6, 16, 12, c.kind === "json" ? "bluebox" : "act", 3);

function draw(s: St): string {
  const xs = (s.chips ?? []).map(c => c.x);
  let g = line(CX[0], TY, CX[4], TY, "wire faint");
  BOXES.forEach(([x, w, name], i) => {
    const lit = xs.some(cx => Math.abs(cx - CX[i]) < 12);
    g += line(CX[i], 74, CX[i], TY, "wire faint");
    g += node(x, 40, w, 34, name, lit ? "cmp" : "box");
  });
  if (s.wrap) g += rect(s.wrap - 38, TY - 13, 76, 26, "cmp", 8);
  for (const c of s.chips ?? []) g += chip(c);
  if (s.bar !== undefined) {
    g += rect(14, 82, 88, 6, "panel", 3);
    if (s.bar > 0) g += rect(14, 82, 88 * s.bar, 6, "act", 3);
    g += text(10, 124, "300ms 타이머 (화면 State)", "sm mut", "start");
  }
  const rows = s.rows ?? 0;
  {
    g += rect(10, 136, 300, 118, "panel", 8);
    for (let i = 0; i < Math.min(rows, 4); i++)
      g +=
        rect(20, 146 + i * 26, 250, 20, "box", 4) +
        text(30, 160 + i * 26, "Repository " + (i + 1), "sm", "start");
    g += rect(288, 146, 6, 98, "panel", 3);
    const top = 146 + (s.thumb ?? 0) * 74;
    g += rect(288, top, 6, 24, "act", 3);
    if (s.thumb !== undefined)
      g +=
        line(282, 146 + 0.9 * 98, 300, 146 + 0.9 * 98, "wire dash") +
        text(322, 146 + 0.9 * 98 + 4, "90%", "sm hot b", "start");
  }
  for (let i = 0; i < Math.min(rows, 4); i++)
    g += circle(256, 156 + i * 26, 5, s.heart === i ? "act" : "box");
  if (s.fav)
    g +=
      rect(CX[1] - 46, 112, 92, 18, "panel", 4) +
      text(CX[1] - 40, 125, "favoriteIds", "sm mut", "start") +
      rect(CX[1] + 22, 115, 18, 12, "bluebox", 3) +
      text(CX[1] + 31, 125, "2", "sm b inv");
  if (s.note) g += s.note;
  return g;
}

const dropDot = (y: number) => circle(CX[0], y, 5, "act");

export const viz: NetViz = {
  title: "검색어 입력부터 목록이 채워지기까지",
  label:
    "검색어가 SearchScreen 에서 GitHub API 까지 가고 응답이 Repository 목록으로 돌아와 favoriteIds 와 대조해 하트가 채워지며 스크롤 90% 에서 다음 페이지를 요청하는 흐름",
  W: 680,
  H: 266,
  scenes(): Scene[] {
    const s1 = [
      draw({ bar: 0, note: dropDot(18) }),
      draw({ bar: 0, note: dropDot(30) }),
      draw({ bar: 0.5 }),
      draw({ bar: 0.5, note: dropDot(18) }),
      draw({ bar: 0, note: dropDot(30) }),
      draw({ bar: 0.4 }),
      draw({ bar: 0.4, note: dropDot(18) }),
      draw({ bar: 0, note: dropDot(30) }),
      draw({ bar: 0.6 }),
      draw({ bar: 1, chips: [{ x: CX[0], kind: "q" }] }),
    ];
    const s2 = tween(10, t => {
      const x = at(
        [
          [CX[0], TY],
          [CX[1], TY],
          [CX[2], TY],
          [CX[3], TY],
          [CX[4], TY],
        ],
        t
      )[0];
      return draw({
        chips: [{ x, kind: "q" }],
        note:
          x > CX[3] - 20
            ? text(
                672,
                124,
                "GET /search/repositories · per_page 30",
                "sm mut",
                "end"
              )
            : "",
      });
    });
    const trio = (x: number, kind: "json" | "repo"): Chip[] =>
      [-14, 0, 14].map(d => ({ x: x + d, kind }));
    const back = (
      a: number,
      b: number,
      n: number,
      kind: "json" | "repo",
      extra: (x: number) => St = () => ({})
    ) =>
      tween(n, t => {
        const x = at(track(a, b), t)[0];
        return draw({ chips: trio(x, kind), ...extra(x) });
      });
    const mapNote = text(CX[3], 124, "mapper toData()", "sm mut");
    const s3 = [
      ...back(4, 3, 3, "json"),
      draw({ chips: trio(CX[3], "repo"), note: mapNote }),
      ...back(3, 1, 5, "repo", x => ({
        wrap: x,
        note: text(324, 130, "Result.success", "sm hot b"),
      })),
    ];
    const s4 = [
      ...back(1, 0, 2, "repo"),
      ...[1, 2, 3, 4].map(rows =>
        draw({ rows, note: text(330, 150, "per_page 30", "sm mut", "start") })
      ),
    ];
    const FAV: Pt[] = [
      [CX[1] + 31, 130],
      [CX[1] + 31, 182],
      [250, 182],
    ];
    const sf = [
      draw({ rows: 4, fav: true }),
      ...tween(5, t =>
        draw({
          rows: 4,
          fav: true,
          note: circle(...at(FAV, t * 0.95), 5, "act"),
        })
      ),
      draw({ rows: 4, fav: true, heart: 1 }),
      draw({ rows: 4, fav: true, heart: 1 }),
    ];
    const s5 = [
      ...tween(4, t => draw({ rows: 4, thumb: t * 0.9 })),
      ...tween(5, t => {
        const x = at(track(0, 3), t)[0];
        return draw({
          rows: 4,
          thumb: 0.9,
          chips: [{ x, kind: "q" }],
          note: text(467, 124, "다음 페이지", "sm hot b"),
        });
      }),
    ];
    return [
      scene(
        "글자를 칠 때마다 타이머가 다시 차고, 가득 차면 검색어가 나갑니다.",
        s1,
        100
      ),
      scene(
        "검색어가 SearchViewModel, UseCase, SearchRepositoryImpl 을 지나 GitHub API 로 갑니다.",
        s2,
        100
      ),
      scene(
        "응답 목록이 mapper 를 거쳐 Result.success 에 담겨 돌아옵니다.",
        s3,
        100
      ),
      scene("한 페이지 분량이 화면 목록에 채워집니다.", s4, 100),
      scene("favoriteIds 와 대조해 일치하는 행의 하트가 채워집니다.", sf, 120),
      scene(
        "스크롤이 90% 에 닿으면 다음 페이지 요청이 다시 나갑니다.",
        s5,
        100
      ),
    ];
  },
};
