import {
  chip,
  fly,
  line,
  lerp,
  rect,
  scene,
  text,
  type Pt,
} from "./lsduKit.ts";
import type { NetViz } from "./svg.ts";

type Fresh = { head?: boolean; list?: boolean; side?: boolean; comp?: boolean };
type Row = "box" | "cmp" | null;
type St = {
  mode: "page" | "inertia";
  head: string;
  fresh: Fresh;
  rows: Row[];
  bars: number[];
  route?: boolean;
  tf?: boolean;
  ctrl?: boolean;
  db?: boolean;
  channel?: boolean;
};

const REGION = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  fresh?: boolean
) =>
  rect(x, y, w, h, fresh ? "cmp" : "panel", 6) +
  text(x + 8, y + 16, label, "sm mut", "start");

function draw(s: St, chips = ""): string {
  const f = s.fresh;
  let g = text(340, 16, s.head, "h");
  g += rect(10, 28, 300, 244, "panel", 8) + text(160, 48, "브라우저", "h");
  if (s.mode === "page") {
    g += REGION(28, 60, 264, 40, "헤더", f.head);
    g += REGION(28, 108, 172, 150, s.tf ? "turbo-frame" : "목록", f.list);
    g += REGION(208, 108, 84, 150, "사이드", f.side);
    s.rows.forEach((r, i) => {
      if (r) g += rect(40, 130 + i * 25, 148, 18, r, 4);
    });
    g += rect(220, 140, 60, 24, "box", 4);
  } else {
    g += rect(28, 60, 264, 198, f.comp ? "cmp" : "panel", 6);
    g += text(36, 76, "페이지 컴포넌트", "sm mut", "start");
    g += text(284, 76, "React · Vue · Svelte", "sm mut", "end");
    g +=
      rect(44, 90, 232, 120, "soft", 6) +
      text(52, 106, "props", "sm mut", "start");
    s.bars.forEach((h, i) => {
      g +=
        rect(56 + i * 72, 118, 64, 80, "box", 5) +
        rect(66 + i * 72, 190 - h, 44, h, "bluebox", 3);
    });
  }
  g += rect(40, 228, 56, 20, "box", 4) + text(68, 242, "링크", "sm b");
  g += rect(400, 28, 270, 244, "panel", 8) + text(535, 48, "서버", "h");
  if (s.mode === "page") {
    g +=
      rect(430, 62, 210, 38, s.ctrl ? "cmp" : "box", 6) +
      text(535, 86, "컨트롤러", "b");
    g +=
      rect(430, 112, 210, 34, "soft", 6) +
      text(535, 133, "화면 상태 없음", "sm mut");
  } else {
    g +=
      rect(430, 62, 210, 38, s.route ? "cmp" : "box", 6) +
      text(535, 86, "라우트", "b");
    g +=
      rect(430, 112, 210, 34, s.ctrl ? "cmp" : "box", 6) +
      text(535, 133, "컨트롤러", "b");
  }
  g +=
    rect(430, 160, 210, 44, s.db ? "cmp" : "box", 6) +
    text(535, 186, "세션 · DB", "b");
  if (s.channel) {
    g +=
      line(310, 130, 400, 130, "wire blue dash") +
      text(355, 120, "WebSocket · SSE", "sm blue");
  }
  return g + chips;
}

const REQ: Pt[] = [
  [96, 239],
  [326, 239],
  [410, 81],
];
const at = (to: Pt): Pt[] => [[424, 81], to];

const base = (head: string, extra: Partial<St> = {}): St => ({
  mode: "page",
  head,
  fresh: {},
  rows: ["box", "box", "box", null],
  bars: [30, 50, 20],
  ...extra,
});

/** 요청 칩이 서버로 가고 컨트롤러가 켜졌다 꺼지는 앞부분. */
function request(s: St, label = "요청", w = 44): string[] {
  return [
    ...fly(REQ, 6, (x, y) => draw(s, chip(x, y, w, label))),
    draw({ ...s, ctrl: true }),
    draw({ ...s, ctrl: true, db: true }),
  ];
}

