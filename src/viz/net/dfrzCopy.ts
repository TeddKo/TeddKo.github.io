import { circle, line, rect, text, lerp, type NetViz } from "./svg.ts";
import { along, clamp, pill, scene, type Pt } from "./dfrzKit.ts";

export type P = { firstName: string; lastName: string; age: number };
export const copyWith = (p: P, patch: Partial<P>): P => ({ ...p, ...patch });
export const sameFields = (a: P, b: P) =>
  (Object.keys(a) as (keyof P)[]).map(k => a[k] === b[k]);
export const equal = (a: P, b: P) => sameFields(a, b).every(Boolean);

const KEYS: (keyof P)[] = ["firstName", "lastName", "age"];
const ROW = [82, 122, 162];
const AX = 195;
const BX = 520;
const a: P = { firstName: "Ted", lastName: "Ko", age: 30 };
const b = copyWith(a, { age: 31 });
const c = copyWith(a, {});

const pos = (t: number, p: Pt, q: Pt): Pt => [
  lerp(p[0], q[0], clamp(t)),
  lerp(p[1], q[1], clamp(t)),
];

type St = {
  head: string;
  bLabel: string;
  aChips: number[];
  bPanel?: boolean;
  chips?: [Pt, string, string][];
  rows?: ("blue" | "hot" | "faint")[];
  dots?: Pt[];
  result?: string;
  mark?: boolean;
  foot?: string;
};

function draw(s: St): string {
  let g = text(340, 14, s.head, "b");
  ROW.forEach((y, i) => {
    const k = s.rows?.[i] ?? "faint";
    g += line(236, y, 498, y, "wire " + k + (k === "hot" ? " dash" : ""));
  });
  g += rect(20, 36, 210, 170, "panel", 8) + text(125, 54, "a", "h");
  g +=
    rect(450, 36, 210, 170, s.bPanel ? "panel" : "soft", 8) +
    text(555, 54, s.bLabel, "h");
  KEYS.forEach((k, i) => {
    g += text(34, ROW[i] + 4, k, "sm mut", "start");
    if (s.bPanel) g += text(556, ROW[i] + 4, k, "sm mut", "start");
  });
  s.aChips.forEach(i => {
    g += pill(AX, ROW[i], String(a[KEYS[i]]), "bluebox");
  });
  (s.chips ?? []).forEach(([p, l, cls]) => (g += pill(p[0], p[1], l, cls)));
  (s.dots ?? []).forEach(([x, y]) => (g += circle(x, y, 6, "act")));
  if (s.mark) g += text(340, ROW[2] - 6, "≠", "h hot");
  if (s.result)
    g += pill(340, 222, s.result, s.result === "true" ? "bluebox" : "act");
  if (s.foot) g += text(340, 226, s.foot, "sm mut");
  return g;
}

const ALL = [0, 1, 2];
const lab = (p: P, i: number) => String(p[KEYS[i]]);

export const viz: NetViz = {
  title: "copyWith 와 == 가 필드를 다루는 모습",
  label:
    "Person a 에서 copyWith 로 age 만 바꾼 b 를 만들고 == 로 필드별 비교하는 과정",
  W: 680,
  H: 240,
  scenes() {
    const s1 = Array.from({ length: 11 }, (_, t) => {
      const chips = ALL.filter(i => t >= (2 - i) * 2).map(
        i =>
          [
            pos((t - (2 - i) * 2) / 5, [AX, 20], [AX, ROW[i]]),
            lab(a, i),
            "bluebox",
          ] as [Pt, string, string]
      );
      return draw({ head: "Person a", bLabel: "", aChips: [], chips });
    });

    const mk = (t: number, vals: P, patch: boolean) => {
      const out: [Pt, string, string][] = [];
      for (let i = 0; i < 3; i++) {
        const isPatch = patch && i === 2;
        const from: Pt = isPatch ? [340, 205] : [AX, ROW[i]];
        const p = pos((t - i) / 7, from, [BX, ROW[i]]);
        out.push([p, lab(vals, i), isPatch ? "act" : "bluebox"]);
      }
      return out;
    };
    const s2 = Array.from({ length: 12 }, (_, t) =>
      draw({
        head: "a.copyWith(age: 31)",
        bLabel: "b",
        aChips: ALL,
        bPanel: true,
        chips: mk(t + 1, b, true),
      })
    );

    const cmp = (
      t: number,
      vals: P,
      bLabel: string,
      head: string,
      last: boolean
    ) => {
      const m = sameFields(a, vals);
      const dots: Pt[] = [];
      const rows: ("blue" | "hot" | "faint")[] = [];
      ALL.forEach(i => {
        const full = clamp(t / 8);
        const prog = m[i] ? full : t <= 6 ? t / 12 : (12 - t) / 12;
        dots.push([lerp(AX + 24, 490, clamp(prog)), ROW[i]]);
        rows.push(
          m[i] ? (full >= 1 ? "blue" : "faint") : t > 6 ? "hot" : "faint"
        );
      });
      const done = t >= 12;
      return draw({
        head,
        bLabel,
        aChips: ALL,
        bPanel: true,
        chips: ALL.map(
          i => [[BX, ROW[i]], lab(vals, i), "bluebox"] as [Pt, string, string]
        ),
        rows,
        dots: done ? [] : dots,
        mark: !m[2] && t > 6,
        result: done ? String(equal(a, vals)) : undefined,
      });
    };
    const s3 = Array.from({ length: 13 }, (_, t) =>
      cmp(t, b, "b", "a == b", t === 12)
    );

    const s4 = [
      ...Array.from({ length: 6 }, (_, t) =>
        draw({
          head: "a.copyWith()",
          bLabel: "c",
          aChips: ALL,
          bPanel: true,
          chips: ALL.map(
            i =>
              [
                pos((t + 1 - i * 0.5) / 4, [AX, ROW[i]], [BX, ROW[i]]),
                lab(c, i),
                "bluebox",
              ] as [Pt, string, string]
          ),
        })
      ),
      ...Array.from({ length: 13 }, (_, t) =>
        cmp(t, c, "c", "a == c", t === 12)
      ),
    ];

    const str = "Person(firstName: Ted, lastName: Ko, age: 31)";
    const s5 = Array.from({ length: 14 }, (_, t) => {
      const own: [Pt, string, string][] = ALL.map(i => [
        [BX, ROW[i]],
        lab(b, i),
        i === 2 ? "act" : "bluebox",
      ]);
      const clones: [Pt, string, string][] = ALL.map(i => [
        along(
          [
            [BX, ROW[i]],
            [460, ROW[i]],
            [460, 222],
            [410 - i * 70, 222],
          ],
          (t - (2 - i) * 2) / 7
        ),
        lab(b, i),
        i === 2 ? "act" : "bluebox",
      ]);
      const done = t === 13;
      return draw({
        head: "b.toString()",
        bLabel: "b",
        aChips: ALL,
        bPanel: true,
        chips: done ? [...own, [[340, 222], str, "box"]] : [...own, ...clones],
      });
    });

    return [
      scene(s1, "Person a 에 값 세 개가 담깁니다."),
      scene(s2, "b 의 age 칸에만 31 이 들어갑니다."),
      scene(s3, "a 와 b 는 age 칸에서 갈라집니다.", 70),
      scene(s4, "c 의 세 칸이 모두 a 와 같은 값입니다.", 70),
      scene(s5, "b 값의 복사본이 문자열 한 줄로 모입니다."),
    ];
  },
};
