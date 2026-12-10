import {
  arrow,
  circle,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, fly, scene, type Pt } from "./kdcKit.ts";

/** copy() 는 프로퍼티의 참조만 넘기고, toMutableList() 는 새 리스트를 만든다. */
export function sim() {
  const t1 = { members: ["a"] };
  const t2 = { members: t1.members };
  t2.members.push("b");
  const sharedAfterCopy = t1.members === t2.members;
  const t1Members = [...t1.members];
  const fixed = { members: [...t1.members] };
  fixed.members.push("c");
  return {
    sharedAfterCopy,
    t1Members,
    fixedMembers: [...fixed.members],
    sharedAfterFix: t1.members === fixed.members,
  };
}

const CX = (k: number) => 438 + 46 * k;

function card(y: number, title: string, name: string) {
  return (
    rect(30, y, 170, 100, "panel", 8) +
    text(115, y + 17, title, "h") +
    chip(115, y + 41, 130, "name = " + name) +
    chip(115, y + 73, 130, "members")
  );
}
const list = (y: number, items: string[]) =>
  rect(400, y, 230, 70, "panel", 8) +
  text(404, y - 6, "MutableList", "sm mut mono", "start") +
  items.map((s, k) => chip(CX(k), y + 36, 36, s)).join("");

type S = {
  t2y?: number | null;
  t2t?: string;
  name2?: string;
  g1?: number;
  g2?: number;
  end2?: number;
  l1?: string[];
  l2?: string[] | null;
  hot?: boolean;
  over?: string;
};
function draw(s: S): string {
  const {
    t2y = null,
    t2t = "t2",
    name2 = "t",
    g1 = 1,
    g2 = 0,
    end2 = 100,
    l1 = ["a"],
    l2 = null,
    hot = false,
    over = "",
  } = s;
  let g = card(30, "t1", "t") + (t2y === null ? "" : card(t2y, t2t, name2));
  g += list(52, l1) + (l2 ? list(150, l2) : "");
  if (g1 > 0)
    g += arrow(
      182,
      103,
      lerp(182, 398, g1),
      lerp(103, 80, g1),
      hot ? "wire hot" : "wire"
    );
  if (g2 > 0 && t2y !== null)
    g += arrow(
      182,
      t2y + 73,
      lerp(182, 398, g2),
      lerp(t2y + 73, end2, g2),
      hot ? "wire hot" : "wire blue"
    );
  return g + over;
}
const dot = (p: Pt) => circle(p[0], p[1], 7, "act");

export const viz: NetViz = {
  title: "copy() 는 리스트가 아니라 참조를 복사합니다",
  label:
    "Team 을 copy 하면 members 참조만 복사되어 한 MutableList 를 두 객체가 공유하고, toMutableList 로 새 리스트를 만들면 공유가 끊기는 과정",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    const T2 = 140;
    const r = sim();
    const ab = r.t1Members;
    const one = ab.slice(0, 1);
    const s1 = [
      draw({ l1: one, g1: 0 }),
      ...tween(4, g => draw({ l1: one, g1: g })),
    ];
    const s2 = [
      ...fly([115, 132], [115, T2 + 40], 4).map(p =>
        draw({ l1: one, over: dot(p) })
      ),
      draw({ l1: one, t2y: T2 }),
      draw({ l1: one, t2y: T2, name2: "u" }),
      ...tween(5, g => draw({ l1: one, t2y: T2, name2: "u", g2: g })),
    ];
    const add = fly([182, T2 + 73], [398, 100], 4).concat(
      fly([398, 100], [CX(1), 88], 2)
    );
    const two = { t2y: T2, name2: "u", g2: 1 };
    const s3 = [
      ...add.map(p => draw({ ...two, l1: one, over: dot(p) })),
      ...[true, false, true, false].map(hot => draw({ ...two, l1: ab, hot })),
    ];
    const c1 = fly([CX(0), 88], [CX(0), 186], 4);
    const c2 = fly([CX(1), 88], [CX(1), 186], 4);
    const mk = { t2y: null, l1: ab, l2: [] as string[] };
    const s4 = [
      draw(mk),
      ...c1.map((p, i) => draw({ ...mk, over: dot(p) + dot(c2[i]) })),
      draw({ l1: ab, l2: ab }),
      draw({ l1: ab, l2: ab, t2y: T2, t2t: "t3" }),
      ...tween(5, g =>
        draw({ l1: ab, l2: ab, t2y: T2, t2t: "t3", g2: g, end2: 186 })
      ),
    ];
    const fin = { l1: ab, t2y: T2, t2t: "t3", g2: 1, end2: 186 };
    const push = fly([182, T2 + 73], [398, 186], 4).concat(
      fly([398, 186], [CX(2), 186], 2)
    );
    const s5 = [
      ...push.map(p => draw({ ...fin, l2: ab, over: dot(p) })),
      draw({ ...fin, l2: r.fixedMembers }),
    ];
    return [
      scene("t1 의 members 는 MutableList 하나를 가리킵니다.", s1),
      scene(
        't1.copy(name = "u") 는 members 의 참조를 t2 에 그대로 넘깁니다.',
        s2
      ),
      scene(
        "t2.members 에 b 를 넣었는데 같은 리스트라서 t1 쪽에도 보입니다.",
        s3
      ),
      scene(
        "copy() 인자로 새 리스트를 넘기면 복사본은 처음부터 새 리스트를 가리킵니다.",
        s4
      ),
      scene("이제 t3 에만 c 가 들어가고 t1 의 리스트는 그대로입니다.", s5),
    ];
  },
};
