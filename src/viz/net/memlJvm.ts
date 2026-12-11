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

const FX = 34;
const T1 = { y: 74, h: 88 };
const T2 = { y: 216, h: 76 };
const CELL = { x: FX + 92, w: 70 };
const R1 = { y: 128 };
const C1 = { y: 98 };
const R2 = { y: 250 };
const OB1 = { x: 360, y: 90, w: 280, h: 90 };
const OB2 = { x: 360, y: 210, w: 170, h: 66 };
const ACX = (i: number) => 380 + i * 62;
const ACY = 130;
const INT = { x: 566, y: 212, w: 84, h: 34 };

type Geo = { x: number; y: number; w: number; h: number };
type St = {
  f1: number;
  f2: number;
  count?: string;
  arr?: string[];
  nc?: number;
  ibox?: boolean;
  aref?: number;
  o1?: Geo;
  o2?: Geo;
  ref1?: boolean;
  ref2?: boolean;
  extra?: string;
};

const cell = (x: number, y: number, v?: string, cls = "box") =>
  rect(x, y, CELL.w, 22, v ? cls : "soft", 4) +
  (v ? text(x + CELL.w / 2, y + 15, v, "b") : "");

function frame(
  f: number,
  top: { y: number; h: number },
  name: string,
  rows: [string, number, string?][]
): string {
  const g = rect(FX, top.y, 182, top.h * f, "box", 6);
  if (f < 1) return g;
  return (
    g +
    text(FX + 10, top.y + 16, name, "b mono", "start") +
    rows
      .map(
        ([l, y, v]) =>
          text(FX + 10, y + 15, l, "mono", "start") + cell(CELL.x, y, v)
      )
      .join("")
  );
}

function obj(
  o: Geo | undefined,
  name: string,
  full: boolean,
  inner = ""
): string {
  if (!o) return "";
  return (
    rect(o.x, o.y, o.w, o.h, "box", 8) +
    (full ? text(o.x + 14, o.y + 20, name, "b mono", "start") + inner : "")
  );
}

function draw(st: St): string {
  let g =
    rect(20, 44, 210, 130, "panel", 8) +
    text(34, 62, "스레드 1 스택", "h", "start");
  g +=
    rect(20, 190, 210, 110, "panel", 8) +
    text(34, 208, "스레드 2 스택", "h", "start");
  g +=
    rect(330, 44, 340, 256, "panel", 8) +
    text(344, 62, "힙 · 모든 스레드 공유", "h", "start");
  g += frame(st.f1, T1, "main", [
    ["count", C1.y, st.count],
    ["list", R1.y, st.ref1 ? "참조" : undefined],
  ]);
  g += frame(st.f2, T2, "run", [["obj", R2.y, st.ref2 ? "참조" : undefined]]);
  const full1 = st.o1 !== undefined && st.o1.w === OB1.w;
  let inner = "";
  if (full1 && st.arr) {
    inner += text(ACX(0), ACY - 5, "내부 배열 · 칸 수 예시", "sm mut", "start");
    for (let i = 0; i < (st.nc ?? 4); i++)
      inner +=
        rect(ACX(i), ACY, 56, 34, st.arr[i] ? "box" : "soft", 4) +
        (st.arr[i] ? text(ACX(i) + 28, ACY + 22, st.arr[i], "b") : "");
  }
  g += obj(st.o1, "ArrayList", full1, inner);
  g += obj(st.o2, "객체", st.o2 !== undefined && st.o2.w === OB2.w);
  if (st.ref1)
    g += arrow(FX + 162, R1.y + 11, OB1.x - 2, OB1.y + OB1.h / 2, "wire hot");
  if (st.ref2)
    g += arrow(FX + 162, R2.y + 11, OB2.x - 2, OB2.y + OB2.h / 2, "wire hot");
  if (st.ibox)
    g +=
      rect(INT.x, INT.y, INT.w, INT.h, "box", 6) +
      text(INT.x + INT.w / 2, INT.y + 22, "Integer 3", "b mono");
  if (st.aref) {
    const [x1, y1] = [ACX(0) + 28, ACY + 35];
    const [x2, y2] = [INT.x + 22, INT.y - 2];
    const a = st.aref;
    g +=
      a >= 1
        ? arrow(x1, y1, x2, y2, "wire hot")
        : line(x1, y1, lerp(x1, x2, a), lerp(y1, y2, a), "wire hot") +
          circle(lerp(x1, x2, a), lerp(y1, y2, a), 5, "act");
  }
  return g + (st.extra ?? "");
}

const dot = (x: number, y: number, t = "") =>
  t
    ? rect(x - 11, y - 11, 22, 22, "act", 5) + text(x, y + 4, t, "sm b inv")
    : circle(x, y, 5, "act");

const grown: St = { f1: 1, f2: 1 };

