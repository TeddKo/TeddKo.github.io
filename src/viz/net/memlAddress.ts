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

/** 힙은 높은 주소 쪽, 스택은 낮은 주소 쪽으로 자란다. */
export const GROW = { 힙: "높은 주소", 스택: "낮은 주소" } as const;

const CX = 230;
const CW = 240;
const TOP = 32;
const BASE = 252;
const ROW = 28;
const BSS_Y = BASE;
const DATA_Y = BASE + ROW;
const CODE_Y = BASE + 2 * ROW;
const CODE_W = 120;
const MOVE = 4;
const SPEED = 3;

type Chip = { x: number; y: number; w: number; t: string; mv?: boolean };
type St = {
  sh: number;
  hh: number;
  load: string[];
  file?: boolean;
  chips: Chip[];
  grow?: boolean;
  kill?: boolean;
  hit?: boolean;
};

const chip = (c: Chip) =>
  rect(c.x, c.y, c.w, 20, c.mv ? "act" : "box", 5) +
  text(c.x + c.w / 2, c.y + 14, c.t, c.mv ? "sm b inv" : "sm");

function draw(st: St): string {
  const on = (k: string) => st.load.includes(k);
  const stk = st.kill ? "off" : "box";
  const gy = TOP + st.sh;
  const gh = BASE - st.hh - gy;
  let lab = "";
  let g = text(CX + CW / 2, 20, "높은 주소", "sm mut");
  g += rect(CX, TOP, CW, st.sh, stk, 6);
  lab += text(CX + 8, TOP + 18, "스택", "b", "start");
  g += rect(CX, gy, CW, gh, "soft", 6);
  lab += text(CX + 8, gy + 15, "빈 구간", "sm mut", "start");
  g += rect(CX, BASE - st.hh, CW, st.hh, stk, 6);
  lab += text(CX + 8, BASE - 10, "힙", "b", "start");
  const reg = (k: string, y: number, w: number, label: string, x = CX) => {
    lab += text(x + 8, y + 19, label, on(k) ? "b" : "mut", "start");
    return rect(x, y, w, ROW, st.kill ? "off" : on(k) ? "box" : "soft", 6);
  };
  g += reg("bss", BSS_Y, CW, "BSS");
  if (on("bss") && !st.kill)
    lab += text(CX + CW - 10, BSS_Y + 19, "0 0 0 0 0", "sm mono mut", "end");
  g += reg("data", DATA_Y, CW, "데이터");
  if (st.hit) {
    g += rect(CX, CODE_Y, CODE_W, ROW, "cmp", 6);
    lab += text(CX + 8, CODE_Y + 19, "코드", "b hot", "start");
  } else g += reg("code", CODE_Y, CODE_W, "코드");
  g += reg("code", CODE_Y, CW - CODE_W, "읽기 전용", CX + CODE_W);
  g += text(CX + CW / 2, CODE_Y + ROW + 14, "낮은 주소", "sm mut");
  if (st.file) {
    g +=
      rect(12, BASE - 26, 116, 110, "panel", 8) +
      text(70, BASE - 10, "실행 파일", "sm mut");
    g +=
      rect(20, DATA_Y + 4, 100, 20, "box", 5) +
      text(70, DATA_Y + 18, "데이터", "sm");
    g +=
      rect(20, CODE_Y + 4, 100, 20, "box", 5) +
      text(70, CODE_Y + 18, "코드", "sm");
    g +=
      rect(20, BSS_Y + 4, 100, 20, "off", 5) +
      text(70, BSS_Y + 18, "BSS 크기만", "sm mut");
  }
  if (st.grow) {
    const x = CX + CW / 2;
    g += arrow(x, gy + 2, x, gy + 18, "wire hot");
    g += arrow(x, BASE - st.hh - 2, x, BASE - st.hh - 18, "wire hot");
    g += text(CX + CW + 12, gy + 14, GROW.스택 + " 쪽으로", "sm mut", "start");
    g += text(
      CX + CW + 12,
      BASE - st.hh - 6,
      GROW.힙 + " 쪽으로 (brk)",
      "sm mut",
      "start"
    );
  }
  for (const c of st.chips) g += chip(c);
  return g + lab;
}

const SH0 = 44;
const HH0 = 32;
const SH1 = 70;
const HH1 = 80;

/** 변수 칩이 놓이는 자리. */
const REST: Chip[] = [
  { x: CX + 52, y: DATA_Y + 4, w: 74, t: "initialized" },
  { x: CX + 132, y: DATA_Y + 4, w: 36, t: "msg" },
  { x: CX + 40, y: BSS_Y + 4, w: 56, t: "counter" },
  { x: CX + CODE_W + 64, y: CODE_Y + 4, w: 52, t: '"hello"' },
  { x: CX + 48, y: TOP + 4, w: 46, t: "local" },
  { x: CX + 98, y: TOP + 4, w: 24, t: "p" },
  { x: CX + 34, y: BASE - 26, w: 60, t: "16바이트" },
];

