import {
  line,
  rect,
  text,
  lerp,
  tween,
  moveAlong,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { tag, type P } from "./gmvrKit.ts";

const Y = 92;
const XS = [150, 290, 430];
const STEP = 130;

type Ch = {
  x: number;
  y?: number;
  h: string;
  m: string;
  cls?: string;
  a?: string;
  aDx?: number;
  mDy?: number;
  mCls?: string;
};

export type Verb = "pick" | "fixup" | "reword" | "squash";
/** todo 목록의 동사별로 커밋이 어떻게 바뀌는지. 앞 커밋에 합쳐지면 true. */
export const FOLDS: Record<Verb, boolean> = {
  pick: false,
  fixup: true,
  reword: false,
  squash: true,
};

function chip(c: Ch): string {
  const y = c.y ?? Y;
  let g = rect(c.x - 46, y - 17, 92, 34, "box", 6);
  if (c.cls === "cmp") g += rect(c.x - 46, y - 17, 92, 34, "cmp", 6);
  g += text(c.x, y + 4, c.h, "mono sm b" + (c.cls === "cmp" ? " hot" : ""));
  g += text(c.x, y + 36 + (c.mDy ?? 0), c.m, "sm " + (c.mCls ?? "mut"));
  if (c.a)
    g += tag(
      c.x + (c.aDx ?? 0),
      y - 40,
      c.a,
      c.a === "fixup" || c.a === "reword" ? "cmp" : "box"
    );
  return g;
}

function row(head: string, chips: Ch[], extra = ""): string {
  return (
    text(340, 22, head, "h") +
    tag(52, Y, "main") +
    line(80, Y, 500, Y, "wire faint") +
    chips.map(chip).join("") +
    extra
  );
}

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEP,
  caption,
});

const NEW = "새 해시";
const clamp = (v: number) => Math.max(0, Math.min(1, v));

function todo(): Scene {
  const st: string[] = [];
  const def = [
    { h: "a1a1a1a", m: "로그인 화면 추가", a: "pick" },
    { h: "e8e8e8e", m: "오타 수정", a: "fixup" },
    { h: "b2b2b2b", m: "토큰 갱신 처리", a: "reword" },
  ];
  const from = [-240, 330, 330];
  for (let t = 1; t <= 8; t++) {
    const chips = def
      .map((d, i): Ch | null => {
        const p = clamp((t - 1.5 * i) / 2.5);
        const q = clamp((t - 2.5 - 1.5 * i) / 2);
        return p > 0
          ? {
              ...d,
              x: XS[i],
              y: Y - (1 - p) * 34,
              a: q > 0 ? d.a : undefined,
              aDx: (1 - q) * from[i],
            }
          : null;
      })
      .filter((c): c is Ch => c !== null);
    st.push(row("rebase -i todo", chips));
  }
  return sc("todo 의 세 커밋에 pick, fixup, reword 가 하나씩 붙습니다.", st);
}

function fold(): Scene {
  const st: string[] = [];
  const A: Ch = { x: XS[0], h: "a1a1a1a", m: "로그인 화면 추가", a: "pick" };
  const B: Ch = { x: XS[2], h: "b2b2b2b", m: "토큰 갱신 처리", a: "reword" };
  const E = { h: "e8e8e8e", m: "오타 수정", a: "fixup" };
  tween(4, t => t).forEach(t =>
    st.push(
      row("fixup", [
        { ...E, a: undefined, m: "", x: lerp(XS[1], XS[0], t) },
        A,
        { ...B, x: XS[2] },
      ])
    )
  );
  const merged: Ch = {
    x: XS[0],
    h: NEW,
    m: "로그인 화면 추가",
    cls: "cmp",
    a: "pick",
  };
  const note = text(XS[0], Y + 66, "오타 수정 메시지 버림", "sm mut");
  st.push(row("fixup", [merged, B], note));
  tween(3, t => t).forEach(t =>
    st.push(
      row(
        "fixup",
        [merged, { ...B, h: NEW, cls: "cmp", x: lerp(XS[2], XS[1], t) }],
        note
      )
    )
  );
  return sc(
    "fixup 은 앞 커밋 a1a1a1a 에 합쳐지고 뒤 커밋의 해시도 새로 바뀝니다.",
    st
  );
}

