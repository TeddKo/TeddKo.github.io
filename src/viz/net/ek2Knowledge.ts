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

export const SCREENS = 4;
export const OLD = 20;
export const NEW = 30;

/** 같은 지식이 화면마다 복사돼 있으면 복사본마다, 공통 스타일이면 한 곳만 고친다. */
export const edits = (shared: boolean) => (shared ? 1 : SCREENS);

/** 값만 같은 두 지식을 상수 하나로 합치면 계정 정책 변경이 제목 입력까지 번진다. */
export const affected = (merged: boolean) =>
  merged ? ["아이디 입력", "제목 입력"] : ["아이디 입력"];

const sc = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs: 150,
  caption,
});

const dot = (x: number, y: number) => circle(x, y, 7, "act");
const sy = (i: number) => 30 + i * 50;
const SX = 330;
const SRC = { x: 24, y: 100, w: 92, h: 40 };
const COM = { x: 170, y: 100, w: 104, h: 40 };
const okN = (n: number) => Array.from({ length: SCREENS }, (_, k) => k < n);

function screens(
  head: string,
  shared: boolean,
  ok: boolean[],
  com: boolean,
  count: number
): string {
  let g = text(340, 16, head, "b");
  g +=
    rect(SRC.x, SRC.y, SRC.w, SRC.h, "box") +
    text(SRC.x + SRC.w / 2, SRC.y + 25, "변경", "b");
  if (shared) {
    g +=
      arrow(SRC.x + SRC.w, 120, COM.x, 120, "wire") +
      rect(COM.x, COM.y, COM.w, COM.h, com ? "cmp" : "box") +
      text(COM.x + COM.w / 2, COM.y + 25, "공통 스타일", "b");
  }
  for (let i = 0; i < SCREENS; i++) {
    g += line(
      shared ? COM.x + COM.w : SRC.x + SRC.w,
      120,
      SX,
      sy(i) + 19,
      "wire faint"
    );
    g +=
      rect(SX, sy(i), 150, 38, ok[i] ? "cmp" : "box") +
      text(SX + 75, sy(i) + 24, "화면 " + (i + 1), "b");
  }
  return g + text(590, 118, "고친 곳", "sm mut") + text(590, 142, count, "h");
}

function scattered(): Scene {
  const head = "버튼 모양이 화면마다 복사본";
  const f: string[] = [];
  for (let i = 0; i < SCREENS; i++) {
    f.push(
      ...moveAlong(
        [
          [SRC.x + SRC.w, 120],
          [SX - 4, sy(i) + 19],
        ],
        3,
        (x, y) => screens(head, false, okN(i), false, i) + dot(x, y)
      )
    );
    f.push(screens(head, false, okN(i + 1), false, i + 1));
  }
  return sc(
    f,
    "화면마다 복사본이 있으면 변경 하나에 " +
      SCREENS +
      "곳을 모두 찾아 고쳐야 합니다."
  );
}

function shared(): Scene {
  const head = "공통 스타일로 한 곳에 모음";
  const from: [number, number] = [COM.x + COM.w, 120];
  const f: string[] = [
    ...moveAlong(
      [
        [SRC.x + SRC.w, 120],
        [COM.x, 120],
      ],
      3,
      (x, y) => screens(head, true, okN(0), false, 0) + dot(x, y)
    ),
    screens(head, true, okN(0), true, edits(true)),
    ...tween(3, t => {
      let g = screens(head, true, okN(0), true, edits(true));
      for (let i = 0; i < SCREENS; i++)
        g += dot(lerp(from[0], SX - 4, t), lerp(from[1], sy(i) + 19, t));
      return g;
    }),
    screens(head, true, okN(SCREENS), true, edits(true)),
  ];
  return sc(
    f,
    "공통 스타일로 모으면 한 곳만 고쳐도 " + SCREENS + "개 화면이 따라옵니다."
  );
}

const P1 = { x: 24, y: 40, w: 116, h: 40 };
const P2 = { x: 24, y: 170, w: 116, h: 40 };
const UX = 450;
const U = [40, 166];

