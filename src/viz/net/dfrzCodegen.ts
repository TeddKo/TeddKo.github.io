import {
  arrow,
  circle,
  line,
  moveAlong,
  path,
  rect,
  text,
  type NetViz,
} from "./svg.ts";
import { hold, pill, scene, type Pt } from "./dfrzKit.ts";

type Box = { x: number; y: number; w: number; h: number };
const SRC: Box = { x: 10, y: 70, w: 140, h: 110 };
const RUN: Box = { x: 195, y: 95, w: 100, h: 60 };
const FZ: Box = { x: 340, y: 50, w: 130, h: 34 };
const JS: Box = { x: 340, y: 166, w: 130, h: 34 };
const OFZ: Box = { x: 520, y: 50, w: 150, h: 34 };
const OJS: Box = { x: 520, y: 166, w: 150, h: 34 };

/** 생성 파일의 part 선언이 원본 파일명과 맞아야 한 라이브러리로 묶인다. */
export const partOk = (src: string, genBase: string) =>
  genBase === src.replace(/\.dart$/, "");

type Outs = ("fz" | "js")[];
const ALL: Outs = ["fz", "js"];

type St = {
  head: string;
  src: string;
  lit?: { src?: boolean; run?: boolean; fz?: boolean; js?: boolean };
  outs?: Outs;
  runOff?: boolean;
  edit?: number;
  cnt?: number;
  routes?: "live" | "cut";
  dots?: Pt[];
  pills?: [Pt, string][];
  held?: string[];
  mark?: boolean;
};

const xmark = (x: number, y: number) =>
  line(x - 7, y - 7, x + 7, y + 7, "wire hot") +
  line(x - 7, y + 7, x + 7, y - 7, "wire hot");

const on = (b?: boolean) => (b ? "cmp" : "box");

function draw(s: St): string {
  const lit = s.lit ?? {};
  let g = text(340, 12, s.head, "b");
  g +=
    arrow(151, 125, 194, 125) +
    arrow(296, 118, 338, 70) +
    arrow(296, 132, 338, 180) +
    arrow(471, 67, 518, 67) +
    arrow(471, 183, 518, 183);
  if (s.routes === "live")
    g +=
      path("M595 50 V34 H80 V70", "wire blue dash") +
      path("M595 200 V216 H80 V180", "wire blue dash");
  if (s.routes === "cut")
    g +=
      path("M595 50 V34 H80 V44", "wire faint dash") +
      path("M80 60 V70", "wire faint dash") +
      path("M595 200 V216 H80 V206", "wire faint dash") +
      path("M80 190 V180", "wire faint dash");
  const r = (b: Box, cls: string) => rect(b.x, b.y, b.w, b.h, cls, 6);
  g +=
    r(SRC, on(lit.src)) +
    r(RUN, s.runOff ? "off" : on(lit.run)) +
    r(FZ, on(lit.fz)) +
    r(JS, on(lit.js)) +
    r(OFZ, s.outs?.includes("fz") ? "box" : "off") +
    r(OJS, s.outs?.includes("js") ? "box" : "off");
  g += pill(80, 116, "@freezed", "box");
  (s.held ?? []).forEach((h, i) => (g += pill(80, 140 + i * 22, h)));
  (s.dots ?? []).forEach(([x, y]) => (g += circle(x, y, 6, "act")));
  (s.pills ?? []).forEach(([[x, y], l]) => (g += pill(x, y, l)));
  g += text(80, 92, s.src, "b");
  g += text(245, 129, "build_runner", "sm b");
  g += text(405, 71, "freezed", "sm b");
  g += text(405, 187, "json_serializable", "sm b");
  g += text(595, 71, "person.freezed.dart", "sm b");
  g += text(595, 187, "person.g.dart", "sm b");
  if (s.cnt) g += text(595, 129, "생성 " + s.cnt + "회", "sm b");
  if (s.edit) g += text(80, 166, "변경 " + s.edit, "sm b hot");
  if (s.mark) g += xmark(80, 52) + xmark(80, 198);
  return g;
}

const S = "person.dart";
const b = (extra: Partial<St>): St => ({
  head: "build_runner 실행",
  src: S,
  ...extra,
});
const dot = (x: number, y: number): Pt => [x, y];

