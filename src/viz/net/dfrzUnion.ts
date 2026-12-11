import { arrow, circle, line, rect, text, lerp, type NetViz } from "./svg.ts";
import { clamp, pill, scene, type Pt } from "./dfrzKit.ts";

export const TYPES = ["Loading", "Data", "Failure"];

/** sealed 하위 타입 중 switch 분기가 없는 것. */
export const missingArms = (types: string[], arms: string[]) =>
  types.filter(t => !arms.includes(t));

const ROW = [72, 117, 162, 207];
const NAMES = ["Loading", "Data", "Failure", "Empty"];
const MISS = missingArms(NAMES, TYPES);
const TILE = ["box", "bluebox", "act", "cmp"];
const TX = 200;
const ARM = 470;
const LBL = 553;
const OUT = 625;
const KEY = NAMES.map(n => "runtimeType: " + n.toLowerCase());
const keyW = (i: number) => KEY[i].length * 7 + 14;

const pos = (t: number, p: Pt, q: Pt): Pt => [
  lerp(p[0], q[0], clamp(t)),
  lerp(p[1], q[1], clamp(t)),
];

type St = {
  head: string;
  tiles: Pt[];
  armsN: number;
  slot?: boolean;
  fail?: boolean;
  lit?: number[];
  links?: number[];
  sweep?: { y: number; cls: string };
  hidePanel?: boolean;
  chips?: [Pt, number][];
  outs?: number[];
  json?: [Pt, number][];
  halo?: number[];
};

const ring = (i: number) => (i === 0 ? "box" : i === 1 ? "bluebox" : "act");
const OUTL = ["loading", "value", "error"];

const xmark = (x: number, y: number) =>
  line(x - 9, y - 9, x + 9, y + 9, "wire hot") +
  line(x - 9, y + 9, x + 9, y - 9, "wire hot");

function draw(s: St): string {
  let g = text(340, 14, s.head, "b");
  const on = (i: number) => !!(s.lit?.includes(i) || s.links?.includes(i));
  if (!s.hidePanel) {
    g +=
      rect(330, 28, 250, 196, "panel", 8) + text(455, 44, "switch", "sm mut");
    for (let i = 0; i < 4; i++) {
      const y = ROW[i];
      if (i < s.armsN) {
        g += rect(345, y - 17, 220, 34, on(i) ? "bluebox" : "box", 6);
      } else if (i === 3 && s.slot)
        g += rect(345, y - 17, 220, 34, s.fail ? "wire hot dash" : "soft", 6);
    }
  } else ROW.forEach(y => (g += line(262, y, 560, y, "wire faint")));
  g +=
    rect(10, 28, 110, 196, "panel", 8) +
    text(65, 48, "LoadState", "b") +
    text(65, 66, "sealed", "sm mut");
  (s.links ?? []).forEach(
    i => (g += arrow(249, ROW[i], 342, ROW[i], "wire blue"))
  );
  s.tiles.forEach(([x, y], i) => {
    const cls = TILE[i];
    if (s.halo?.includes(i)) g += rect(x - 50, y - 22, 100, 44, "wire blue", 8);
    g += rect(x - 45, y - 17, 90, 34, cls, 6);
    g += text(
      x,
      y + 4,
      NAMES[i],
      cls === "bluebox" || cls === "act" ? "sm b inv" : "sm b"
    );
  });
  if (s.sweep)
    g +=
      rect(256, s.sweep.y - 9, 66, 18, s.sweep.cls, 9) +
      text(289, s.sweep.y + 4, "컴파일", "sm b inv");
  (s.chips ?? []).forEach(
    ([p, i]) => (g += circle(p[0], p[1], 7, i === 3 ? "cmp" : ring(i)))
  );
  if (!s.hidePanel)
    for (let i = 0; i < s.armsN; i++)
      g += text(
        LBL,
        ROW[i] + 4,
        NAMES[i] + "()",
        on(i) ? "sm b inv" : "sm b",
        "end"
      );
  if (s.fail)
    g +=
      xmark(370, ROW[3]) +
      text(LBL, ROW[3] + 4, "컴파일 오류", "sm b hot", "end");
  (s.outs ?? []).forEach(
    i =>
      (g += pill(
        OUT,
        ROW[i],
        OUTL[i],
        i === 0 ? "box" : i === 1 ? "bluebox" : "act"
      ))
  );
  (s.json ?? []).forEach(
    ([p, i]) =>
      (g += pill(
        p[0],
        p[1],
        KEY[i],
        i === 0 ? "box" : i === 1 ? "bluebox" : i === 2 ? "act" : "cmp"
      ))
  );
  return g;
}