const none: St = { sh: SH0, hh: HH0, load: [], chips: [] };
const ALL = ["code", "data", "bss"];

export const viz: NetViz = {
  title: "프로세스 주소 공간에 영역이 놓이는 과정",
  label:
    "높은 주소의 스택부터 힙, BSS, 데이터, 코드가 놓이고 힙과 스택이 자라며 코드 영역 쓰기는 프로세스를 종료시키는 과정",
  W: 680,
  H: 350,
  scenes(): Scene[] {
    const out: Scene[] = [];
    const scene = (steps: string[], caption: string, stepMs = 80) =>
      out.push({ svg: steps[steps.length - 1], steps, stepMs, caption });

    const s1: string[] = [draw({ ...none, file: true })];
    const rows: [string, number][] = [
      ["code", CODE_Y],
      ["data", DATA_Y],
      ["bss", BSS_Y],
    ];
    const names: Record<string, string> = {
      code: "코드",
      data: "데이터",
      bss: "BSS",
    };
    const loaded: string[] = [];
    for (const [k, y] of rows) {
      tween(MOVE, f => f).forEach((f, i, a) => {
        if (i === a.length - 1) loaded.push(k);
        const c: Chip[] =
          i === a.length - 1
            ? []
            : [
                {
                  x: lerp(20, CX + 4, f),
                  y: y + 4,
                  w: 100,
                  t: names[k],
                  mv: true,
                },
              ];
        s1.push(draw({ ...none, file: true, load: [...loaded], chips: c }));
      });
    }
    scene(
      s1,
      "실행 파일의 코드, 데이터, BSS 가 낮은 주소 쪽에 자리 잡고 BSS 는 0 으로 채워집니다."
    );

    const s2: string[] = [];
    REST.forEach((r, k) => {
      tween(SPEED, f => f).forEach((f, i, a) => {
        const rest = REST.slice(0, k + (i === a.length - 1 ? 1 : 0));
        const mv: Chip[] =
          i === a.length - 1 ? [] : [{ ...r, x: lerp(20, r.x, f), mv: true }];
        s2.push(draw({ ...none, load: ALL, chips: [...rest, ...mv] }));
      });
    });
    scene(s2, "변수 칩이 하나씩 자기 영역으로 옮겨 가 놓입니다.");

    const s3 = tween(8, f =>
      draw({
        ...none,
        sh: lerp(SH0, SH1, f),
        hh: lerp(HH0, HH1, f),
        load: ALL,
        chips: REST,
        grow: true,
      })
    );
    scene(
      s3,
      "실행 중에는 힙이 높은 주소 쪽으로, 스택이 낮은 주소 쪽으로 자라 둘 사이의 빈 구간이 줄어듭니다."
    );

    const base4: St = { sh: SH1, hh: HH1, load: ALL, chips: REST };
    const gy = TOP + SH1;
    const gapY = gy + 30;
    const lib: Chip = { x: CX + 8, y: gapY, w: 104, t: "공유 라이브러리" };
    const map: Chip = { x: CX + 124, y: gapY, w: 76, t: "파일 매핑" };
    const s4: string[] = [];
    for (const c of [lib, map])
      tween(MOVE, f => f).forEach((f, i, a) => {
        const done = c === map ? [lib] : [];
        const fin = i === a.length - 1;
        s4.push(
          draw({
            ...base4,
            chips: [
              ...REST,
              ...done,
              ...(fin ? [c] : [{ ...c, x: lerp(560, c.x, f), mv: true }]),
            ],
          })
        );
      });
    scene(
      s4,
      "공유 라이브러리와 파일 매핑(mmap)은 이 빈 구간에 놓이는 것이 일반적입니다."
    );

    const s5: string[] = [];
    const wy = CODE_Y + 4;
    const wr = (x: number, hit: boolean) =>
      draw({
        ...base4,
        chips: [...REST, { x, y: wy, w: 44, t: "쓰기", mv: true }],
        hit,
      });
    tween(MOVE, f => f).forEach(f => s5.push(wr(lerp(20, CX - 48, f), false)));
    s5.push(wr(CX - 48, true), wr(CX - 48, true));
    tween(3, f => f).forEach(f => s5.push(wr(lerp(CX - 48, 20, f), true)));
    s5.push(
      draw({ ...base4, chips: [], kill: true, hit: true }) +
        text(CX + CW + 14, CODE_Y + 19, "프로세스 종료", "b hot", "start")
    );
    scene(s5, "쓰기 칩이 읽기 전용 코드 영역에 닿으면 프로세스가 종료됩니다.");
    return out;
  },
};
