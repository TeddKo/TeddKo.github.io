import {
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];

export const SECTIONS: [number, number][] = [
  [40, 400],
  [410, 640],
];
export const EDGES_SMALL = [
  [40, 180, 320, 400],
  [410, 550, 640],
];
export const EDGES_LARGE = [
  [40, 140, 240, 340, 400],
  [410, 510, 610, 640],
];
export const PIN_X = 270;

/** x 위치가 속한 페이지의 전체 번호 (섹션을 이어 센 0 기준). */
export function pageOf(edges: number[][], x: number): number {
  let n = 0;
  for (const e of edges) {
    for (let i = 0; i < e.length - 1; i++, n++)
      if (x >= e[i] && x < e[i + 1]) return n;
  }
  return -1;
}

const TOP = [
  { x: 8, w: 100, l: "파일" },
  { x: 142, w: 100, l: "형식 판별" },
  { x: 276, w: 100, l: "파서" },
  { x: 410, w: 120, l: "ReaderSection" },
  { x: 564, w: 110, l: "페이지 엔진" },
];
const BAR_Y = 118;
const PG_Y = 182;

type St = {
  lit?: number;
  chip?: P;
  bars?: number;
  edges?: number[][];
  fill?: number;
  hi?: number;
  pin?: number;
  tags?: P[];
  font?: P;
};

const TAGS = ["검색", "읽던 위치", "책갈피"];

function draw(s: St): string {
  let g = "";
  TOP.forEach(
    (b, i) => (g += rect(b.x, 14, b.w, 32, s.lit === i ? "cmp" : "box", 6))
  );
  SECTIONS.forEach(([a, b]) => (g += rect(a, BAR_Y, b - a, 22, "panel", 3)));
  const bars = s.bars ?? 0;
  SECTIONS.forEach(([a, b]) => {
    if (bars > 0.01) g += rect(a, BAR_Y, (b - a) * bars, 22, "bluebox", 3);
  });
  if (s.edges && bars > 0.99)
    s.edges.forEach(e =>
      e.slice(1, -1).forEach(x => (g += line(x, BAR_Y, x, BAR_Y + 22, "wire")))
    );
  if (s.edges) {
    let n = 0;
    s.edges.forEach(e => {
      for (let i = 0; i < e.length - 1; i++, n++) {
        const w =
          (e[i + 1] - e[i] - 4) * Math.max(0, Math.min(1, (s.fill ?? 99) - n));
        if (w > 1)
          g += rect(e[i] + 2, PG_Y, w, 36, s.hi === n ? "cmp" : "box", 4);
      }
    });
  }
  if (s.pin !== undefined) {
    g += line(PIN_X, s.pin + 4, PIN_X, BAR_Y + 22, "wire hot");
    g += circle(PIN_X, s.pin, 5, "act");
  }
  if (s.chip) g += circle(s.chip[0], s.chip[1], 5, "act");
  if (s.font)
    g +=
      rect(s.font[0] - 32, s.font[1] - 11, 64, 22, "bluebox", 4) +
      text(s.font[0], s.font[1] + 4, "글꼴 +", "sm b inv");
  if (s.tags)
    s.tags.forEach(([x, y]) => {
      g += circle(x, y, 5, "act");
    });
  TOP.forEach(b => (g += text(b.x + b.w / 2, 34, b.l, "sm b")));
  g += text(40, 110, "섹션", "sm mut", "start");
  g += text(40, 174, "페이지", "sm mut", "start");
  if (s.pin !== undefined)
    g += text(PIN_X + 10, s.pin + 3, "텍스트 앵커", "sm b hot", "start");
  if (s.tags)
    s.tags.forEach(([x, y], i) => (g += text(x, y - 10, TAGS[i], "sm b")));
  return g;
}

const scene = (frames: St[], caption: string): Scene => ({
  svg: draw(frames[frames.length - 1]),
  steps: frames.map(draw),
  stepMs: 100,
  caption,
});

const arrive = (i: number) => TOP[i].x + TOP[i].w / 2;

export const viz: NetViz = {
  title: "문서가 페이지가 되는 길",
  label:
    "파일이 파서를 거쳐 ReaderSection 이 되고 페이지 엔진이 페이지로 나눈 뒤 글꼴을 키워도 텍스트 앵커가 같은 위치에 남는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const lit = (x: number) => TOP.findIndex(b => x >= b.x && x <= b.x + b.w);
    const run = moveAlong(
      [
        [arrive(0), 41],
        [arrive(3), 41],
      ],
      9,
      (x, y) => ({
        chip: [x, y] as P,
        lit: lit(x),
      })
    );
    const grow = tween(5, t => ({ lit: 3, bars: t }));
    const s1 = [...run, ...grow];

    const s2 = tween(10, t => ({
      lit: 4,
      bars: 1,
      edges: EDGES_SMALL,
      fill: t * 5,
    }));

    const drop = moveAlong(
      [
        [PIN_X, 62],
        [PIN_X, 104],
      ],
      5,
      (_, y) => ({
        bars: 1,
        edges: EDGES_SMALL,
        hi: pageOf(EDGES_SMALL, PIN_X),
        pin: y,
      })
    );

    const pad = (e: number[], n: number) => [
      ...e,
      ...Array(n - e.length).fill(e[e.length - 1]),
    ];
    const FONT: P = [90, 84];
    const base = { lit: 4, bars: 1, pin: 104 };
    const enter = tween(4, t => ({
      ...base,
      edges: EDGES_SMALL,
      hi: pageOf(EDGES_SMALL, PIN_X),
      font: [FONT[0], lerp(62, FONT[1], t)] as P,
    }));
    const s4 = [
      ...enter,
      ...tween(8, t => {
        const edges = EDGES_LARGE.map((e, k) =>
          e.map((v, i) => lerp(pad(EDGES_SMALL[k], e.length)[i], v, t))
        );
        return { ...base, edges, hi: pageOf(edges, PIN_X), font: FONT };
      }),
    ];

    const from = [100, 270, 520];
    const fly = tween(7, t => ({
      bars: 1,
      edges: EDGES_LARGE,
      tags: from.map((x, i) => [x, lerp(78, BAR_Y - 6, t)] as P),
    }));

    return [
      scene(
        s1,
        "파일 점이 형식 판별과 파서를 지나 ReaderSection 이 되어 평평한 텍스트 막대로 채워집니다."
      ),
      scene(
        s2,
        "페이지 엔진이 섹션 막대를 앞에서부터 잘라 페이지 칸을 채웁니다."
      ),
      scene(drop, "읽던 위치 핀이 섹션 막대 위의 한 지점에 꽂힙니다."),
      scene(
        s4,
        "글꼴을 키우면 페이지 경계가 옮겨 가고 핀은 같은 자리에 남아 다른 페이지 칸에 놓입니다."
      ),
      scene(
        fly,
        "검색, 읽던 위치, 책갈피 점이 모두 같은 섹션 막대의 위치로 내려앉습니다."
      ),
    ];
  },
};
