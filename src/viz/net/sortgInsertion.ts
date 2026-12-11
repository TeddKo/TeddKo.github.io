import { insertionFrames } from "../sort/insertionFrames.ts";
import { lerp, text, tween, type NetViz, type Scene } from "./svg.ts";
import {
  INPUT6,
  drawPic,
  fit,
  scene,
  slotX,
  barsOf,
  GEO,
  type Bar,
  type Pic,
  type Role,
} from "./sortgKit.ts";

export const frames = () => insertionFrames(INPUT6);
const LG: [Role, string][] = [
  ["key", "키"],
  ["cmp", "비교"],
  ["move", "밀림"],
  ["dim", "아직 안 본 값"],
  ["sorted", "확정"],
];
/** 키는 기준선 아래로 빼 둔다. 밀려 오는 막대와 세로 구간이 겹치지 않는다. */
const keyDown = (v: number) => v * GEO.unit + 18;
const GI = { ...GEO, legendY: 322 };

/** 바깥 반복 하나(키 하나)의 모델 프레임 묶음. */
function groups() {
  const fs = frames();
  const out: (typeof fs)[] = [];
  const endOf = (f: (typeof fs)[number]) => f.dim.lastIndexOf(false);
  fs.slice(0, -1).forEach(f => {
    const g = out[out.length - 1];
    if (g && endOf(g[0]) === endOf(f)) g.push(f);
    else out.push([f]);
  });
  return { fs, out };
}

/** 키를 들어 올리고, 큰 이웃을 한 칸씩 오른쪽으로 민 뒤, 빈 자리에 내려놓는 프레임들. */
function groupPics(
  g: ReturnType<typeof frames>,
  c0: number,
  s0: number
): Pic[] {
  const i = g[0].dim.lastIndexOf(false);
  const key = g[0].values[i];
  const KEY_UP = keyDown(key);
  const slots: (number | null)[] = g[0].values.map((v, k) =>
    k === i ? null : v
  );
  let gap = i;
  let c = c0;
  let s = s0;
  const pics: Pic[] = [];
  const rest = (k: number): Role => (k > i ? "dim" : "idle");
  const draw = (
    keyX: number,
    keyDy: number,
    over: Record<number, Bar> = {}
  ): Pic => {
    const bars: Bar[] = [];
    slots.forEach((v, k) => {
      if (v === null) return;
      bars.push(over[k] ?? { v, x: slotX(k), dy: 0, role: rest(k) });
    });
    bars.push({ v: key, x: keyX, dy: keyDy, role: "key" });
    return {
      bars,
      head: "비교 " + c + " · 이동 " + s,
      under: text(keyX, GEO.base + keyDy + 16, "키", "sm b"),
    };
  };
  pics.push(...tween(3, t => draw(slotX(gap), lerp(0, KEY_UP, t))));
  g.forEach((f, t) => {
    if (!f.roles.includes("compare")) return;
    c = f.compares;
    const nb = gap - 1;
    const shifts = g[t + 1]?.roles.includes("swap") ?? false;
    pics.push(
      draw(slotX(gap), KEY_UP, {
        [nb]: { v: slots[nb]!, x: slotX(nb), dy: 0, role: "cmp" },
      })
    );
    if (!shifts) return;
    s = g[t + 1].swaps;
    const v = slots[nb]!;
    const from = gap;
    pics.push(
      ...tween(2, u =>
        draw(lerp(slotX(from), slotX(nb), u), KEY_UP, {
          [nb]: { v, x: lerp(slotX(nb), slotX(from), u), dy: 0, role: "move" },
        })
      )
    );
    slots[from] = v;
    slots[nb] = null;
    gap = nb;
  });
  pics.push(...tween(3, t => draw(slotX(gap), lerp(KEY_UP, 0, t))));
  slots[gap] = key;
  return pics;
}

export function summary() {
  const { fs, out } = groups();
  const last = fs[fs.length - 1];
  return { compares: last.compares, shifts: last.swaps, keys: out.length };
}

const SPLIT = [2, 3, 4, 5];
const CAPS = [
  "키를 아래로 빼 두고 큰 값을 한 칸씩 오른쪽으로 밀어 자리를 냅니다",
  "키 1 이 앞부분 전체를 밀어내고 맨 앞 칸에 내려앉습니다",
  "키 5 는 6 만 밀고 4 앞에서 멈춥니다",
  "키 3 이 6, 5, 4 를 밀고 2 뒤에 내려앉아 끝납니다",
];

export const viz: NetViz = {
  title: "삽입 정렬: 새 값을 정렬된 앞부분에 끼워 넣기",
  label: "숫자 6개 [6, 2, 4, 1, 5, 3] 을 삽입 정렬하는 과정",
  W: 680,
  H: 336,
  scenes() {
    const { fs, out } = groups();
    const scenes: Scene[] = [];
    let c = 0;
    let s = 0;
    let gi = 0;
    for (let k = 0; k < SPLIT.length; k++) {
      const pics: Pic[] = [];
      for (; gi < SPLIT[k]; gi++) {
        const g = out[gi];
        pics.push(...groupPics(g, c, s));
        const l = g[g.length - 1];
        c = l.compares;
        s = l.swaps;
      }
      if (k === SPLIT.length - 1) {
        const f = fs[fs.length - 1];
        pics.push({
          bars: barsOf(f),
          head: "비교 " + f.compares + " · 이동 " + f.swaps,
        });
      }
      scenes.push(
        scene(
          pics.map(p => drawPic(p, LG, GI)),
          CAPS[k]
        )
      );
    }
    return fit(scenes);
  },
};