export const viz: NetViz = {
  title: "요청마다 HTML 이나 props 가 오가는 모델",
  label:
    "Blade, Turbo Frames, Turbo Streams, Inertia 에서 서버가 보내는 것과 브라우저에서 바뀌는 범위",
  W: 680,
  H: 290,
  scenes() {
    const blade = base("Blade 전체 페이지");
    const frame = base("Turbo Frames", { tf: true });
    const stream = base("Turbo Streams");
    const inertia = base("Inertia", { mode: "inertia" });
    const all: Fresh = { head: true, list: true, side: true };
    const bladeEnd: St = {
      ...blade,
      fresh: all,
      rows: ["cmp", "cmp", "cmp", null],
    };
    const frameEnd: St = {
      ...frame,
      fresh: { list: true },
      rows: ["cmp", "cmp", "cmp", null],
    };
    const inEnd: St = { ...inertia, fresh: { comp: true }, bars: [44, 24, 52] };
    const REPLY: Pt = [326, 160];
    const REPLY_L: Pt = [326, 190];
    const arrive = (s: St) => [draw(s), draw(s)];
    const pushes: [string, Pt, (s: St) => St][] = [
      [
        "append",
        [326, 215],
        s => ({ ...s, rows: ["box", "box", "box", "cmp"] }),
      ],
      [
        "replace",
        [326, 150],
        s => ({ ...s, fresh: { ...s.fresh, side: true } }),
      ],
      [
        "remove",
        [326, 175],
        s => ({ ...s, rows: [s.rows[0], null, s.rows[2], s.rows[3]] }),
      ],
    ];
    let cur: St = stream;
    const streamSteps: string[] = [
      ...request(stream, "폼", 36),
      ...fly(at([326, 215]), 6, (x, y) =>
        draw({ ...cur, ctrl: true }, chip(x, y, 62, "append", "bluebox"))
      ),
    ];
    cur = { ...pushes[0][2](cur), channel: true };
    streamSteps.push(draw(cur), draw(cur));
    for (const [label, to, apply] of pushes.slice(1)) {
      streamSteps.push(
        ...fly([[404, 130], to], 4, (x, y) =>
          draw(cur, chip(x, y, 62, label, "bluebox"))
        )
      );
      cur = apply(cur);
      streamSteps.push(draw(cur));
    }
    return [
      scene(
        "링크를 누르면 서버가 완성한 HTML 페이지가 오고 화면 전체가 새로 그려집니다.",
        [
          ...request(blade),
          ...fly(at(REPLY), 6, (x, y) =>
            draw(
              { ...blade, ctrl: true },
              chip(x, y, 92, "HTML 페이지", "bluebox")
            )
          ),
          ...arrive(bladeEnd),
        ]
      ),
      scene(
        "프레임 안의 링크를 누르면 프레임 조각만 받아 그 영역만 바뀌고 나머지는 그대로입니다.",
        [
          ...request(frame),
          ...fly(at(REPLY_L), 6, (x, y) =>
            draw(
              { ...frame, ctrl: true },
              chip(x, y, 80, "프레임 조각", "bluebox")
            )
          ),
          ...arrive(frameEnd),
        ]
      ),
      scene(
        "폼 응답에 실린 append 와 WebSocket·SSE 로 밀려온 replace, remove 가 여러 곳을 각자 바꿉니다.",
        streamSteps
      ),
      scene(
        "서버의 라우트와 컨트롤러가 만든 props 가 도착하면 페이지 컴포넌트가 그 값으로 다시 그려집니다.",
        [
          ...fly(REQ, 6, (x, y) => draw(inertia, chip(x, y, 44, "요청"))),
          draw({ ...inertia, route: true }),
          draw({ ...inertia, ctrl: true }),
          ...fly(
            [
              [424, 129],
              [326, 150],
            ],
            6,
            (x, y) =>
              draw(
                { ...inertia, ctrl: true },
                chip(x, y, 56, "props", "bluebox")
              )
          ),
          ...[1, 2, 3].map(k =>
            draw({
              ...inEnd,
              bars: inEnd.bars.map((v, i) => lerp(inertia.bars[i], v, k / 3)),
            })
          ),
        ],
        90
      ),
    ];
  },
};
