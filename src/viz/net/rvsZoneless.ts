import {
  speed,
  H,
  PX,
  PY,
  W,
  compPanel,
  domPanel,
  dots,
  frameBox,
  head,
  legend,
  scene,
  type DS,
  type NS,
  type Pt,
} from "./rvsCommon.ts";
import { moveAlong, rect, text, type NetViz } from "./svg.ts";

const X = PX[1] + 40;
const ZONE = { y: PY + 44, h: 32 };
const SCH = { y: PY + 100, h: 34 };
const SIG = { y: PY + 160, h: 32 };
const BW = 100;
const CX = X + BW / 2;
const JY = PY + 52;

type K = "box" | "cmp" | "act" | "off";
type St = {
  head: string;
  comp: NS[];
  zone: K;
  sch: K;
  sigHit: boolean;
  n: number;
  job: Pt | null;
  dom: DS[];
  num: number;
  dots: Pt[];
};
const base: St = {
  head: "",
  comp: ["idle", "idle", "idle"],
  zone: "box",
  sch: "box",
  sigHit: false,
  n: 0,
  job: null,
  dom: ["idle", "idle", "idle"],
  num: 0,
  dots: [],
};

const tx = (k: K) => (k === "act" ? "b inv" : k === "off" ? "sm mut" : "b");

function draw(s: St): string {
  let g =
    head(s.head) +
    compPanel(0, 3, s.comp, "컴파일된 템플릿") +
    frameBox(1, "변경 감지") +
    rect(X, ZONE.y, BW, ZONE.h, s.zone, 6) +
    text(CX, ZONE.y + 20, "zone.js", tx(s.zone) + " mono") +
    rect(X, SCH.y, BW, SCH.h, s.sch, 6) +
    text(CX, SCH.y + 21, "변경 감지", tx(s.sch)) +
    rect(X, SIG.y, BW, SIG.h, s.sigHit ? "cmp" : "box", 6) +
    text(CX, SIG.y + 20, "count " + s.n, "b") +
    text(CX, SIG.y + SIG.h + 14, "signal", "sm mut");
  g += domPanel(2, 3, s.dom, s.num);
  if (s.job)
    g +=
      rect(s.job[0] - 28, s.job[1] - 11, 56, 22, "box", 11) +
      text(s.job[0], s.job[1] + 4, "비동기", "sm b");
  return g + dots(s.dots) + legend("run", "hit", "dom", "skip");
}
const F = (s: St, p: Partial<St>) => draw({ ...s, ...p });
const pts = (p: Pt[], n: number) => moveAlong(p, n, (x, y): Pt => [x, y]);

const JX = X + BW + 34;

export const viz: NetViz = {
  title: "Angular 변경 감지: zone.js 와 zoneless",
  label:
    "Angular 에서 zone.js 가 비동기 작업마다 변경 감지를 일으키던 방식과 zoneless 에서 signal 이 바뀔 때만 변경 감지를 예약하는 방식",
  W,
  H,
  scenes() {
    const a: St = { ...base, head: "예전: zone.js 방식" };
    const b: St = { ...a, zone: "act" };
    const mv = () =>
      pts(
        [
          [600, JY],
          [JX, JY],
        ],
        4
      );
    const s1 = [draw(a)];
    for (let i = 0; i < 3; i++) {
      s1.push(
        ...mv().map(p => F(a, { job: p })),
        F(b, { job: [JX, JY] }),
        ...pts(
          [
            [CX, ZONE.y + ZONE.h + 3],
            [CX, SCH.y - 3],
          ],
          2
        ).map(p => F(b, { dots: [p] })),
        draw({ ...b, sch: "act" })
      );
    }
    const c: St = { ...base, head: "21 부터: zoneless", zone: "off" };
    const s2 = [draw(c)];
    for (let i = 0; i < 2; i++) {
      s2.push(...mv().map(p => F(c, { job: p })), F(c, { job: [JX, JY] }));
    }
    const click = pts(
      [
        [PX[2] + 105 - 18, PY + 80],
        [X + BW + 3, SIG.y + 16],
      ],
      6
    );
    const c2: St = { ...c, n: 1, sigHit: true };
    const up = pts(
      [
        [CX, SIG.y - 3],
        [CX, SCH.y + SCH.h + 3],
      ],
      2
    );
    s2.push(
      ...click.map(p => F(c, { dots: [p] })),
      draw(c2),
      ...up.map(p => F(c2, { dots: [p] })),
      draw({ ...c2, sch: "cmp" })
    );
    const d: St = { ...c2, head: "컴파일된 템플릿 실행", sch: "cmp" };
    const toT = pts(
      [
        [X - 3, SCH.y + 14],
        [150, PY + 84],
      ],
      5
    );
    const d2: St = { ...d, sch: "box", comp: ["run", "idle", "idle"] };
    const s3 = [
      draw(d),
      ...toT.map(p => F(d, { dots: [p] })),
      draw(d2),
      draw({ ...d2, comp: ["run", "idle", "run"] }),
    ];
    const e: St = {
      ...d2,
      head: "바뀐 DOM 노드 갱신",
      comp: ["idle", "idle", "run"],
      sch: "box",
    };
    const route = pts(
      [
        [205, PY + 150],
        [440, PY + 150],
        [470, PY + 178],
        [PX[2] + 160, PY + 178],
        [PX[2] + 160, PY + 166],
      ],
      10
    );
    const dom: DS[] = ["idle", "idle", "done"];
    const s4 = [
      ...route.map(p => F(e, { dots: [p] })),
      draw({ ...e, dom, num: 1 }),
    ];
    return speed(
      [
        scene(s1, "zone.js 방식에서는 비동기 작업마다 변경 감지가 일어납니다."),
        scene(
          s2,
          "zoneless 에서는 비동기 작업이 지나가도 변경 감지가 없고 signal 이 바뀔 때만 예약됩니다."
        ),
        scene(s3, "예약된 변경 감지가 컴파일된 템플릿을 실행합니다."),
        scene(s4, "템플릿이 가상 DOM 없이 바뀐 DOM 노드를 직접 고칩니다."),
      ],
      90
    );
  },
};