/** freezed 가 먼저, json_serializable 이 그다음에 도는 한 번의 실행. */
function seq(
  head: string,
  src: string,
  n: number,
  o: { prev?: number; edit?: number; idle?: Partial<St> } = {}
): string[] {
  const h = (x: Partial<St>) =>
    draw({ head, src, cnt: o.prev, edit: o.edit, ...x });
  const d = (p: Pt, q: Pt) => moveAlong<Pt>([p, q], n, dot);
  const toFz = d([299, 114], [333, 72]);
  const fzOut = d([477, 67], [513, 67]);
  const toJs = d([299, 136], [333, 178]);
  const jsOut = d([477, 183], [513, 183]);
  return [
    ...toFz.map(p => h({ dots: [p], lit: { run: true } })),
    ...fzOut.map(p => h({ dots: [p], lit: { run: true, fz: true } })),
    ...toJs.map(p => h({ dots: [p], lit: { run: true }, outs: ["fz"] })),
    ...jsOut.map(p =>
      h({ dots: [p], lit: { run: true, js: true }, outs: ["fz"] })
    ),
    h({
      outs: ALL,
      cnt: o.prev === undefined ? undefined : o.prev + 1,
      ...o.idle,
    }),
  ];
}

export const viz: NetViz = {
  title: "build_runner 가 person.dart 에서 파일을 만드는 흐름",
  label:
    "person.dart 가 build_runner 의 freezed, json_serializable 빌더를 거쳐 person.freezed.dart 와 person.g.dart 를 만들고 part 로 다시 원본에 묶이는 과정",
  W: 680,
  H: 236,
  scenes() {
    const s1 = [
      ...hold(2, draw(b({}))),
      ...moveAlong<Pt>(
        [
          [140, 125],
          [188, 125],
        ],
        5,
        dot
      ).map(d => draw(b({ dots: [d] }))),
      draw(b({ lit: { run: true } })),
    ];

    const s2 = seq("build_runner 실행", S, 3);

    const part = (src: string, ok: boolean) => ({
      head: ok ? "part of · 같은 라이브러리" : "part 파일명 불일치",
      src,
      outs: ALL,
      routes: ok ? ("live" as const) : ("cut" as const),
    });
    const ok = partOk(S, "person");
    const r1 = moveAlong<Pt>(
      [
        [595, 48],
        [595, 34],
        [80, 34],
        [80, 52],
      ],
      12,
      dot
    );
    const r2 = moveAlong<Pt>(
      [
        [595, 202],
        [595, 216],
        [80, 216],
        [80, 198],
      ],
      12,
      dot
    );
    const s3 = [
      ...r1.map((p, i) =>
        draw({
          ...part(S, ok),
          pills: [
            [p, "_Person"],
            [r2[i], "_$PersonFromJson"],
          ],
        })
      ),
      draw({
        ...part(S, ok),
        lit: { src: true },
        held: ["_Person", "_$PersonFromJson"],
      }),
    ];

    const bad = partOk("user.dart", "person");
    const go1 = moveAlong<Pt>(
      [
        [595, 48],
        [595, 34],
        [80, 34],
      ],
      9,
      dot
    );
    const go2 = moveAlong<Pt>(
      [
        [595, 202],
        [595, 216],
        [80, 216],
      ],
      9,
      dot
    );
    const bk1 = moveAlong<Pt>(
      [
        [80, 34],
        [200, 34],
      ],
      4,
      dot
    );
    const bk2 = moveAlong<Pt>(
      [
        [80, 216],
        [200, 216],
      ],
      4,
      dot
    );
    const s4 = [
      ...go1.map((p, i) =>
        draw({
          ...part("user.dart", bad),
          pills: [
            [p, "_Person"],
            [go2[i], "_$PersonFromJson"],
          ],
        })
      ),
      ...bk1.map((p, i) =>
        draw({
          ...part("user.dart", bad),
          mark: true,
          pills: [
            [p, "_Person"],
            [bk2[i], "_$PersonFromJson"],
          ],
        })
      ),
      draw({ ...part("user.dart", bad), mark: true }),
    ];

    const w = (edit: number) => ({
      lit: { src: true, run: true },
      edit,
    });
    const s5 = [
      ...seq("build", S, 2, { prev: 0, idle: { runOff: true } }),
      ...hold(
        2,
        draw({ head: "build · 종료", src: S, outs: ALL, runOff: true, cnt: 1 })
      ),
      draw({ head: "watch", src: S, ...w(1) }),
      ...seq("watch", S, 2, { prev: 0, edit: 1, idle: { lit: { run: true } } }),
      draw({ head: "watch", src: S, ...w(2), outs: ALL, cnt: 1 }),
      ...seq("watch", S, 2, { prev: 1, edit: 2, idle: { lit: { run: true } } }),
    ];

    return [
      scene(s1, "person.dart 가 build_runner 로 들어갑니다."),
      scene(
        s2,
        "freezed 가 먼저 파일을 만들고 이어서 json_serializable 이 만듭니다."
      ),
      scene(s3, "생성 파일의 private 이름이 원본으로 들어옵니다."),
      scene(s4, "원본 파일명이 어긋나면 part 연결이 끊깁니다."),
      scene(
        s5,
        "build 는 1회 생성 뒤 꺼지고 watch 는 변경 2번에 생성 2회입니다."
      ),
    ];
  },
};
