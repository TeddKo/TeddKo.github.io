import {
  arrow,
  circle,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { dot, hold, nb, route, scene, type P } from "./duiKit.ts";

type Lane = {
  name: string;
  stages: string[];
  out: string;
  fill: string;
  chips?: [string, string];
};
const LANES: Lane[] = [
  {
    name: "Flutter",
    stages: ["Widget", "Element", "RenderObject"],
    out: "Impeller 가 그림",
    fill: "act",
    chips: ["Android", "iOS"],
  },
  {
    name: "React Native",
    stages: ["React 재조정", "shadow tree"],
    out: "네이티브 뷰",
    fill: "bluebox",
    chips: ["Android 뷰", "iOS 뷰"],
  },
  {
    name: "Compose Multiplatform",
    stages: ["Compose 런타임", "LayoutNode"],
    out: "Skiko 캔버스 (iOS)",
    fill: "act",
  },
];
const RY = [24, 104, 184];
const OUTX = 508;
const OUTW = 154;
const CHX = 562;
const CHW = 100;
const FORK = 520;
const SW = 104;
const sx = (ln: Lane, i: number) =>
  ln.stages.length === 3 ? 92 + i * 134 : 92 + i * 268;

type LS = {
  lit: number;
  out: boolean;
  dot: P | null;
  dot2: P | null;
  fan: number;
  fresh: number;
  dotCls: string;
  tag: string;
  tagHot: boolean;
  mis: number;
};
const idle: LS = {
  lit: 0,
  out: false,
  dot: null,
  dot2: null,
  fan: -1,
  fresh: -1,
  dotCls: "act",
  tag: "",
  tagHot: false,
  mis: -1,
};

function lane(i: number, s: LS): string {
  const ln = LANES[i];
  const ry = RY[i];
  const cy = ry + 45;
  let g =
    rect(10, ry, 660, 72, "panel", 8) +
    text(22, ry + 18, ln.name, "h", "start");
  const fan = s.fan >= 0 && ln.chips;
  ln.stages.forEach((_, k) => {
    const right = sx(ln, k) + SW;
    if (fan && k + 1 === ln.stages.length) {
      g += line(right, cy, FORK, cy);
      g += arrow(FORK, cy, CHX - 1, ry + 21);
      g += arrow(FORK, cy, CHX - 1, ry + 51);
      return;
    }
    const next = k + 1 < ln.stages.length ? sx(ln, k + 1) : OUTX;
    g += arrow(right, cy, next - 1, cy);
  });
  ln.stages.forEach((label, k) => {
    const c = s.mis === k ? "off" : s.fresh === k || k < s.lit ? "cmp" : "box";
    g += nb(
      sx(ln, k),
      ry + 30,
      SW,
      30,
      s.fresh === k ? "새 " + label : label,
      c
    );
  });
  if (fan && ln.chips)
    ln.chips.forEach((label, j) => {
      g += nb(
        CHX,
        ry + 8 + j * 30,
        CHW,
        26,
        label,
        s.fan & (1 << j) ? ln.fill : "box"
      );
    });
  else g += nb(OUTX, ry + 30, OUTW, 30, ln.out, s.out ? ln.fill : "box");
  if (s.tag)
    g += text(
      sx(ln, 1) + SW / 2,
      ry + 24,
      s.tag,
      s.tagHot ? "sm hot b" : "sm mut b"
    );
  if (s.dot) g += dot(s.dot, s.dotCls);
  if (s.dot2) g += dot(s.dot2, s.dotCls);
  return g;
}

const legend = () =>
  circle(222, 274, 7, "act") +
  text(236, 278, "직접 그린 화면", "sm mut", "start") +
  circle(366, 274, 7, "bluebox") +
  text(380, 278, "네이티브 뷰", "sm mut", "start");

const draw = (a: LS, b: LS, c: LS) =>
  lane(0, a) + lane(1, b) + lane(2, c) + legend();

function play(
  l: number,
  tagText = "",
  tagAt = -1,
  bad = -1,
  dotCls = "act"
): LS[] {
  const ln = LANES[l];
  const n = ln.stages.length;
  const cy = RY[l] + 45;
  const o: LS[] = [{ ...idle, lit: 1, dotCls }];
  for (let g = 0; g < n; g++) {
    const x0 = sx(ln, g) + SW + 7;
    const x1 = (g + 1 < n ? sx(ln, g + 1) : OUTX) - 7;
    const tag = tagAt >= 0 && g >= tagAt ? tagText : "";
    const fresh = bad >= 0 && g >= bad ? bad : -1;
    const steps = x1 - x0 > 60 ? 4 : 3;
    route(
      [
        [x0, cy],
        [x1, cy],
      ],
      steps
    ).forEach(p => o.push({ ...idle, lit: g + 1, dot: p, dotCls, tag, fresh }));
    const tagNext = tagAt >= 0 && g + 1 >= tagAt ? tagText : "";
    if (g + 1 < n) {
      if (bad === g + 1) {
        o.push(
          ...hold(
            {
              ...idle,
              lit: g + 1,
              dotCls,
              mis: g + 1,
              tag: tagNext,
              tagHot: true,
            },
            3
          ),
          ...hold(
            {
              ...idle,
              lit: g + 2,
              dotCls,
              fresh: g + 1,
              tag: tagNext,
              tagHot: true,
            },
            2
          )
        );
      } else {
        o.push({ ...idle, lit: g + 2, dotCls, tag: tagNext, fresh });
      }
    } else {
      o.push(
        ...hold({ ...idle, lit: n, out: true, dotCls, tag: tagNext, fresh }, 2)
      );
    }
  }
  return o;
}

export const viz: NetViz = {
  title: "크로스플랫폼은 바뀐 설명을 화면에 어떻게 닿게 하나",
  label:
    "Flutter 는 Widget 과 Element 와 RenderObject 를 거쳐 Impeller 로, React Native 는 shadow tree 를 거쳐 네이티브 뷰로, Compose Multiplatform 은 Skiko 캔버스로 닿는 과정",
  W: 680,
  H: 288,
  scenes(): Scene[] {
    const fl = play(0, "type · key 같음", 1);
    const flEnd = fl[fl.length - 1];
    const rn = play(1);
    const rnEnd = rn[rn.length - 1];
    const cm = play(2);
    const cmEnd = cm[cm.length - 1];

    const bad = play(0, "type 또는 key 다름", 1, 1);
    const pad2 = <T>(a: T[], n: number) =>
      a.length >= n ? a : [...a, ...hold(a[a.length - 1], n - a.length)];
    const run = (fs: LS[][]) => {
      const n = Math.max(...fs.map(f => f.length));
      const [a, b, c] = fs.map(f => pad2(f, n));
      return a.map((s, k) => draw(s, b[k], c[k]));
    };
    const fin = (ln: number): LS[] => {
      const l = LANES[ln];
      const cy = RY[ln] + 45;
      const lit = l.stages.length;
      const x0 = sx(l, lit - 1) + SW + 7;
      if (!l.chips)
        return [
          ...route(
            [
              [x0, cy],
              [OUTX - 7, cy],
            ],
            9
          ).map(p => ({ ...idle, lit, dot: p, dotCls: l.fill })),
          ...hold({ ...idle, lit, out: true }, 3),
        ];
      const ya = RY[ln] + 21;
      const yb = RY[ln] + 51;
      const to = (y: number) =>
        route(
          [
            [FORK, cy],
            [CHX - 12, y],
          ],
          5
        );
      const pb = to(yb);
      return [
        ...route(
          [
            [x0, cy],
            [FORK, cy],
          ],
          4
        ).map(p => ({ ...idle, lit, dot: p, dotCls: l.fill, fan: 0 })),
        ...to(ya).map((p, k) => ({
          ...idle,
          lit,
          dot: p,
          dot2: pb[k],
          dotCls: l.fill,
          fan: 0,
        })),
        ...hold({ ...idle, lit, fan: 3 }, 2),
      ];
    };
    return [
      scene(
        run([fl, [idle], [idle]]),
        "Widget 이 Element, RenderObject 를 거쳐 Impeller 가 그립니다."
      ),
      scene(
        run([bad, [idle], [idle]]),
        "runtimeType 과 key 가 모두 같을 때만 Element 를 재사용하고, 하나라도 다르면 새 Element 로 바뀝니다."
      ),
      scene(
        run([[flEnd], rn, [idle]]),
        "React 재조정 결과가 shadow tree 를 거쳐 네이티브 뷰로 갑니다."
      ),
      scene(
        run([[flEnd], [rnEnd], cm]),
        "LayoutNode 를 거쳐 iOS 에서는 Skiko 캔버스에 그립니다."
      ),
      scene(
        run([fin(0), fin(1), fin(2)]),
        "Flutter 는 같은 경로로 두 OS 에 그리고, React Native 는 OS 마다 다른 네이티브 뷰를 고칩니다."
      ),
    ];
  },
};
