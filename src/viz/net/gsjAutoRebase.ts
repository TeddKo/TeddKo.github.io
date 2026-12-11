import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, clamp01, go, last, node, scene, tagBox } from "./gsjKit.ts";

export const CHANGE = ["a", "b", "c", "d"];
export const COMMIT_BEFORE = [1, 2, 3, 4];
export const COMMIT_AFTER = [1, 5, 6, 7];

const X = [150, 270, 390, 510];
const Y0 = 100;
const Y1 = 195;

type S = {
  k: number[];
  rb: boolean[];
  gp: number[];
  fresh: boolean[];
  dot: [number, number, number] | null;
  ptr: number;
};

const s0: S = {
  k: [0, 0, 0, 0],
  rb: [false, false, false, false],
  gp: [0, 0, 0, 0],
  fresh: [false, false, false, false],
  dot: null,
  ptr: 0,
};

const gy = (p: number) => lerp(Y0, Y1, p);

function draw(s: S): string {
  let g =
    text(14, Y0 + 4, "change ID", "sm mut", "start") +
    text(14, Y0 + 36, "commit ID", "sm mut", "start");
  for (let i = 0; i < 3; i++) {
    if (s.k[i + 1] < 1) continue;
    if (s.rb[i + 1]) {
      g += line(X[i] + 18, Y0, X[i + 1] - 18, Y0);
      if (s.rb[i] && s.gp[i] > 0 && s.gp[i + 1] > 0)
        g += line(
          X[i] + 18,
          gy(s.gp[i]),
          X[i + 1] - 18,
          gy(s.gp[i + 1]),
          "wire dash faint"
        );
      else if (!s.rb[i] && s.gp[i + 1] > 0)
        g += line(
          X[i],
          Y0 + 18,
          X[i + 1] - 12,
          gy(s.gp[i + 1]) - 14,
          "wire dash faint"
        );
    } else if (s.rb[i]) {
      g += line(X[i] + 18, gy(s.gp[i]), X[i + 1] - 14, Y0 + 14, "wire dash");
    } else g += line(X[i] + 18, Y0, X[i + 1] - 18, Y0);
  }
  for (let i = 0; i < 4; i++) {
    const done = s.k[i] >= 1;
    if (s.gp[i] > 0) {
      const y = gy(s.gp[i]);
      g += circle(X[i], y, 18, "off") + text(X[i], y + 4, CHANGE[i], "b mut");
      if (s.gp[i] >= 1)
        g +=
          rect(X[i] - 18, y + 22, 36, 20, "off", 4) +
          text(X[i], y + 36, COMMIT_BEFORE[i], "mono sm mut");
    }
    g += node(X[i], Y0, CHANGE[i], s.fresh[i] ? "cmp" : "box", 18, s.k[i]);
    if (done)
      g +=
        rect(X[i] - 18, Y0 + 22, 36, 20, s.fresh[i] ? "cmp" : "box", 4) +
        text(
          X[i],
          Y0 + 36,
          s.fresh[i] ? COMMIT_AFTER[i] : COMMIT_BEFORE[i],
          "mono sm"
        );
  }
  if (s.k[3] >= 1) g += text(X[3], Y0 - 28, "@", "b hot");
  if (s.ptr > 0) {
    const t1 = lerp(54, 76, s.ptr);
    const t2 = lerp(252, 238, s.ptr);
    g +=
      arrow(X[1], 60, X[1], t1 + 4, "wire hot") +
      tagBox(X[1], 48, 132, "change ID 로 가리킴", "cmp") +
      arrow(X[1], 252, X[1], t2 - 2, "wire") +
      tagBox(X[1], 264, 132, "commit ID 로 가리킴", "box");
  }
  if (s.dot)
    g +=
      text(s.dot[0] + 16, s.dot[1] + 4, "b 수정", "sm b hot", "start") +
      chip(s.dot);
  return g;
}

const legend =
  circle(190, 299, 6, "off") +
  text(202, 303, "교체된 옛 커밋", "sm mut", "start") +
  rect(320, 290, 24, 14, "cmp", 3) +
  text(350, 302, "새로 만들어진 커밋", "sm mut", "start") +
  text(520, 302, "ID 값은 예시", "sm mut", "start");

const frame = (s: S) =>
  text(340, 16, "하위 커밋 수정과 자손 재생성", "b") + draw(s) + legend;

/** 커밋 i 를 다시 만든다. 옛 커밋은 아래 줄로 내려가 점선이 되고 새 커밋이 제자리에서 자란다. */
function rewrite(s: S, i: number): S[] {
  const a = go(
    { ...s, rb: s.rb.map((v, n) => (n === i ? true : v)) },
    5,
    t => ({
      gp: s.gp.map((v, n) => (n === i ? t : v)),
      k: s.k.map((v, n) => (n === i ? 0 : v)),
    })
  );
  const b = go(last(a), 4, t => ({ k: s.k.map((v, n) => (n === i ? t : v)) }));
  return [
    ...a,
    ...b.map((x, n) =>
      n === b.length - 1
        ? { ...x, fresh: x.fresh.map((v, m) => (m === i ? true : v)) }
        : x
    ),
  ];
}

export const viz: NetViz = {
  title: "jj 의 자손 자동 rebase",
  label:
    "jj 에서 b 를 고치면 b 의 commit ID 가 새로 나오고 change ID 는 유지되며, c 와 d 가 새 b 위에 자동으로 다시 만들어지고 change ID 로 가리키면 새 커밋을 따라가는 과정",
  W: 680,
  H: 312,
  scenes(): Scene[] {
    const out: Scene[] = [];
    let s = s0;
    const push = (caption: string, f: S[]) => {
      out.push(scene(caption, f.map(frame), 150));
      s = last(f);
    };
    push(
      "a, b, c, d 네 커밋이 이어지고 d 는 @ 가 가리키는 작업 중 커밋이며, change ID 와 commit ID 가 하나씩 있습니다.",
      go(s, 8, t => ({ k: [0, 1, 2, 3].map(i => clamp01(t * 4 - i)) }))
    );
    const fly = moveAlong(
      [
        [X[1] + 50, 38],
        [X[1], Y0 - 22],
      ],
      6,
      (x, y) => ({ ...s, dot: [x, y, 6] as [number, number, number] })
    );
    push("b 를 고치면 commit ID 만 새로 나오고, 옛 b 는 점선으로 남습니다.", [
      ...fly,
      ...rewrite({ ...s, dot: null }, 1),
    ]);
    const c = rewrite(s, 2);
    push("c 와 d 도 새 b 위에 차례로 다시 만들어지고, commit ID 만 바뀝니다.", [
      ...c,
      ...rewrite(last(c), 3),
    ]);
    push(
      "commit ID 로 가리키면 옛 b 에 남고, change ID 로 가리키면 새 b 를 따라갑니다.",
      go(s, 5, t => ({ ptr: t }))
    );
    return out;
  },
};
