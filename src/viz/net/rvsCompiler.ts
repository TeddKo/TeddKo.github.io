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
  mix,
  ring,
  scene,
  type DS,
  type NS,
  type Pt,
} from "./rvsCommon.ts";
import { circle, line, moveAlong, rect, text, type NetViz } from "./svg.ts";

const ROWY = [PY + 78, PY + 126, PY + 174];
const NEWX = PX[1] + 40;
const OLDX = PX[1] + 140;
const CHIP: Pt = [PX[0] + 110, PY + 115];
const NODES = ["Counter", "Label", "Icon"];

type V = "soft" | "act" | "box" | "cmp" | "off";
type St = {
  head: string;
  cnt: number;
  chip: boolean;
  comp: NS[];
  ringR: number;
  dots: Pt[];
  vNew: V[];
  vOld: V[];
  hot: boolean;
  nums: [number, number];
  dom: DS[];
  num: number;
};

const idle5 = (): NS[] => ["idle", "idle", "idle", "idle", "idle"];
const dom0 = (): DS[] => ["idle", "idle", "idle", "idle", "idle"];
const base: St = {
  head: "",
  cnt: 0,
  chip: false,
  comp: idle5(),
  ringR: 0,
  dots: [],
  vNew: ["soft", "soft", "soft"],
  vOld: ["box", "box", "box"],
  hot: false,
  nums: [0, 0],
  dom: dom0(),
  num: 0,
};

function vdom(s: St): string {
  let g =
    frameBox(1, "가상 DOM") +
    text(NEWX, PY + 44, "새 결과", "sm mut") +
    text(OLDX, PY + 44, "이전", "sm mut");
  ROWY.forEach((y, i) => {
    g += line(
      NEWX + 10,
      y,
      OLDX - 10,
      y,
      i === 1 && s.hot ? "wire hot" : "wire faint"
    );
  });
  ROWY.forEach((y, i) => {
    g += circle(NEWX, y, 10, s.vNew[i]) + circle(OLDX, y, 10, s.vOld[i]);
    g += text(OLDX, y + 24, NODES[i], "sm mut");
  });
  if (s.vNew[1] !== "soft")
    g += text(
      NEWX,
      ROWY[1] + 4,
      s.nums[0],
      s.vNew[1] === "act" ? "sm b inv" : "sm b"
    );
  g += text(OLDX, ROWY[1] + 4, s.nums[1], "sm b");
  return g;
}

function draw(s: St): string {
  let g =
    head(s.head) +
    compPanel(0, 5, s.comp, "컴포넌트 트리") +
    rect(PX[0] + 97, CHIP[1] - 12, 26, 24, s.chip ? "cmp" : "box", 5) +
    text(CHIP[0], CHIP[1] + 4, s.cnt, "b") +
    text(CHIP[0], CHIP[1] + 29, "상태", "sm mut") +
    vdom(s) +
    domPanel(2, 5, s.dom, s.num);
  if (s.ringR) g += ring(CHIP[0], CHIP[1], s.ringR);
  return g + dots(s.dots) + legend("run", "hit", "dom", "skip");
}
const F = (s: St, p: Partial<St>) => draw({ ...s, ...p });

const R1: Pt[] = [
  [191, 143],
  [227, 143],
  [227, ROWY[0]],
  [NEWX - 10, ROWY[0]],
];
const R2: Pt[] = [
  [102, 212],
  [102, 232],
  [227, 232],
  [227, ROWY[1]],
  [NEWX - 10, ROWY[1]],
];
const R3: Pt[] = [
  [207, 200],
  [NEWX - 10, ROWY[2]],
];
const TO_DOM: Pt[] = [
  [OLDX + 10, ROWY[1]],
  [526, 200],
];
const pts = (p: Pt[], n: number) => moveAlong(p, n, (x, y): Pt => [x, y]);

type R = { f: string[]; end: St };

function click(s: St, to: number): R {
  const comp = idle5();
  comp[2] = "hit";
  const a: St = {
    ...s,
    head: "setCount 호출",
    chip: true,
    cnt: to,
    comp,
    nums: [to, to - 1],
  };
  return {
    f: [
      F(s, { head: a.head, ringR: 8 }),
      F(a, { ringR: 12 }),
      F(a, { ringR: 16 }),
      F(a, { ringR: 17 }),
      draw(a),
    ],
    end: a,
  };
}

