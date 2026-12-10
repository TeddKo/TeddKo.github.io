import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
} from "./svg.ts";
import { hold, node, sc, type Pt, type St } from "./crsKit.ts";

const MY = [96, 216];
const BADGE: Pt = [230, 96];

/** 다른 모듈 클래스의 stability 가 정해지는 시점. 기록이 있으면 실행 때, 없으면 빌드 때 unstable. */
export const decide = (hasRecord: boolean) =>
  hasRecord ? "runtime" : "unstable";

/** 실행 때 읽은 $stable 값으로 고르는 비교 방식. */
export const pick = (stable: boolean) => (stable ? "equals" : "===");

type M = {
  dx: number;
  badge: boolean;
  tok: [Pt | null, Pt | null];
  v: [string, string];
  chip: Pt | null;
  bar: boolean;
};
const m = (o: Partial<M> = {}): M => ({
  dx: 0,
  badge: false,
  tok: [null, null],
  v: ["", ""],
  chip: null,
  bar: false,
  ...o,
});

function drawM(s: M): string {
  let g =
    rect(10, 30, 300, 110, "panel", 8) +
    text(22, 50, "Compose 컴파일러 적용 모듈", "b sm", "start") +
    rect(10, 150, 300, 110, "panel", 8) +
    text(22, 170, "순수 Kotlin domain 모듈", "b sm", "start") +
    rect(350, 30, 320, 230, "panel", 8) +
    text(366, 50, "UI 모듈", "b sm", "start") +
    text(230, 250, "컴파일러 미적용", "sm mut");
  MY.forEach(y => {
    g += node(30 + s.dx, y - 24, 120, 48, "Contact", "idle", "val String 만");
  });
  if (s.badge) g += node(190, BADGE[1] - 13, 80, 26, "$stable", "inval");
  s.v.forEach((v, r) => {
    if (v)
      g += node(
        540,
        MY[r] - 22,
        110,
        44,
        v,
        v === "unstable" ? "run" : "inval",
        v === "runtime" ? "실행 때 확인" : "빌드 때 확정"
      );
  });
  s.tok.forEach(t => {
    if (t) g += circle(t[0], t[1], 6, "act");
  });
  if (s.bar) g += line(152, 196, 152, 236, "wire hot");
  if (s.chip)
    g += node(
      s.chip[0] - 59,
      s.chip[1] - 12,
      118,
      24,
      "Compose 컴파일러",
      "run"
    );
  return g;
}

const types = ["String", "MutableList"];
const BY = [90, 200];

function drawB(chips: Pt[], res: string[], dot: (Pt | null)[]): string {
  let g = "";
  BY.forEach((y, r) => {
    g += node(230, y - 24, 120, 48, "Box<T>", "idle", "$stable");
    g += arrow(350, y, 470, y, "wire");
    if (res[r])
      g += node(
        470,
        y - 24,
        130,
        48,
        res[r],
        res[r] === "unstable" ? "run" : "idle"
      );
    const c = chips[r];
    g +=
      rect(c[0] - 40, c[1] - 15, 80, 30, "box", 6) +
      text(c[0], c[1] + 4, types[r], "b sm");
    const d = dot[r];
    if (d) g += circle(d[0], d[1], 6, "act");
  });
  return g;
}

const BITY = [80, 200];
const CLS = [
  ["Contact", "stable"],
  ["Order", "unstable"],
];

function drawR(val: string[], pick: number[], dot: (Pt | null)[]): string {
  let g = "";
  BITY.forEach((y, r) => {
    g += node(20, y - 24, 110, 48, CLS[r][0], "idle", "다른 모듈");
    g += node(150, y - 20, 100, 40, "$stable", "idle", CLS[r][1]);
    g += node(
      280,
      y - 20,
      100,
      40,
      "unstable 비트",
      val[r] ? "inval" : "idle",
      val[r]
    );
    g += line(380, y, 440, y - 20, "wire") + line(380, y, 440, y + 20, "wire");
    ["changed() equals", "changedInstance() ==="].forEach((l, b) => {
      const st: St = pick[r] < 0 ? "idle" : pick[r] === b ? "run" : "skip";
      g += node(440, y - 34 + b * 40, 170, 28, l, st);
    });
    const d = dot[r];
    if (d) g += circle(d[0], d[1], 6, "act");
  });
  return g;
}

