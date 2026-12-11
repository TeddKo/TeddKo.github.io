import {
  circle,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];

export const NARROW: [string, number][] = [
  ["SearchRepository", 1],
  ["ReadingStatsRepository", 3],
  ["ReaderRepository", 4],
  ["BookmarkRepository", 4],
];
export const TOTAL = 24;
export const DEFAULTS = 16;
export const USED = [
  "observeRecentDocuments",
  "getDocumentCover",
  "setDocumentsBookmarked",
  "setDocumentsFolder",
  "renameFolder",
  "clearFolder",
  "deleteDocuments",
];

export const hasDefault = (i: number) => i % 3 !== 2;
export const USED_IDX = [2, 4, 6, 9, 13, 16, 19];
const CX = (i: number) => 288 + (i % 6) * 64;
const CY = (i: number) => 60 + Math.floor(i / 6) * 42;
const cell = (i: number, cls: string) => rect(CX(i), CY(i), 56, 34, cls, 5);
const walk = (pts: Pt[], n: number) =>
  moveAlong(pts, n, (x, y) => [x, y] as Pt);
const dot = (p: Pt) => circle(p[0], p[1], 6, "act");
const head = (s: string) => text(16, 20, s, "h", "start");
const sc = (caption: string, steps: string[], stepMs = 100): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

function scene1(): Scene {
  const frame = (t: number, d: Pt | null, hit: boolean) => {
    let g = head("관심사별 인터페이스");
    NARROW.forEach(([name, n], i) => {
      const x = 16 + i * 166;
      const dim = i === 3;
      g +=
        rect(x, 40, 156, 120, hit && i === 1 ? "cmp" : dim ? "off" : "box", 8) +
        text(x + 78, 60, name, "sm b");
      for (let k = 0; k < n; k++)
        g += rect(x + 14, 72 + k * 20, 128, 16, k < t ? "bluebox" : "panel", 3);
      g += text(x + 78, 176, "멤버 " + n, "sm mut");
    });
    g += text(592, 196, "참조 없음", "sm mut");
    g +=
      rect(180, 214, 300, 34, "box", 6) +
      text(330, 235, "DocumentInfoViewModel", "sm b");
    return g + (d ? dot(d) : "");
  };
  const steps = [0, 1, 2, 3, 4].map(t => frame(t, null, false));
  walk(
    [
      [260, 212],
      [260, 164],
    ],
    5
  ).forEach(p => steps.push(frame(4, p, false)));
  steps.push(frame(4, null, true));
  return sc(
    "저장소 인터페이스가 관심사별로 갈라져 있어 DocumentInfoViewModel 은 북마크 저장소를 참조하지 않습니다.",
    steps
  );
}

const left = (title: string, body: string) =>
  rect(16, 40, 190, 200, "box", 8) + text(111, 60, title, "sm b") + body;

function scene2(): Scene {
  const frame = (n: number, k: number) => {
    let g = head("DocumentRepository 의 멤버");
    for (let i = 0; i < n; i++)
      g += cell(i, i < k && hasDefault(i) ? "bluebox" : "box");
    g += left(
      "DocumentRepository",
      text(111, 120, "멤버 " + n + " / " + TOTAL, "sm hot b") +
        rect(36, 160, 22, 16, "bluebox", 3) +
        text(68, 173, "기본 구현 있음 " + DEFAULTS, "sm", "start") +
        rect(36, 190, 22, 16, "box", 3) +
        text(68, 203, "기본 구현 없음 " + (TOTAL - DEFAULTS), "sm", "start")
    );
    return g;
  };
  const steps = [0, 4, 8, 12, 16, 20, 24].map(n => frame(n, 0));
  [6, 12, 18, 24].forEach(k => steps.push(frame(TOTAL, k)));
  return sc(
    "DocumentRepository 에는 멤버 24개가 있고 그중 16개에 기본 구현이 있습니다.",
    steps
  );
}

function scene3(): Scene {
  const chipY = (k: number) => 72 + k * 21;
  const frame = (got: number, link: boolean, d: Pt | null, cur: number) => {
    let g =
      head("HomeViewModel 이 쓰는 멤버") +
      rect(276, 48, 396, 184, link ? "cmp" : "panel", 8);
    for (let i = 0; i < TOTAL; i++) {
      const used = USED_IDX.indexOf(i);
      g += cell(
        i,
        used >= 0 && (used < got || used === cur)
          ? "act"
          : got === USED.length
            ? "off"
            : "box"
      );
    }
    g += left("HomeViewModel", "");
    for (let k = 0; k < got; k++)
      g +=
        rect(28, chipY(k), 166, 18, "cmp", 4) +
        text(111, chipY(k) + 13, USED[k], "sm");
    g += text(111, 234, "쓰는 멤버 " + got + " / " + TOTAL, "sm hot b");
    return g + (d ? dot(d) : "");
  };
  const steps: string[] = [frame(0, false, null, -1)];
  walk(
    [
      [208, 140],
      [274, 140],
    ],
    4
  ).forEach(p => steps.push(frame(0, false, p, -1)));
  steps.push(frame(0, true, null, -1));
  USED_IDX.forEach((idx, k) => {
    walk(
      [
        [CX(idx), CY(idx) + 17],
        [196, chipY(k) + 9],
      ],
      3
    ).forEach(p => steps.push(frame(k, true, p, k)));
    steps.push(frame(k + 1, true, null, -1));
  });
  return sc(
    "HomeViewModel 은 DocumentRepository 의 24개 멤버 중 7개만 씁니다.",
    steps,
    80
  );
}

function scene4(): Scene {
  const none = [...Array(TOTAL).keys()].filter(i => !hasDefault(i));
  const frame = (got: number, d: Pt | null, cur: number) => {
    let g = head("테스트용 가짜 구현");
    for (let i = 0; i < TOTAL; i++) {
      const k = none.indexOf(i);
      g += cell(i, k < 0 ? "bluebox" : k < got || k === cur ? "cmp" : "box");
    }
    g += left(
      "DocumentInfoViewModelTest",
      rect(28, 100, 166, 30, "cmp", 5) +
        text(111, 119, "FakeDocumentRepository", "sm b") +
        text(111, 170, "덮어쓴 멤버 " + got + " / " + none.length, "sm hot b")
    );
    return g + (d ? dot(d) : "");
  };
  const steps: string[] = [frame(0, null, -1)];
  none.forEach((idx, k) => {
    walk(
      [
        [CX(idx), CY(idx) + 17],
        [196, 115],
      ],
      2
    ).forEach(p => steps.push(frame(k, p, k)));
    steps.push(frame(k + 1, null, -1));
  });
  return sc(
    "FakeDocumentRepository 는 기본 구현이 없는 8개만 덮어쓰면 됩니다.",
    steps,
    70
  );
}

export const viz: NetViz = {
  title: "ISP: 클라이언트가 쓰는 만큼만 의존하는가",
  label:
    "관심사별로 좁은 저장소 인터페이스, 멤버 24개 중 기본 구현 16개인 DocumentRepository, HomeViewModel 이 쓰는 7개, 가짜 구현이 덮어쓰는 8개",
  W: 680,
  H: 260,
  scenes: () => [scene1(), scene2(), scene3(), scene4()],
};