function rerun(s: St, skipIcon: boolean): R {
  const c: NS[] = idle5();
  c[2] = "run";
  const a: St = { ...s, head: "컴포넌트 함수 다시 실행", comp: c };
  const b: St = { ...a, comp: [...c.slice(0, 3), "run", "idle"] as NS[] };
  const d: St = {
    ...b,
    comp: [...b.comp.slice(0, 4), skipIcon ? "skip" : "run"] as NS[],
  };
  const paths = [pts(R1, 7), pts(R2, 7), pts(R3, 7)].slice(0, skipIcon ? 2 : 3);
  const end: St = { ...d, vNew: ["act", "act", skipIcon ? "off" : "act"] };
  return {
    f: [
      draw(a),
      draw(b),
      draw(d),
      ...Array.from({ length: 7 }, (_, k) =>
        F(d, { dots: paths.map(p => p[k]) })
      ),
      draw(end),
    ],
    end,
  };
}

function compare(s: St): R {
  let st: St = { ...s, head: "이전 결과와 비교", comp: idle5() };
  const f = [draw(st)];
  ROWY.forEach((y, i) => {
    const a: Pt = [NEWX + 10, y];
    const b: Pt = [OLDX - 10, y];
    const skipped = st.vNew[i] === "off";
    if (!skipped)
      for (const t of [1 / 3, 2 / 3, 1])
        f.push(F(st, { dots: [mix(a, b, t)] }));
    const diff = i === 1;
    const vNew = [...st.vNew];
    const vOld = [...st.vOld];
    vNew[i] = diff ? "cmp" : st.vNew[i] === "off" ? "off" : "box";
    vOld[i] = diff ? "cmp" : "box";
    st = { ...st, vNew, vOld, hot: st.hot || diff };
    if (!skipped) f.push(draw(st));
  });
  return { f, end: st };
}

function toDom(s: St, num: number): R {
  const a: St = { ...s, head: "바뀐 부분만 DOM 수정" };
  const dom = dom0();
  dom[3] = "done";
  const end: St = { ...a, dom, num };
  return {
    f: [...pts(TO_DOM, 6).map(p => F(a, { dots: [p] })), draw(end)],
    end,
  };
}

export const viz: NetViz = {
  title: "React Compiler 가 Icon 의 재실행을 건너뛰는 장면",
  label:
    "React Compiler 가 없으면 Counter 의 상태가 바뀔 때 Label 과 Icon 이 함께 다시 실행되고, 컴파일러가 있으면 Icon 은 건너뛰고 Label 만 DOM 에서 고쳐지는 과정",
  W,
  H,
  scenes() {
    const a1 = click(base, 1);
    const a2 = rerun(a1.end, false);
    const a3 = compare(a2.end);
    const a4 = toDom(a3.end, 1);
    const b0: St = {
      ...a4.end,
      head: "",
      comp: idle5(),
      vNew: ["soft", "soft", "soft"],
      vOld: ["box", "box", "box"],
      hot: false,
    };
    const b1 = click(b0, 2);
    const b2 = rerun(b1.end, true);
    const b3 = compare(b2.end);
    const b4 = toDom(b3.end, 2);
    return speed(
      [
        scene(
          [...a1.f, ...a2.f],
          "컴파일러가 없으면 Counter 상태가 바뀔 때 자식 Label, Icon 도 다시 실행됩니다."
        ),
        scene(
          [...a3.f, ...a4.f],
          "비교를 거쳐 바뀐 Label 만 실제 DOM 에서 고쳐집니다."
        ),
        scene(
          [...b1.f, ...b2.f],
          "React Compiler 가 켜진 예시에서는 Icon 을 다시 실행하지 않고 건너뜁니다."
        ),
        scene(
          [...b3.f, ...b4.f],
          "건너뛴 Icon 은 비교에서도 빠지고 Label 만 고쳐집니다."
        ),
      ],
      70
    );
  },
};
