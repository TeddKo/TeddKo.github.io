import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { dot, hold, nb, pad, route, scene, type P } from "./duiKit.ts";

const PW = 215;
const PX = [8, 232, 456];
const NAMES = ["React", "Vue", "Svelte · SolidJS"];
export const RUNS = [2, 1, 0];

type S = {
  cnt: number;
  cCls: string;
  counter: string;
  label: string;
  cmp: string;
  dom: string;
  domV: number;
  dots: P[];
  runs: number;
  showRuns: boolean;
};

const base: S = {
  cnt: 0,
  cCls: "box",
  counter: "box",
  label: "box",
  cmp: "box",
  dom: "box",
  domV: 0,
  dots: [],
  runs: 0,
  showRuns: false,
};

function panel(i: number, s: S): string {
  const px = PX[i];
  const signal = i === 2;
  let g =
    rect(px, 24, PW, 250, "panel", 8) + text(px + PW / 2, 42, NAMES[i], "h");
  g += nb(px + 10, 54, 90, 24, "count " + s.cnt, s.cCls);
  g += nb(px + 10, 104, 90, 26, "Counter", signal ? "off" : s.counter);
  g += nb(px + 132, 104, 74, 26, "Label", signal ? "off" : s.label);
  g += nb(
    px + 10,
    160,
    92,
    26,
    signal ? "비교 없음" : "가상 DOM 비교",
    signal ? "off" : s.cmp
  );
  g += nb(px + 10, 216, 90, 26, "DOM 글자 " + s.domV, s.dom);
  if (signal) {
    g +=
      line(px + 100, 66, px + 112, 66) +
      line(px + 112, 66, px + 112, 229) +
      arrow(px + 112, 229, px + 101, 229);
  } else {
    g +=
      arrow(px + 55, 78, px + 55, 103) +
      arrow(px + 55, 130, px + 55, 159) +
      arrow(px + 55, 186, px + 55, 215);
    g +=
      i === 0
        ? arrow(px + 100, 117, px + 131, 117)
        : line(px + 100, 117, px + 131, 117, "wire faint dash");
  }
  if (s.showRuns) {
    g += text(px + 10, 266, "다시 실행", "sm mut", "start");
    for (let k = 0; k < 2; k++)
      g += rect(px + 70 + k * 20, 255, 14, 14, k < s.runs ? "act" : "panel", 3);
  }
  s.dots.forEach(p => (g += dot(p)));
  return g;
}

const draw = (a: S, b: S, c: S) => panel(0, a) + panel(1, b) + panel(2, c);

