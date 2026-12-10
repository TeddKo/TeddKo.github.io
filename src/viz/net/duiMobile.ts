import { line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { dot, hold, nb, pad, route, scene, type P } from "./duiKit.ts";

const PW = 325;
const PX = [10, 345];

type S = {
  a: number;
  aCls: string;
  b: number;
  bCls: string;
  reader: string;
  text: number;
  textCls: string;
  child: string;
  dots: P[];
  note: string;
};

const base: S = {
  a: 0,
  aCls: "box",
  b: 0,
  bCls: "box",
  reader: "panel",
  text: 0,
  textCls: "box",
  child: "box",
  dots: [],
  note: "",
};

function compose(px: number, s: S): string {
  let g =
    rect(px, 24, PW, 232, "panel", 8) +
    text(px + PW / 2, 44, "Jetpack Compose", "h");
  g +=
    nb(px + 12, 70, 64, 26, "a " + s.a, s.aCls) +
    nb(px + 12, 150, 64, 26, "b " + s.b, s.bCls);
  g +=
    rect(px + 100, 56, 213, 176, "panel", 8) +
    text(px + 112, 74, "부모", "sm mut", "start");
  g +=
    rect(px + 110, 82, 193, 138, s.reader, 6) +
    text(px + 120, 100, "람다", "sm mut", "start");
  g += line(px + 77, 84, px + 119, 124, "wire dash");
  g += nb(px + 120, 110, 82, 32, "글자 " + s.text, s.textCls);
  g += nb(px + 212, 110, 82, 32, "자식", s.child);
  if (s.child === "off") g += text(px + 253, 164, "건너뜀", "sm mut");
  if (s.note) g += text(px + 44, 194, s.note, "sm mut");
  s.dots.forEach(p => (g += dot(p)));
  return g;
}

function swift(px: number, s: S): string {
  let g =
    rect(px, 24, PW, 232, "panel", 8) +
    text(px + PW / 2, 44, "SwiftUI · @Observable", "h");
  g +=
    rect(px + 12, 56, 100, 176, "panel", 8) +
    text(px + 62, 74, "모델", "sm mut");
  g +=
    nb(px + 24, 82, 76, 26, "a " + s.a, s.aCls) +
    nb(px + 24, 150, 76, 26, "b " + s.b, s.bCls);
  g +=
    rect(px + 150, 56, 163, 176, "panel", 8) +
    text(px + 162, 74, "View", "sm mut", "start");
  g += line(px + 101, 95, px + 168, 124, "wire dash");
  g += nb(px + 170, 110, 126, 32, "body", s.reader === "cmp" ? "cmp" : "box");
  g += nb(px + 170, 164, 126, 32, "글자 " + s.text, s.textCls);
  if (s.note) g += text(px + 62, 194, s.note, "sm mut");
  s.dots.forEach(p => (g += dot(p)));
  return g;
}

const draw = (c: S, w: S) => compose(PX[0], c) + swift(PX[1], w);

export const viz: NetViz = {
  title: "상태를 읽은 곳만 다시 실행하는 모바일 네이티브",
  label:
    "Compose 는 상태를 읽은 람다만, SwiftUI 는 프로퍼티를 읽은 body 만 다시 실행하는 과정",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const cx = PX[0];
    const sx = PX[1];
    const readC = route(
      [
        [cx + 114, 124],
        [cx + 86, 90],
      ],
      9
    );
    const readS = route(
      [
        [sx + 162, 124],
        [sx + 110, 99],
      ],
      9
    );
    const s1: S[] = [
      ...readC.map(p => ({ ...base, dots: [p], note: "" })),
      ...hold(base, 4),
    ];
    const s1w: S[] = [
      ...readS.map(p => ({ ...base, dots: [p] })),
      ...hold(base, 4),
    ];

    const bounce = (x: number): P[] =>
      route(
        [
          [x, 163],
          [x + 18, 163],
          [x + 4, 163],
        ],
        8
      );
    const bflash = (bp: P[]): S[] =>
      Array.from({ length: 13 }, (_, k) => ({
        ...base,
        b: k < 4 ? 0 : 1,
        bCls: k % 2 && k < 10 ? "box" : k < 10 ? "act" : "cmp",
        dots: k >= 4 && k < 12 ? [bp[k - 4]] : [],
        note: k > 9 ? "읽은 곳 없음" : "",
      }));
    const bC = bflash(bounce(cx + 80));
    const bW = bflash(bounce(sx + 104));
    const bEnd = bC[bC.length - 1];

    const aOn: S = { ...bEnd, a: 1, aCls: "cmp", note: "" };
    const hopC = route(
      [
        [cx + 84, 94],
        [cx + 112, 116],
      ],
      8
    );
    const hopS = route(
      [
        [sx + 106, 100],
        [sx + 160, 121],
      ],
      8
    );
    const s3: S[] = [
      ...hold({ ...bEnd, a: 1, aCls: "act" }, 3),
      ...hold(aOn, 2),
      ...hopC.map(p => ({ ...aOn, dots: [p] })),
      ...hold({ ...aOn, reader: "cmp" }, 4),
    ];
    const s3w: S[] = [
      ...hold({ ...bEnd, a: 1, aCls: "act" }, 3),
      ...hold(aOn, 2),
      ...hopS.map(p => ({ ...aOn, dots: [p] })),
      ...hold({ ...aOn, reader: "cmp" }, 4),
    ];
    const cEnd = s3[s3.length - 1];
    const wEnd = s3w[s3w.length - 1];
    const s4: S[] = [
      ...hold({ ...cEnd, text: 1, textCls: "act" }, 3),
      ...hold({ ...cEnd, text: 1, textCls: "cmp" }, 2),
      ...hold({ ...cEnd, text: 1, textCls: "cmp", child: "bluebox" }, 3),
      ...hold({ ...cEnd, text: 1, textCls: "cmp", child: "off" }, 8),
    ];
    const s4w: S[] = [
      ...hold({ ...wEnd, text: 1, textCls: "act" }, 3),
      ...hold({ ...wEnd, text: 1, textCls: "cmp" }, 7),
    ];
    const sc = (a: S[], b: S[]) => {
      const n = Math.max(a.length, b.length);
      const A = pad(a, n);
      const B = pad(b, n);
      return A.map((s, k) => draw(s, B[k]));
    };
    return [
      scene(sc(s1, s1w), "실행 중 읽은 상태 a 가 기록됩니다."),
      scene(
        sc(bC, bW),
        "b 가 바뀌어도 b 를 읽은 곳이 없어 다시 실행되는 곳이 없습니다."
      ),
      scene(
        sc(s3, s3w),
        "a 가 바뀌면 a 를 읽은 람다와 body 만 다시 실행됩니다."
      ),
      scene(
        sc(s4, s4w),
        "Compose 는 람다 안에서 인자가 같은 자식을 건너뛰고 부모는 그대로 두며, SwiftUI 는 body 의 결과만 바뀝니다."
      ),
    ];
  },
};