const mv = (pts: Pt[], n: number) => moveAlong(pts, n, (x, y) => [x, y] as Pt);

export const viz: NetViz = {
  title: "stability 는 모듈 경계에서 이렇게 정해집니다",
  label:
    "Compose 컴파일러가 처리한 모듈의 클래스에는 stability 기록이 남아 UI 모듈이 실행 때 읽고, 순수 Kotlin 모듈의 클래스는 기록이 없어 unstable 이 되는 과정",
  W: 680,
  H: 280,
  scenes() {
    const sweep = mv(
      [
        [250, 131],
        [95, 131],
      ],
      6
    );
    const down = mv(
      [
        [95, 131],
        [250, 131],
        [260, 216],
        [215, 216],
        [260, 216],
      ],
      14
    );
    const s1 = [
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(k =>
        drawM(m({ dx: 140 * (1 - (k + 1) / 8) }))
      ),
      drawM(m()),
      ...sweep.map(p => drawM(m({ chip: p }))),
      ...mv([[160, 126], BADGE], 5).map(p =>
        drawM(m({ chip: [95, 131], tok: [p, null] }))
      ),
      ...down.map((p, k) => drawM(m({ badge: true, chip: p, bar: k >= 8 }))),
      ...hold(drawM(m({ badge: true })), 2),
    ];
    const go = (r: number, x: number) =>
      mv(
        [
          [400, MY[r]],
          [x, MY[r]],
        ],
        5
      );
    const back = (r: number, x: number) =>
      mv(
        [
          [x, MY[r]],
          [520, MY[r]],
        ],
        5
      );
    const a = [...go(0, 272), [272, MY[0]] as Pt, ...back(0, 272)];
    const b = [...go(1, 158), [158, MY[1]] as Pt, ...back(1, 158)];
    const bs = { badge: true };
    const s3 = [
      ...a.map((p, k) => drawM(m({ ...bs, tok: [p, b[k]] }))),
      drawM(m({ ...bs, v: ["runtime", ""] })),
      ...hold(drawM(m({ ...bs, v: ["runtime", "unstable"] })), 4),
    ];
    const at = (r: number, k: number): Pt => [75 + ((190 - 75) * k) / 6, BY[r]];
    const s4: string[] = [];
    for (let k = 1; k <= 6; k++)
      s4.push(drawB([at(0, k), at(1, k)], ["", ""], [null, null]));
    const tr = [0, 1].map(r =>
      mv(
        [
          [350, BY[r]],
          [470, BY[r]],
        ],
        5
      )
    );
    tr[0].forEach((_, k) =>
      s4.push(drawB([at(0, 6), at(1, 6)], ["", ""], [tr[0][k], tr[1][k]]))
    );
    s4.push(
      ...hold(
        drawB([at(0, 6), at(1, 6)], ["stable", "unstable"], [null, null]),
        4
      )
    );
    const bit = [0, 1].map(r =>
      mv(
        [
          [200, BITY[r]],
          [280, BITY[r]],
        ],
        6
      )
    );
    const s5: string[] = [];
    bit[0].forEach((_, k) =>
      s5.push(drawR(["", ""], [-1, -1], [bit[0][k], bit[1][k]]))
    );
    s5.push(
      drawR(["0", "1"], [-1, -1], [null, null]),
      drawR(["0", "1"], [-1, -1], [null, null])
    );
    s5.push(...hold(drawR(["0", "1"], [0, 1], [null, null]), 4));
    return [
      sc(
        "필드가 전부 val String 인 Contact 에 컴파일러는 $stable 기록을 남기지만, 순수 Kotlin 모듈에는 닿지 못합니다.",
        s1,
        75
      ),
      sc(
        "UI 모듈은 기록이 있으면 실행 때 읽기로 미루고, 기록이 없으면 안을 보지 못해 unstable 로 처리합니다.",
        s3,
        85
      ),
      sc(
        "타입 인자가 String 이면 Box<T> 는 stable, MutableList 면 unstable 입니다.",
        s4,
        85
      ),
      sc(
        "실행 때 $stable 값을 읽어 비트를 채우고, 미리 만들어 둔 비교 코드 두 갈래 중 하나를 고릅니다.",
        s5,
        90
      ),
    ];
  },
};
