import {
  arrow,
  circle,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, sceneOf, type Pt } from "./kdpUtil.ts";

export type Kind = "del" | "inh";

/** sendUrgent 가 내부에서 send 를 부를 때, 위임은 안쪽 객체의 send 로, 상속은 재정의된 send 로 간다. */
export function innerSendLandsOn(kind: Kind): "inner" | "override" {
  return kind === "del" ? "inner" : "override";
}

const PW = 325;
const PX = [10, 345];
const Y = { t1: 100, t2: 132, b1: 212, b2: 244 };
const X = 170;
const OUT: Pt = [262, 128];

type Out = { label: string; blue: boolean } | null;
type St = { hl: string[]; dot: { p: Pt; blue: boolean } | null; out: Out };
const idle = (out: Out = null): St => ({ hl: [], dot: null, out });

const rowBox = (
  px: number,
  key: keyof typeof Y,
  label: string,
  st: St,
  soft: boolean
) =>
  rect(
    px + 12,
    Y[key] - 13,
    180,
    26,
    st.hl.includes(key) ? "cmp" : soft ? "soft" : "panel",
    6
  ) + text(px + 22, Y[key] + 4, label, "sm mono b", "start");

function panel(i: number, kind: Kind, st: St): string {
  const px = PX[i];
  let g =
    rect(px, 28, PW, 262, "panel", 8) +
    text(
      px + PW / 2,
      46,
      kind === "del" ? "위임 (by inner)" : "상속 (가정)",
      "h"
    ) +
    rect(px + 8, 58, 190, 96, "panel", 8) +
    text(
      px + 18,
      74,
      kind === "del" ? "PrefixedNotifier" : "자식 클래스",
      "sm b mut",
      "start"
    ) +
    rowBox(px, "t1", "send()", st, false) +
    rowBox(px, "t2", "sendUrgent()", st, kind === "inh") +
    rect(px + 8, 170, 190, 96, "panel", 8) +
    text(
      px + 18,
      186,
      kind === "del" ? "ConsoleNotifier" : "부모 클래스",
      "sm b mut",
      "start"
    ) +
    rowBox(px, "b1", "send()", st, false) +
    rowBox(px, "b2", "sendUrgent()", st, false) +
    (kind === "del"
      ? line(px + 100, 154, px + 100, 170, "wire") +
        text(px + 108, 166, "inner", "sm mut", "start")
      : arrow(px + 100, 154, px + 100, 170, "wire dash") +
        text(px + 108, 166, "상속", "sm mut", "start")) +
    text(px + 262, 102, "출력", "sm mut") +
    rect(px + 208, 110, 108, 36, "soft", 8);
  if (st.out)
    g += chip(
      px + OUT[0],
      OUT[1],
      96,
      st.out.label,
      st.out.blue ? "bluebox" : "box",
      st.out.blue ? "sm b inv" : "sm b",
      24
    );
  if (st.dot)
    g += circle(
      px + st.dot.p[0],
      st.dot.p[1],
      7,
      st.dot.blue ? "bluebox" : "act"
    );
  return g;
}

const draw = (head: string, a: St, b: St) =>
  text(340, 16, head, "b") + panel(0, "del", a) + panel(1, "inh", b);

type WP = { p: Pt; hl?: string; blue?: boolean };

/** 경유점을 따라 걸으며 도달한 경유점의 강조와 색을 반영한 상태열. 마지막 상태에 out 이 붙는다. */
function walk(wps: WP[], per: number, out: Out): St[] {
  const frames: St[] = [];
  for (let k = 1; k < wps.length; k++) {
    for (let s = 1; s <= per; s++) {
      const u = s / per;
      const p: Pt = [
        wps[k - 1].p[0] + (wps[k].p[0] - wps[k - 1].p[0]) * u,
        wps[k - 1].p[1] + (wps[k].p[1] - wps[k - 1].p[1]) * u,
      ];
      const reached = wps.slice(0, u === 1 ? k + 1 : k);
      frames.push({
        hl: reached.flatMap(w => (w.hl ? [w.hl] : [])).slice(-1),
        dot: { p, blue: reached.some(w => w.blue) },
        out: null,
      });
    }
  }
  const last = wps[wps.length - 1];
  frames.push({ hl: last.hl ? [last.hl] : [], dot: null, out });
  return frames;
}

