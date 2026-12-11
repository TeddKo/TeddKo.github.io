import {
  arrow,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { resizeFrames } from "../ds/hashResizeFrames.ts";
import { CH, CW, chip, faded, legend, type Fill } from "./hashtCommon.ts";

const fr = resizeFrames();
const puts = fr.filter(f => f.key !== null && f.newBucket === null);
export const KEYS = puts.map(f => f.key!);
export const OLD = puts.map(f => f.old);
const last = fr[fr.length - 1];
export const NEW = last.neu!;
export const THRESH = [fr[0].threshold, last.threshold];
export const MOVES = fr
  .filter(f => f.newBucket !== null)
  .map(f => ({ key: f.key!, from: f.oldBucket!, to: f.newBucket! }));
const OLD_CAP = OLD[0].length;
const NEW_CAP = NEW.length;

const OX = (b: number) => 40 + b * 80;
const CX = (b: number) => OX(b) + 8;
const OY = 38;
const CYO = (j: number) => 72 + j * 34;
const NY = 176;
const CYN = (j: number) => 214 + j * 34;
const BAND = 140;
const QX = (i: number) => 400 + i * 56;

type St = {
  head: string;
  hot?: boolean;
  old: number[][];
  neu?: number[][];
  shown?: number;
  pend?: number[];
  fill?: Map<number, Fill>;
  fly?: { x: number; y: number; key: number };
  oldBox?: Fill;
  oldOpacity?: number;
};

function table(
  x0: (b: number) => number,
  y0: number,
  cy: (j: number) => number,
  cap: number,
  chains: number[][],
  box: Fill,
  fill?: Map<number, Fill>,
  shown = cap
): string {
  let g = "";
  for (let b = 0; b < shown; b++) {
    g += rect(x0(b), y0, 56, 24, box, 4) + text(x0(b) + 28, y0 + 16, b, "b");
    (chains[b] ?? []).forEach((k, j) => {
      g += arrow(
        x0(b) + 28,
        j ? cy(j - 1) + CH : y0 + 24,
        x0(b) + 28,
        cy(j) - 3,
        "wire"
      );
      g += chip(x0(b) + 8, cy(j), k, fill?.get(k) ?? "box");
    });
  }
  return g;
}

function draw(st: St): string {
  let g = text(350, 14, st.head, st.hot ? "b hot" : "b");
  for (const i of st.pend ?? []) g += chip(QX(i), OY, KEYS[i]);
  g += faded(
    st.oldOpacity ?? 1,
    text(OX(0), 28, "용량 " + OLD_CAP, "sm mut", "start") +
      table(OX, OY, CYO, OLD_CAP, st.old, st.oldBox ?? "box", st.fill)
  );
  if (st.neu) {
    g += text(OX(0), NY - 10, "용량 " + NEW_CAP, "sm mut", "start");
    g += table(OX, NY, CYN, NEW_CAP, st.neu, "box", st.fill, st.shown);
  }
  if (st.fly) g += chip(st.fly.x, st.fly.y, st.fly.key, "act");
  return (
    g +
    legend(40, 292, [
      ["act", "넣거나 옮기는 키"],
      ["cmp", "임계값을 넘은 테이블"],
    ])
  );
}

const at = (n: number) => OLD[n];
const empty = (n: number) => Array.from({ length: n }, () => [] as number[]);
const cnt = (i: number) =>
  "키 " + KEYS[i] + " · 개수 " + (i + 1) + " · 임계값 " + THRESH[0];

function put(i: number): string[] {
  const key = KEYS[i];
  const row = key % OLD_CAP;
  const before = i ? at(i - 1) : empty(OLD_CAP);
  const pend = KEYS.map((_, n) => n).filter(n => n > i);
  const path: [number, number][] = [
    [QX(i), OY],
    [QX(i), BAND],
    [CX(row), BAND],
    [CX(row), CYO(before[row].length)],
  ];
  return [
    ...moveAlong(path, 6, (x, y) =>
      draw({ head: cnt(i), old: before, pend, fly: { x, y, key } })
    ),
    draw({ head: cnt(i), old: at(i), pend, fill: new Map([[key, "act"]]) }),
  ];
}

function alert(): string[] {
  const n = KEYS.length;
  return [0, 1].map(() =>
    draw({
      head: "개수 " + n + " > 임계값 " + THRESH[0],
      hot: true,
      old: at(n - 1),
      oldBox: "cmp",
    })
  );
}

function appear(): string[] {
  const n = KEYS.length;
  return [2, 4, 6, 8].map(k =>
    draw({
      head: "용량 " + OLD_CAP + " → " + NEW_CAP,
      old: at(n - 1),
      neu: empty(NEW_CAP),
      shown: k,
      oldBox: "cmp",
    })
  );
}

function moveAll(): string[] {
  const out: string[] = [];
  const neu = empty(NEW_CAP);
  const old = at(KEYS.length - 1).map(c => [...c]);
  for (const m of MOVES) {
    const j = old[m.from].indexOf(m.key);
    const rest = old.map((c, b) =>
      b === m.from ? c.filter(k => k !== m.key) : c
    );
    const lane = CX(m.from) + 40;
    const path: [number, number][] = [
      [CX(m.from), CYO(j)],
      [lane, CYO(j)],
      [lane, BAND],
      [CX(m.to), BAND],
      [CX(m.to), CYN(neu[m.to].length)],
    ];
    const head = "키 " + m.key + " · 버킷 " + m.from + " → " + m.to;
    out.push(
      ...moveAlong(path, 6, (x, y) =>
        draw({
          head,
          old: rest,
          neu: neu.map(c => [...c]),
          oldBox: "cmp",
          fly: { x, y, key: m.key },
        })
      )
    );
    neu[m.to].push(m.key);
    old[m.from] = rest[m.from];
    out.push(
      draw({
        head,
        old: old.map(c => [...c]),
        neu: neu.map(c => [...c]),
        oldBox: "cmp",
        fill: new Map([[m.key, "act"]]),
      })
    );
  }
  return out;
}

function finish(): string[] {
  const fill = new Map<number, Fill>([
    [KEYS[0], "act"],
    [KEYS[2], "act"],
  ]);
  return tween(4, t =>
    draw({
      head: "개수 " + KEYS.length + " · 임계값 " + THRESH[1],
      old: empty(OLD_CAP),
      neu: NEW,
      fill,
      oldOpacity: lerp(1, 0.2, t),
    })
  );
}

export const viz: NetViz = {
  title: "임계값을 넘으면 테이블이 두 배가 되고 키가 다시 배치되는 모습",
  label:
    "해시 테이블 리사이즈: 용량 4 테이블이 임계값 3 을 넘어 용량 8 로 커지고 키가 새 버킷으로 옮겨지는 과정",
  W: 700,
  H: 310,
  scenes(): Scene[] {
    const s1 = [0, 1, 2].flatMap(put);
    const s2 = [...put(3), ...alert()];
    const s3 = appear();
    const s4 = moveAll();
    const s5 = finish();
    const mk = (steps: string[], caption: string, stepMs = 80): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs,
      caption,
    });
    return [
      mk(
        s1,
        "키 8, 5, 12 가 차례로 들어가고 8 과 12 는 0번 버킷에서 한 사슬이 됩니다."
      ),
      mk(s2, "키 3 이 들어와 개수가 4 가 되면 임계값 3 을 넘습니다."),
      mk(s3, "용량이 두 배인 새 테이블 칸이 만들어집니다."),
      mk(s4, "키를 하나씩 새 용량으로 다시 계산해 새 버킷으로 옮깁니다."),
      mk(
        s5,
        "8 과 12 는 용량 8 에서 0번과 4번으로 갈라지고 임계값은 6 이 됩니다."
      ),
    ];
  },
};