const home = (n: number): Pt[] =>
  NAMES.slice(0, n).map((_, i) => [65, ROW[i]] as Pt);
const out = (n: number): Pt[] =>
  NAMES.slice(0, n).map((_, i) => [TX, ROW[i]] as Pt);

export const viz: NetViz = {
  title: "sealed union 과 switch 표현식",
  label:
    "sealed LoadState 의 하위 타입이 switch 분기로 가고 새 하위 타입은 분기가 없으면 오류가 되는 과정",
  W: 680,
  H: 236,
  scenes() {
    const s1 = Array.from({ length: 10 }, (_, t) => {
      const tiles = [0, 1, 2].map(i =>
        pos((t + 1 - i * 1.5) / 6, home(3)[i], [TX, ROW[i]])
      );
      return draw({ head: "LoadState", tiles, armsN: 0, hidePanel: true });
    });

    const lane = [0, 2, 4];
    const SPEED = 8;
    const s2 = Array.from({ length: 16 }, (_, t) => {
      const chips: [Pt, number][] = [];
      const outs: number[] = [];
      const lit: number[] = [];
      lane.forEach((a, i) => {
        const u = t - a;
        if (u < 0) return;
        if (u < SPEED)
          chips.push([pos(u / SPEED, [TX + 55, ROW[i]], [ARM, ROW[i]]), i]);
        else lit.push(i);
        if (u >= SPEED + 2) outs.push(i);
      });
      return draw({
        head: "LoadState 값 하나씩",
        tiles: out(3),
        armsN: 3,
        chips,
        lit,
        outs,
      });
    });

    const SW = 7;
    const s3 = [
      ...Array.from({ length: 5 }, (_, t) =>
        draw({
          head: "새 하위 타입 Empty",
          tiles: [...out(3), pos((t + 1) / 5, [65, ROW[3]], [TX, ROW[3]])],
          armsN: 3,
          slot: true,
        })
      ),
      ...Array.from({ length: SW }, (_, k) => {
        const y = lerp(ROW[0], ROW[3], k / (SW - 1));
        return draw({
          head: "컴파일 시점 검사",
          tiles: out(4),
          armsN: 3,
          slot: true,
          links: [0, 1, 2].filter(i => y >= ROW[i] - 0.5),
          sweep: { y, cls: k === SW - 1 ? "act" : "bluebox" },
        });
      }),
      ...Array.from({ length: 3 }, () =>
        draw({
          head: "분기 없음",
          tiles: out(4),
          armsN: 3,
          slot: true,
          fail: MISS.includes(NAMES[3]),
          links: [0, 1, 2],
          sweep: { y: ROW[3], cls: "act" },
        })
      ),
    ];

    const s4 = Array.from({ length: 12 }, (_, t) => {
      const chips: [Pt, number][] =
        t < 8 ? [[pos((t + 1) / 8, [TX + 55, ROW[3]], [ARM, ROW[3]]), 3]] : [];
      return draw({
        head: "Empty 분기 추가",
        tiles: out(4),
        armsN: t < 2 ? 3 : 4,
        slot: t < 2,
        chips,
        lit: t >= 8 ? [3] : [],
      });
    });

    const s5 = Array.from({ length: 14 }, (_, t) => {
      const json: [Pt, number][] = [];
      const lit: number[] = [];
      for (let i = 0; i < 4; i++) {
        const k = (t + 1 - i) / 9;
        if (t + 1 - i <= 0) continue;
        if (k >= 1) lit.push(i);
        else json.push([pos(k, [600, ROW[i]], [256 + keyW(i) / 2, ROW[i]]), i]);
      }
      return draw({
        head: "JSON 에서 하위 타입으로",
        tiles: out(4),
        armsN: 0,
        hidePanel: true,
        json,
        halo: lit,
      });
    });

    return [
      scene(s1, "LoadState 에서 세 하위 타입이 갈라져 나옵니다.", 80),
      scene(s2, "각 값은 자기 타입의 분기로 들어갑니다.", 80),
      scene(s3, "Empty 에 맞는 분기가 없습니다.", 80),
      scene(s4, "Empty 분기를 더하면 값이 분기로 들어갑니다.", 80),
      scene(s5, "JSON 의 키와 값이 맞는 하위 타입으로 들어갑니다.", 80),
    ];
  },
};