const pair = (head: string, a: St[] | St, b: St[] | St) => {
  const n = Math.max(
    Array.isArray(a) ? a.length : 1,
    Array.isArray(b) ? b.length : 1
  );
  return Array.from({ length: n }, (_, k) =>
    draw(
      head,
      Array.isArray(a) ? a[Math.min(k, a.length - 1)] : a,
      Array.isArray(b) ? b[Math.min(k, b.length - 1)] : b
    )
  );
};

export const viz: NetViz = {
  title: "같은 호출이 위임과 상속에서 가는 길",
  label:
    "send 와 sendUrgent 호출이 위임 방식과 상속 방식에서 서로 다른 메서드로 이어지는 과정",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const top: Pt = [14, 56];
    const viaSuper: WP[] = [
      { p: top },
      { p: [X, 56] },
      { p: [X, Y.t1], hl: "t1", blue: true },
      { p: [X, Y.b1], hl: "b1", blue: true },
      { p: [OUT[0], Y.b1], blue: true, hl: "b1" },
      { p: OUT, blue: true },
    ];
    const urgent: WP[] = [
      { p: top },
      { p: [X, 56] },
      { p: [X, Y.t2], hl: "t2" },
      { p: [X, Y.b2], hl: "b2" },
      { p: [OUT[0], Y.b2], hl: "b2" },
      { p: OUT },
    ];
    const hypo = (kind: Kind): WP[] =>
      innerSendLandsOn(kind) === "inner"
        ? [
            { p: [X, Y.b2], hl: "b2" },
            { p: [X, Y.b1], hl: "b1" },
            { p: [OUT[0], Y.b1], hl: "b1" },
            { p: OUT },
          ]
        : [
            { p: [X, Y.b2], hl: "b2" },
            { p: [196, Y.b2] },
            { p: [196, Y.t1], hl: "t1", blue: true },
            { p: [150, Y.t1], hl: "t1", blue: true },
            { p: [150, Y.b1], hl: "b1", blue: true },
            { p: [OUT[0], Y.b1], hl: "b1", blue: true },
            { p: OUT, blue: true },
          ];
    const O1 = { label: "[app] msg", blue: true };
    const O2 = { label: "!! msg", blue: false };
    const O3 = { label: "[app] !! msg", blue: true };
    const head = "sendUrgent 가 send 를 부르면 (가정)";
    const s1 = pair("send 호출", walk(viaSuper, 3, O1), walk(viaSuper, 3, O1));
    const s2 = pair(
      "sendUrgent 호출",
      walk(urgent, 3, O2),
      walk(urgent, 3, O2)
    );
    const s3 = pair(head, walk(hypo("del"), 3, O2), idle());
    const s4 = pair(head, idle(O2), walk(hypo("inh"), 2, O3));
    return [
      sceneOf(
        s1,
        "send() 는 접두사를 붙이는 재정의를 거쳐 원래 구현에 닿아 두 방식 모두 [app] 이 붙습니다."
      ),
      sceneOf(
        s2,
        "sendUrgent() 는 재정의가 없어 두 방식 모두 원래 구현에 닿습니다."
      ),
      sceneOf(
        s3,
        "위임에서는 원래 구현이 자기 send() 를 불러 접두사가 붙지 않습니다."
      ),
      sceneOf(
        s4,
        "상속에서는 부모의 호출이 자식의 재정의 send() 로 가 접두사가 붙습니다."
      ),
    ];
  },
};