export const viz: NetViz = {
  title: "count 가 바뀔 때 웹 프레임워크가 DOM 을 고치는 길",
  label:
    "예시로 자식 Label 이 있을 때 React 는 Counter 와 Label 을, Vue 는 Counter 만 다시 실행해 가상 DOM 을 비교하고, Svelte 와 SolidJS 는 DOM 글자만 바로 갱신하는 과정",
  W: 680,
  H: 288,
  scenes(): Scene[] {
    const one = (): S => ({ ...base, cnt: 1, cCls: "cmp" });
    const flash: S[] = [
      ...hold({ ...base, cnt: 1, cCls: "act" }, 3),
      ...hold(one(), 4),
    ];
    const f = [0, 1, 2].map(() => flash);

    const px = PX;
    const into = (p: number) =>
      route(
        [
          [px[p] + 55, 84],
          [px[p] + 55, 97],
        ],
        6
      );
    const toLabel = route(
      [
        [px[0] + 106, 117],
        [px[0] + 124, 117],
      ],
      6
    );
    const direct = route(
      [
        [px[2] + 104, 66],
        [px[2] + 112, 66],
        [px[2] + 112, 220],
      ],
      18
    );
    const r2: S[] = [
      ...into(0).map(p => ({ ...one(), dots: [p] })),
      ...hold({ ...one(), counter: "cmp", runs: 1 }, 3),
      ...toLabel.map(p => ({ ...one(), counter: "cmp", dots: [p] })),
      ...hold({ ...one(), counter: "cmp", label: "cmp", runs: 2 }, 4),
    ];
    const v2: S[] = [
      ...into(1).map(p => ({ ...one(), dots: [p] })),
      ...hold({ ...one(), counter: "cmp", runs: 1 }, 4),
    ];
    const s2: S[] = [
      ...direct.map(p => ({ ...one(), dots: [p] })),
      ...hold({ ...one(), dom: "cmp", domV: 1 }, 4),
    ];
    const len = Math.max(r2.length, v2.length, s2.length);
    const R2 = pad(r2, len);
    const V2 = pad(v2, len);
    const S2 = pad(s2, len);

    const rEnd = R2[R2.length - 1];
    const vEnd = V2[V2.length - 1];
    const sEnd = S2[S2.length - 1];

    const down = (p: number, y0: number, y1: number) =>
      route(
        [
          [px[p] + 55, y0],
          [px[p] + 55, y1],
        ],
        8
      );
    const cmpR = down(0, 136, 152);
    const cmpV = down(1, 136, 152);
    const r3: S[] = [
      ...cmpR.map(p => ({ ...rEnd, dots: [p] })),
      ...hold({ ...rEnd, cmp: "cmp" }, 4),
    ];
    const v3: S[] = [
      ...cmpV.map(p => ({ ...vEnd, dots: [p] })),
      ...hold({ ...vEnd, cmp: "cmp" }, 4),
    ];
    const r3e = r3[r3.length - 1];
    const v3e = v3[v3.length - 1];
    const domR = down(0, 192, 208);
    const domV = down(1, 192, 208);
    const r4: S[] = [
      ...domR.map(p => ({ ...r3e, dots: [p] })),
      ...hold({ ...r3e, dom: "cmp", domV: 1 }, 5),
    ];
    const v4: S[] = [
      ...domV.map(p => ({ ...v3e, dots: [p] })),
      ...hold({ ...v3e, dom: "cmp", domV: 1 }, 5),
    ];
    const r4e = r4[r4.length - 1];
    const v4e = v4[v4.length - 1];

    const fin = (e: S, n: number): S[] =>
      Array.from({ length: 7 }, (_, k) => ({
        ...e,
        showRuns: true,
        runs: k < 3 ? 0 : Math.min(n, k < 5 ? 1 : 2),
      }));
    const rf = fin(r4e, RUNS[0]);
    const vf = fin(v4e, RUNS[1]);
    const sf = fin(sEnd, RUNS[2]);

    const stat = (a: S[], b: S[], c: S[]) =>
      a.map((s, k) => draw(s, b[k], c[k]));
    return [
      scene(
        stat(f[0], f[1], f[2]),
        "세 방식 모두 count 가 0 에서 1 로 바뀌며 시작합니다."
      ),
      scene(
        stat(R2, V2, S2),
        "예시로 자식 Label 이 있으면 React 는 Counter 와 Label 을, Vue 는 count 를 읽은 Counter 만 다시 실행하고, Svelte 와 SolidJS 는 DOM 글자를 바로 갱신합니다."
      ),
      scene(
        stat(r3, v3, hold(sEnd, r3.length)),
        "React 와 Vue 는 다시 실행한 결과로 만든 새 가상 DOM 을 지난 트리와 비교합니다."
      ),
      scene(
        stat(r4, v4, hold(sEnd, r4.length)),
        "비교로 찾은 변경만 실제 DOM 글자에 반영합니다."
      ),
      scene(
        stat(rf, vf, sf),
        `이 예시에서 다시 실행된 컴포넌트는 React ${RUNS[0]}개, Vue ${RUNS[1]}개, Svelte 와 SolidJS 는 ${RUNS[2]}개입니다.`
      ),
    ];
  },
};