export const viz: NetViz = {
  title: "JVM 에서 값과 객체가 놓이는 자리",
  label:
    "스레드마다 스택 프레임이 쌓이고, 기본형 값은 프레임에 있고 객체는 모든 스레드가 공유하는 힙에 생기며 프레임과 배열 칸에는 참조만 남는 과정",
  W: 680,
  H: 316,
  scenes(): Scene[] {
    const out: Scene[] = [];
    const scene = (steps: string[], caption: string) =>
      out.push({ svg: steps[steps.length - 1], steps, stepMs: 85, caption });

    const s1: string[] = [draw({ f1: 0.05, f2: 0.05 })];
    tween(4, f => f).forEach(f =>
      s1.push(draw({ f1: Math.max(0.05, f), f2: 0.05 }))
    );
    tween(4, f => f).forEach(f =>
      s1.push(draw({ f1: 1, f2: Math.max(0.05, f) }))
    );
    scene(s1, "스레드 1 과 스레드 2 의 스택에 프레임이 각각 쌓입니다.");

    const cy = C1.y + 11;
    const cxm = CELL.x + CELL.w / 2;
    const s2: string[] = [];
    tween(5, f => f).forEach(f =>
      s2.push(draw({ ...grown, extra: dot(cxm, lerp(10, cy, f), "3") }))
    );
    s2.push(draw({ ...grown, count: "3" }));
    scene(s2, "값 3 이 main 프레임의 count 칸에 들어갑니다.");

    const b2: St = { ...grown, count: "3" };
    const s3: string[] = [];
    const rx = FX + 162;
    const ry = R1.y + 11;
    moveAlong(
      [
        [rx + 20, ry],
        [OB1.x + 30, OB1.y + OB1.h / 2],
      ],
      5,
      (x, y) => x
    ).forEach((x, i, a) =>
      s3.push(
        draw({
          ...b2,
          extra:
            rect(x - 28, ry - 14, 56, 28, "act", 6) +
            text(x, ry + 4, "객체", "sm b inv"),
        })
      )
    );
    tween(3, f => f).forEach((f, i, a) => {
      const done = i === a.length - 1;
      s3.push(
        draw({
          ...b2,
          o1: {
            x: OB1.x,
            y: lerp(ry - 14, OB1.y, f),
            w: done ? OB1.w : lerp(56, OB1.w, f),
            h: done ? OB1.h : lerp(28, OB1.h, f),
          },
        })
      );
    });
    const withObj: St = { ...b2, o1: OB1 };
    moveAlong(
      [
        [rx, ry],
        [OB1.x - 2, OB1.y + OB1.h / 2],
      ],
      5,
      (x, y) => [x, y]
    ).forEach(([x, y]) =>
      s3.push(
        draw({ ...withObj, extra: line(rx, ry, x, y, "wire hot") + dot(x, y) })
      )
    );
    s3.push(draw({ ...withObj, ref1: true }));
    scene(
      s3,
      "객체 칩이 힙에서 ArrayList 로 커지고 list 칸에서 화살표가 이어집니다."
    );

    const b3: St = { ...withObj, ref1: true };
    const s4: string[] = [];
    for (let n = 1; n <= 4; n++) s4.push(draw({ ...b3, arr: [], nc: n }));
    const ib: [number, number] = [INT.x + INT.w / 2, INT.y + INT.h / 2];
    const bArr: St = { ...b3, arr: [] };
    moveAlong([[cxm, cy], [290, cy], [290, ib[1]], ib], 10, (x, y) => [
      x,
      y,
    ]).forEach(([x, y], i, a) =>
      s4.push(
        i === a.length - 1
          ? draw({ ...bArr, ibox: true })
          : draw({ ...bArr, extra: dot(x, y, "3") })
      )
    );
    const bBox: St = { ...bArr, ibox: true };
    const rcv = (x: number, y: number) =>
      rect(x - 22, y - 11, 44, 22, "act", 5) +
      text(x, y + 4, "참조", "sm b inv");
    moveAlong(
      [
        [INT.x + 22, INT.y - 14],
        [INT.x + 22, 198],
        [ACX(0) + 28, 198],
        [ACX(0) + 28, ACY + 17],
      ],
      8,
      (x, y) => [x, y]
    ).forEach(([x, y], i, a) =>
      s4.push(
        i === a.length - 1
          ? draw({ ...bBox, arr: ["참조"] })
          : draw({ ...bBox, extra: rcv(x, y) })
      )
    );
    for (const aref of [0.35, 0.7, 1])
      s4.push(draw({ ...bBox, arr: ["참조"], aref }));
    scene(
      s4,
      "배열 칸에는 값이 아니라 참조가 들어가 힙의 Integer 를 가리킵니다."
    );

    const b4: St = { ...bBox, arr: ["참조"], aref: 1 };
    const s5: string[] = [];
    const r2y = R2.y + 11;
    moveAlong(
      [
        [rx + 20, r2y],
        [OB2.x + 30, OB2.y + OB2.h / 2],
      ],
      5,
      (x, y) => [x, y]
    ).forEach(([x, y]) =>
      s5.push(
        draw({
          ...b4,
          extra:
            rect(x - 28, y - 14, 56, 28, "act", 6) +
            text(x, y + 4, "객체", "sm b inv"),
        })
      )
    );
    tween(3, f => f).forEach((f, i, a) => {
      const done = i === a.length - 1;
      s5.push(
        draw({
          ...b4,
          o2: {
            x: OB2.x,
            y: lerp(r2y - 14, OB2.y, f),
            w: done ? OB2.w : lerp(56, OB2.w, f),
            h: done ? OB2.h : lerp(28, OB2.h, f),
          },
        })
      );
    });
    const b5: St = { ...b4, o2: OB2 };
    moveAlong(
      [
        [rx, r2y],
        [OB2.x - 2, OB2.y + OB2.h / 2],
      ],
      5,
      (x, y) => [x, y]
    ).forEach(([x, y]) =>
      s5.push(
        draw({ ...b5, extra: line(rx, r2y, x, y, "wire hot") + dot(x, y) })
      )
    );
    s5.push(draw({ ...b5, ref2: true }));
    scene(
      s5,
      "스레드 2 의 run 프레임에서도 같은 힙의 객체로 화살표가 이어집니다."
    );
    return out;
  },
};
