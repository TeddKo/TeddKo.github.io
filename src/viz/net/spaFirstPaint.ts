import {
  arrow,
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

type Seg = { x: number; w: number; label: string; cls: string };

export const SPA_SEGS: Seg[] = [
  { x: 130, w: 40, label: "셸", cls: "bluebox" },
  { x: 170, w: 160, label: "JS 번들", cls: "bluebox" },
  { x: 330, w: 50, label: "파싱·실행", cls: "act" },
  { x: 380, w: 90, label: "데이터 API", cls: "bluebox" },
];
export const SSR_SEGS: Seg[] = [
  { x: 130, w: 70, label: "HTML", cls: "bluebox" },
  { x: 200, w: 160, label: "JS 번들", cls: "bluebox" },
  { x: 360, w: 110, label: "하이드레이션", cls: "act" },
];
/** 내용이 보이는 시각과 버튼이 반응하는 시각(타임라인 x). */
export const SPA_SHOWN = 470;
export const SSR_SHOWN = 200;
export const SSR_LIVE = 470;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const LANE = [96, 216];

function lane(y: number, segs: Seg[], cursor: number): string {
  let g = "";
  for (const s of segs) {
    g += text(s.x + s.w / 2, y - 6, s.label, "sm mut");
    g += rect(s.x, y, s.w, 14, "panel", 3);
    const f = clamp((cursor - s.x) / s.w);
    if (f > 0.02) g += rect(s.x, y, s.w * f, 14, s.cls, 3);
  }
  return g;
}

function screen(
  y: number,
  cf: number,
  live: boolean,
  press: boolean,
  hyd = 0
): string {
  let g = rect(545, y, 120, 84, "panel", 6);
  g += rect(555, y + 22, 100, 12, "panel", 3);
  if (cf > 0.02) g += rect(555, y + 22, 100 * cf, 12, "bluebox", 3);
  g += rect(570, y + 52, 70, 20, press ? "act" : live ? "box" : "off", 5);
  if (hyd > 0 && !live) g += rect(570, y + 52, 70 * hyd, 20, "act", 5);
  g += text(605, y + 66, "버튼", press ? "sm b inv" : live ? "sm b" : "sm mut");
  return g;
}

type X = {
  spaCf: number;
  press: boolean;
  dot: [number, number] | null;
  tag: string;
  ssrCf: number | null;
  chips: { x: number; y: number; label: string }[];
};
const x0: X = {
  spaCf: 0,
  press: false,
  dot: null,
  tag: "",
  ssrCf: null,
  chips: [],
};

function draw(cursor: number, x: Partial<X> = {}): string {
  const e = { ...x0, ...x };
  let g =
    arrow(130, 64, 520, 64, "wire") +
    text(526, 67, "시간 (예시)", "sm mut", "start");
  g += text(10, LANE[0] + 12, "SPA", "h", "start");
  g += text(10, LANE[1] + 12, "SSR", "h", "start");
  g += text(10, LANE[1] + 28, "+ 하이드레이션", "sm mut", "start");
  g += lane(LANE[0], SPA_SEGS, cursor) + lane(LANE[1], SSR_SEGS, cursor);
  g += screen(LANE[0] - 20, e.spaCf, e.spaCf >= 1, false);
  g += screen(
    LANE[1] - 20,
    e.ssrCf ?? clamp((cursor - (SSR_SHOWN - 20)) / 20),
    cursor >= SSR_LIVE,
    e.press,
    clamp((cursor - 360) / 110)
  );
  if (e.tag) g += text(605, 298, e.tag, "sm b");
  for (const y of LANE) g += line(cursor, y - 2, cursor, y + 18, "wire ink");
  if (e.dot) g += circle(e.dot[0], e.dot[1], 5, "box");
  for (const c of e.chips) {
    g += rect(c.x - 23, c.y - 9, 46, 18, "bluebox", 4);
    g += text(c.x, c.y + 4, c.label, "sm b inv");
  }
  g +=
    rect(150, 316, 22, 12, "bluebox", 3) +
    text(178, 326, "내려받기", "sm mut", "start") +
    rect(260, 316, 22, 12, "act", 3) +
    text(288, 326, "JS 파싱·실행", "sm mut", "start") +
    circle(380, 322, 5, "box") +
    text(390, 326, "사용자 클릭", "sm mut", "start");
  return g;
}

const ON: [number, number][] = [
  [676, 258],
  [646, 258],
];
const dotAt = (path: [number, number][], u: number): [number, number] => [
  lerp(path[0][0], path[1][0], u),
  lerp(path[0][1], path[1][1], u),
];

function sweep(
  a: number,
  b: number,
  n: number,
  f: (i: number, c: number) => string
) {
  return tween(n, t => t).map((t, i) => f(i, lerp(a, b, t)));
}

export const viz: NetViz = {
  title: "SPA 와 SSR 은 첫 화면이 어떻게 다를까",
  label:
    "SPA 는 번들과 데이터 호출을 마친 뒤 내용이 나오고 SSR 은 내용이 먼저 보인 뒤 하이드레이션이 끝나야 반응하는 과정",
  W: 680,
  H: 336,
  scenes(): Scene[] {
    const fly = (
      c: number,
      n: number,
      legs: [[number, number], [number, number], string][],
      x: Partial<X> = {}
    ) =>
      Array.from({ length: n }, (_, k) =>
        draw(c, {
          ...x,
          chips: legs.map(([a, b, label]) => ({
            x: lerp(a[0], b[0], (k + 1) / n),
            y: lerp(a[1], b[1], (k + 1) / n),
            label,
          })),
        })
      );
    const s1 = [
      ...sweep(130, 200, 8, (_, c) => draw(c)),
      ...fly(
        200,
        5,
        [
          [[170, 103], [540, 104], "셸"],
          [[200, 223], [540, 224], "HTML"],
        ],
        { ssrCf: 0 }
      ),
      ...[0.5, 1].map(f => draw(200, { ssrCf: f })),
    ];
    const s2 = [
      ...sweep(200, 360, 12, (i, c) => {
        const u = [0, 0, 0, 0.5, 1, 1, 0.5, 0, 0, 0, 0, 0][i];
        const hit = i >= 3 && i < 7;
        return draw(c, {
          dot: hit ? dotAt(ON, u) : null,
          tag: hit ? "반응 없음" : "",
        });
      }),
      ...fly(360, 5, [
        [[330, 103], [540, 138], "JS 번들"],
        [[360, 223], [540, 258], "JS 번들"],
      ]),
    ];
    const s3 = sweep(360, 470, 10, (i, c) => {
      const u = [0, 0, 0.5, 1, 1, 0.5, 0, 0, 1, 1][i];
      const hit = (i >= 2 && i < 6) || i >= 8;
      return draw(c, {
        dot: hit ? dotAt(ON, u) : null,
        press: i === 9,
        tag: i >= 9 ? "버튼 반응" : i >= 2 && i < 6 ? "반응 없음" : "",
      });
    });
    const s4 = [
      ...fly(470, 5, [[[470, 103], [540, 104], "JSON"]]),
      ...[1, 2, 3, 4].map(k => draw(470, { spaCf: k / 4 })),
    ];
    const defs: [string[], string][] = [
      [s1, "HTML 이 오면 SSR 은 내용이 먼저 보이고 SPA 는 셸만 옵니다."],
      [
        s2,
        "번들이 내려오는 동안 SSR 화면은 보이지만 눌러도 반응하지 않을 수 있습니다.",
      ],
      [s3, "하이드레이션이 끝나면 SSR 버튼이 눌립니다."],
      [s4, "SPA 는 번들 실행 뒤 데이터를 받아 와서야 내용이 나옵니다."],
    ];
    return defs.map(([steps, caption]) => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 150,
      caption,
    }));
  },
};