function policy(
  head: string,
  merged: boolean,
  c: number[],
  u: number[],
  hot: boolean[],
  note: boolean
): string {
  let g = text(340, 16, head, "b");
  g +=
    rect(P1.x, P1.y, P1.w, P1.h, "box") +
    text(P1.x + P1.w / 2, P1.y + 25, "계정 정책", "b");
  g +=
    rect(P2.x, P2.y, P2.w, P2.h, "box") +
    text(P2.x + P2.w / 2, P2.y + 25, "화면 디자인", "b");
  const cy = merged ? [105] : [40, 166];
  const names = merged ? ["상수 하나"] : ["아이디 최대", "제목 최대"];
  cy.forEach((y, i) => {
    g += rect(230, y, 110, 44, hot[i] ? "cmp" : "box");
    g += text(285, y + 18, names[i], "b");
    g += text(285, y + 36, c[i], "sm mut");
  });
  const src = (p: number) => (p ? P2.y + 20 : P1.y + 20);
  if (merged) {
    g += line(P1.x + P1.w, src(0), 230, 120, "wire faint");
    g += line(P2.x + P2.w, src(1), 230, 134, "wire faint");
    U.forEach(y => (g += line(340, 127, UX, y + 22, "wire faint")));
  } else {
    [0, 1].forEach(i => {
      g += line(P1.x + P1.w, src(i), 230, cy[i] + 22, "wire faint");
      g += line(340, cy[i] + 22, UX, U[i] + 22, "wire faint");
    });
  }
  const names2 = ["아이디 입력", "제목 입력"];
  U.forEach((y, i) => {
    const bad = note && i === 1;
    const on = hot[merged ? 1 + i : 2 + i];
    g += rect(UX, y, 130, 44, bad ? "act" : on ? "cmp" : "box");
    g += text(UX + 65, y + 18, names2[i], bad ? "b inv" : "b");
    g += text(UX + 65, y + 36, u[i], bad ? "sm inv" : "sm mut");
  });
  if (note) g += text(515, 232, "의도하지 않은 변경", "sm b hot");
  return g;
}

function changed(mergedConst: boolean): Scene {
  const merged = mergedConst;
  const head = merged
    ? "값만 같은 두 상수 합침"
    : "바뀌는 이유가 다른 지식은 따로";
  const c0 = merged ? [OLD] : [OLD, OLD];
  const c1 = merged ? [NEW] : [NEW, OLD];
  const u0 = [OLD, OLD];
  const ids = affected(merged);
  const u1 = [NEW, ids.includes("제목 입력") ? NEW : OLD];
  const hotNone = [false, false, false, false];
  const hotC = merged
    ? [true, false, false, false]
    : [true, false, false, false];
  const hotAll = merged
    ? [true, true, true, false]
    : [true, false, true, false];
  const f: string[] = [
    ...moveAlong(
      [
        [P1.x + P1.w, P1.y + 20],
        [230, merged ? 127 : 62],
      ],
      3,
      (x, y) => policy(head, merged, c0, u0, hotNone, false) + dot(x, y)
    ),
    policy(head, merged, c1, u0, hotC, false),
    ...tween(3, t => {
      const from: [number, number] = [340, merged ? 127 : 62];
      let g = policy(head, merged, c1, u0, hotC, false);
      g += dot(lerp(from[0], UX - 4, t), lerp(from[1], 62, t));
      if (merged) g += dot(lerp(from[0], UX - 4, t), lerp(from[1], 188, t));
      return g;
    }),
    policy(head, merged, c1, u1, hotAll, merged),
  ];
  return sc(
    f,
    merged
      ? "예시 값 20 이 같다고 상수 하나로 합치면 계정 정책 변경이 제목 입력까지 번집니다."
      : "따로 두면 계정 정책 변경은 아이디 입력에만 닿고 화면 디자인 쪽 값은 그대로입니다."
  );
}

export const viz: NetViz = {
  title: "같은 지식인지에 따라 변경이 퍼지는 범위가 달라진다",
  label:
    "같은 지식이 화면마다 복사돼 있으면 네 곳을 고치고 공통 스타일은 한 곳만 고치며, 값만 같은 두 상수를 합치면 정책 변경이 다른 쪽까지 번지는 애니메이션",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [scattered(), shared(), changed(true), changed(false)];
  },
};
