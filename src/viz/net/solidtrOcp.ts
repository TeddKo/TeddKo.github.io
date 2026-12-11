import {
  circle,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
type Box = [number, number, number, number];

export const FORMATS = ["TXT", "EPUB", "PDF", "CBZ", "IMAGE", "UNKNOWN"];
export const TOUCHES = [
  "DocumentFormat",
  "DocumentFormatDetector",
  "when 분기",
  "생성자 인자",
  "getDocumentCover",
  "DocumentCoverStore.extract",
  "정보 화면 레이블 when",
];

const dot = (p: Pt, cls = "act") => circle(p[0], p[1], 6, cls);
const walk = (pts: Pt[], n: number) =>
  moveAlong(pts, n, (x, y) => [x, y] as Pt);
const sc = (caption: string, steps: string[], stepMs = 90): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});
const head = (s: string) => text(16, 20, s, "h", "start");
const chip = (b: Box, label: string, cls = "box", tcls = "sm") =>
  rect(b[0], b[1], b[2], b[3], cls, 5) +
  text(b[0] + b[2] / 2, b[1] + b[3] / 2 + 4, label, tcls);

const SOCK: Box = [36, 142, 174, 52];
const AND: Box = [262, 90, 200, 34];
const IOS: Box = [262, 150, 200, 34];
const NEW: Box = [262, 210, 200, 34];
const ROW_Y = [107, 167, 227];

function plug(o: {
  badge: string;
  filled: string;
  on: number;
  newChip: boolean;
  d: Pt | null;
}) {
  const full = o.filled !== "";
  let g =
    head("PdfDocumentParser 에 꽂기") +
    rect(16, 60, 214, 200, "box", 8) +
    text(123, 80, "PdfDocumentParser", "b") +
    rect(SOCK[0], SOCK[1], SOCK[2], SOCK[3], full ? "cmp" : "off", 6) +
    text(123, 162, "PdfMetadataReader", "sm b") +
    text(
      123,
      182,
      full ? o.filled : "비어 있음",
      full ? "sm hot b" : "sm mut"
    ) +
    text(123, 238, "파서 코드는 그대로", "sm mut") +
    rect(494, 50, 170, 190, "box", 8) +
    text(579, 72, "defaultPdfMetadataReader()", "sm b") +
    text(579, 90, "expect", "sm mut") +
    rect(514, 110, 130, 30, "box", 6) +
    text(579, 130, o.badge, "sm b");
  g += chip(AND, "AndroidPdfMetadataReader", o.on === 0 ? "cmp" : "box");
  g += text(AND[0], AND[1] - 5, "androidMain actual", "sm mut", "start");
  g += chip(IOS, "IosPdfMetadataReader", o.on === 1 ? "cmp" : "box");
  g += text(IOS[0], IOS[1] - 5, "iosMain actual", "sm mut", "start");
  if (o.newChip) {
    g += chip(NEW, "새 플랫폼 구현", o.on === 2 ? "cmp" : "soft");
    g += text(NEW[0], NEW[1] - 5, "새 파일", "sm hot", "start");
  }
  return g + (o.d ? dot(o.d) : "");
}

const hop = (i: number): Pt[][] => [
  [
    [514, 125],
    [464, ROW_Y[i]],
  ],
  [
    [260, ROW_Y[i]],
    [212, 168],
  ],
];

function plugScene(
  caption: string,
  badge: string,
  idx: number,
  prev: string,
  filled: string,
  newChip: boolean
): Scene {
  const base = { badge, newChip };
  const steps: string[] = [];
  if (prev) {
    steps.push(plug({ ...base, filled: prev, on: -1, d: null }));
    steps.push(plug({ ...base, filled: "", on: -1, d: null }));
  } else steps.push(plug({ ...base, filled: "", on: -1, d: null }));
  for (const p of walk(hop(idx)[0], 4))
    steps.push(plug({ ...base, filled: "", on: -1, d: p }));
  for (const p of walk(hop(idx)[1], 4))
    steps.push(plug({ ...base, filled: "", on: idx, d: p }));
  steps.push(plug({ ...base, filled, on: idx, d: null }));
  return sc(caption, steps);
}