function reword(): Scene {
  const st: string[] = [];
  const A: Ch = {
    x: XS[0],
    h: NEW,
    m: "로그인 화면 추가",
    cls: "cmp",
    a: "pick",
  };
  const B: Ch = {
    x: XS[1],
    h: NEW,
    cls: "cmp",
    m: "토큰 갱신 처리",
    a: "reword",
  };
  st.push(row("reword", [A, B]));
  tween(3, t => t).forEach(t =>
    st.push(row("reword", [A, { ...B, mDy: t * 16, mCls: "mut" }]))
  );
  st.push(row("reword", [A, { ...B, m: "새 메시지", mCls: "hot b" }]));
  return sc("reword 는 메시지만 바꿉니다.", st);
}

function fixupCommit(): Scene {
  const st: string[] = [];
  const A: Ch = { x: XS[0], h: "a1a1a1a", m: "로그인 화면 추가" };
  const B: Ch = { x: XS[1], h: "b2b2b2b", m: "토큰 갱신 처리" };
  const F = { h: "fixup!", m: "로그인 화면 추가", cls: "cmp" };
  tween(4, t => t).forEach(t =>
    st.push(
      row("commit --fixup", [A, B, { ...F, x: lerp(XS[2] + 110, XS[2], t) }])
    )
  );
  return sc("fixup! 제목의 커밋이 맨 뒤에 새로 쌓입니다.", st);
}

function autosquash(): Scene {
  const st: string[] = [];
  const A: Ch = { x: XS[0], h: "a1a1a1a", m: "로그인 화면 추가" };
  const B: Ch = { x: XS[1], h: "b2b2b2b", m: "토큰 갱신 처리" };
  const F = { h: "fixup!", m: "로그인 화면 추가", cls: "cmp" };
  const path: P[] = [
    [XS[2], Y],
    [XS[2], Y + 56],
    [XS[1], Y + 56],
    [XS[1], Y],
  ];
  moveAlong(path, 6, (x, y) => [x, y] as P).forEach((p, i) => {
    const bx = lerp(XS[1], XS[2], clamp((i - 1) / 3.5));
    st.push(
      row("--autosquash", [A, { ...B, x: bx }, { ...F, x: p[0], y: p[1] }])
    );
  });
  st.push(
    row("--autosquash", [
      { ...A, a: "pick" },
      { ...F, x: XS[1], a: "fixup" },
      { ...B, x: XS[2], a: "pick" },
    ])
  );
  return sc(
    "--autosquash 가 fixup! 커밋을 대상 a1a1a1a 바로 뒤로 옮깁니다.",
    st
  );
}

function squashIn(): Scene {
  const st: string[] = [];
  const A: Ch = { x: XS[0], h: "a1a1a1a", m: "로그인 화면 추가", a: "pick" };
  const B: Ch = { x: XS[2], h: "b2b2b2b", m: "토큰 갱신 처리", a: "pick" };
  const F = { h: "fixup!", m: "로그인 화면 추가", cls: "cmp", a: "fixup" };
  tween(4, t => t).forEach(t =>
    st.push(
      row("fixup", [
        { ...F, a: undefined, m: "", x: lerp(XS[1], XS[0], t) },
        A,
        B,
      ])
    )
  );
  const merged: Ch = {
    x: XS[0],
    h: NEW,
    m: "로그인 화면 추가",
    cls: "cmp",
    a: "pick",
  };
  st.push(row("fixup", [merged, B]));
  tween(3, t => t).forEach(t =>
    st.push(
      row("fixup", [
        merged,
        { ...B, h: NEW, cls: "cmp", x: lerp(XS[2], XS[1], t) },
      ])
    )
  );
  return sc(
    "fixup 으로 바뀐 커밋이 a1a1a1a 로 합쳐져 리뷰 반영이 한 커밋 안에 들어갑니다.",
    st
  );
}

export const viz: NetViz = {
  title: "rebase -i 로 커밋을 합치고 고치는 과정",
  label:
    "todo 의 pick, fixup, reword 가 커밋을 합치거나 메시지만 고치고, fixup! 커밋이 autosquash 로 대상 바로 뒤로 옮겨져 합쳐지는 과정",
  W: 680,
  H: 190,
  scenes: () => [
    todo(),
    fold(),
    reword(),
    fixupCommit(),
    autosquash(),
    squashIn(),
  ],
};