const WY = (i: number) => 52 + i * 34;
const PARSERS = [
  "TXT 파서",
  "EPUB 파서",
  "PDF 파서",
  "CBZ 파서",
  "IMAGE 파서",
  "IllegalArgumentException",
];

function router(hit: number, d: Pt | null) {
  let g = head("importDocument 의 when") + rect(16, 34, 170, 232, "box", 8);
  FORMATS.forEach((f, i) => {
    g +=
      rect(28, WY(i) + 8, 146, 26, i === hit ? "cmp" : "box", 5) +
      text(101, WY(i) + 26, f, "sm b") +
      line(
        176,
        WY(i) + 21,
        288,
        WY(i) + 21,
        i === hit ? "wire hot" : "wire faint"
      ) +
      rect(
        290,
        WY(i) + 8,
        170,
        26,
        i === hit ? "cmp" : i === 5 ? "off" : "box",
        5
      ) +
      text(375, WY(i) + 26, PARSERS[i], "sm");
  });
  g += text(472, WY(0) + 26, "문자열", "sm mut", "start");
  g += text(
    472,
    WY(2) + 26,
    "위치 · 바이트",
    hit === 2 ? "sm hot b" : "sm mut",
    "start"
  );
  return g + (d ? dot(d) : "");
}

function scene4(): Scene {
  const steps = [
    router(-1, null),
    ...walk(
      [
        [8, 30],
        [8, WY(2) + 21],
        [26, WY(2) + 21],
      ],
      7
    ).map(p => router(-1, p)),
    ...walk(
      [
        [176, WY(2) + 21],
        [288, WY(2) + 21],
      ],
      4
    ).map(p => router(2, p)),
    router(2, null),
  ];
  return sc(
    "감지한 형식으로 when 이 갈리고, 다섯 파서는 인자도 서로 다릅니다.",
    steps
  );
}

const TY = (i: number) => 26 + i * 34;
function scene5(): Scene {
  const frame = (n: number, d: Pt | null) => {
    let g =
      head("새 문서 형식 하나") +
      chip([30, 120, 130, 34], "새 형식", "cmp", "sm b");
    TOUCHES.forEach((t, i) => {
      g +=
        rect(390, TY(i), 274, 28, i < n ? "cmp" : "box", 5) +
        text(527, TY(i) + 18, t, i < n ? "sm b" : "sm");
    });
    g += text(95, 200, "수정 " + n + " / " + TOUCHES.length, "sm hot b");
    return g + (d ? dot(d) : "");
  };
  const steps: string[] = [frame(0, null)];
  let from: Pt = [162, 137];
  for (let i = 0; i < TOUCHES.length; i++) {
    const to: Pt = [388, TY(i) + 14];
    const pts: Pt[] =
      i === 0 ? [from, to] : [from, [376, from[1]], [376, to[1]], to];
    const w = walk(pts, i === 0 ? 4 : 3);
    w.forEach((p, k) => steps.push(frame(k === w.length - 1 ? i + 1 : i, p)));
    from = to;
  }
  steps.push(frame(TOUCHES.length, null));
  return sc(
    "새 문서 형식 하나를 더하려면 일곱 곳을 차례로 고쳐야 합니다.",
    steps,
    60
  );
}

export const viz: NetViz = {
  title: "OCP: 새 구현을 더할 때 고치는 곳",
  label:
    "PdfMetadataReader 자리에 플랫폼별 구현이 꽂히는 모습과, 새 문서 형식을 더할 때 일곱 곳을 고쳐야 하는 모습",
  W: 680,
  H: 270,
  scenes: () => [
    plugScene(
      "expect 함수가 Android 구현을 고르면 파서의 PdfMetadataReader 자리에 꽂힙니다.",
      "Android",
      0,
      "",
      "AndroidPdfMetadataReader",
      false
    ),
    plugScene(
      "iOS 에서는 같은 자리에 IosPdfMetadataReader 가 꽂히고 파서 코드는 그대로입니다.",
      "iOS",
      1,
      "AndroidPdfMetadataReader",
      "IosPdfMetadataReader",
      false
    ),
    plugScene(
      "새 플랫폼 구현은 새 파일이 되어 같은 자리에 꽂힙니다.",
      "새 플랫폼",
      2,
      "IosPdfMetadataReader",
      "새 플랫폼 구현",
      true
    ),
    scene4(),
    scene5(),
  ],
};
