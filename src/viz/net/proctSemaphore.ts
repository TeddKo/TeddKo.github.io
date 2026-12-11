import { circle, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { hold, pos, scene, type Pt } from "./proctKit.ts";

type Kind = "run" | "wait" | "wake";
type Chip = { l: string; at: Pt; k: Kind };
type St = { n: number; v: number; chips: Chip[]; dots: Pt[] };

export const PERMITS = 3;
export const THREADS = ["T1", "T2", "T3", "T4", "T5"];
const Q = (i: number): Pt => [215 - 46 * i, 200];
const WAIT = (i: number): Pt => [312 - 46 * i, 200];
const SLOT = (j: number): Pt => [565, 84 + 54 * j];
const GATE_X = 345;
const permitAt = (i: number, n: number): Pt => [
  345 + (i - (n - 1) / 2) * 34,
  120,
];
const route = (from: Pt, j: number): Pt[] => [
  from,
  [450, 200],
  [450, SLOT(j)[1]],
  SLOT(j),
];

const CHIP: Record<Kind, string> = {
  run: "act",
  wait: "off",
  wake: "bluebox",
};

function draw(s: St): string {
  let g =
    rect(280, 30, 130, 125, "panel", 8) +
    text(345, 52, "세마포어", "b") +
    text(345, 92, "값 " + s.v, "h") +
    text(345, 146, "허가", "sm mut");
  for (let i = 0; i < s.n; i++) {
    const [x, y] = permitAt(i, s.n);
    g += circle(x, y, 9, i < s.v ? "cmp" : "soft");
  }
  g += rect(470, 30, 190, 210, "panel", 8) + text(565, 52, "제한된 자원", "b");
  for (let j = 0; j < s.n; j++) g += rect(480, 62 + 54 * j, 170, 44, "soft", 6);
  g +=
    text(120, 172, "대기 줄", "sm mut") +
    text(GATE_X, 166, "wait", "sm mono mut");
  g += line(GATE_X, 170, GATE_X, 232, s.v === 0 ? "wire ink" : "wire dash");
  for (const c of s.chips)
    g +=
      rect(c.at[0] - 20, c.at[1] - 13, 40, 26, CHIP[c.k], 6) +
      text(c.at[0], c.at[1] + 4, c.l, c.k === "wait" ? "sm b" : "sm b inv");
  for (const d of s.dots) g += circle(d[0], d[1], 9, "cmp");
  return g;
}

export const viz: NetViz = {
  title: "세마포어 값이 줄고 늘며 입장을 막는 모습",
  label:
    "값 3 인 세마포어에 스레드 5 개가 도착해 3 개만 들어가고 나머지는 문 앞에서 기다리다 signal 로 깨어나며, 값 0 인 이진 세마포어에서는 다른 스레드의 signal 로 대기 스레드가 깨어나는 모습",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    let st: St = { n: PERMITS, v: PERMITS, chips: [], dots: [] };
    const snap = (p: Partial<St> = {}) => draw((st = { ...st, ...p }));
    const rest = (n: number, p: Partial<St> = {}) =>
      hold(n, 0).map(() => snap(p));
    const held = (k: number): Chip[] =>
      THREADS.slice(0, k).map((l, i) => ({ l, at: SLOT(i), k: "run" }));
    const clamp = (v: number) => Math.min(1, Math.max(0, v));

    const s1: string[] = [...rest(1)];
    for (let f = 1; f <= 12; f++) {
      const chips: Chip[] = [];
      THREADS.forEach((l, i) => {
        const t = clamp((f - 2 * i) / 4);
        if (t > 0) chips.push({ l, at: pos([[-30, 200], Q(i)], t), k: "wait" });
      });
      s1.push(snap({ chips }));
    }
    s1.push(...rest(1));
    for (let f = 1; f <= 13; f++) {
      let passed = 0;
      const chips: Chip[] = THREADS.map((l, i) => {
        const u = i < PERMITS ? clamp((f - 3 * i) / 7) : 0;
        const at = u > 0 ? pos(route(Q(i), i), u) : Q(i);
        if (at[0] >= GATE_X) passed++;
        return { l, at, k: u > 0 ? "run" : "wait" };
      });
      s1.push(snap({ chips, v: PERMITS - passed }));
    }
    s1.push(...rest(2));

    const s2: string[] = [];
    for (let f = 1; f <= 7; f++)
      s2.push(
        snap({
          chips: [
            ...held(3),
            { l: "T4", at: pos([Q(3), WAIT(0)], clamp(f / 6)), k: "wait" },
            {
              l: "T5",
              at: pos([Q(4), WAIT(1)], clamp((f - 1) / 6)),
              k: "wait",
            },
          ],
        })
      );
    for (const b of [0.5, 1, 0.5, 0])
      s2.push(
        snap({
          chips: [
            ...held(3),
            { l: "T4", at: [WAIT(0)[0] + 21 * b, 200], k: "wait" },
            { l: "T5", at: WAIT(1), k: "wait" },
          ],
        })
      );
    s2.push(...rest(3));

    const s3: string[] = [...rest(2)];
    const rear = (a: Chip[]): Chip[] => [...held(3).slice(1), ...a];
    const t4 = (at: Pt, k: Kind): Chip => ({ l: "T4", at, k });
    const t5 = (at: Pt): Chip => ({ l: "T5", at, k: "wait" });
    for (let f = 1; f <= 8; f++) {
      const t = f / 8;
      s3.push(
        snap({
          chips: rear([t4(WAIT(0), "wait"), t5(WAIT(1))]),
          dots: t < 1 ? [pos([SLOT(0), permitAt(0, PERMITS)], t)] : [],
          v: t < 1 ? 0 : 1,
        })
      );
    }
    s3.push(...rest(2, { chips: rear([t4(WAIT(0), "wake"), t5(WAIT(1))]) }));
    for (let f = 1; f <= 8; f++) {
      const at = pos(route(WAIT(0), 0), f / 8);
      s3.push(
        snap({
          chips: rear([t4(at, "run"), t5(WAIT(1))]),
          v: at[0] >= GATE_X ? 0 : 1,
        })
      );
    }
    for (let f = 1; f <= 4; f++)
      s3.push(
        snap({
          chips: rear([t4(SLOT(0), "run"), t5(pos([WAIT(1), WAIT(0)], f / 4))]),
        })
      );
    s3.push(...rest(2));

    st = { n: 1, v: 0, chips: [], dots: [] };
    const s4: string[] = [...rest(1)];
    const x = (at: Pt, k: Kind): Chip => ({ l: "X", at, k });
    const y = (at: Pt): Chip => ({ l: "Y", at, k: "run" });
    const YAT: Pt = [GATE_X, 250];
    for (let f = 1; f <= 8; f++)
      s4.push(
        snap({
          chips: [
            x(pos([[-30, 200], WAIT(0)], f / 8), "wait"),
            y(pos([[-30, 250], YAT], f / 8)),
          ],
        })
      );
    s4.push(...rest(2, { chips: [x(WAIT(0), "wait"), y(YAT)] }));
    for (let f = 1; f <= 7; f++) {
      const t = f / 7;
      s4.push(
        snap({
          chips: [x(WAIT(0), "wait"), y(YAT)],
          dots: t < 1 ? [pos([[GATE_X, 237], permitAt(0, 1)], t)] : [],
          v: t < 1 ? 0 : 1,
        })
      );
    }
    s4.push(...rest(2, { chips: [x(WAIT(0), "wake"), y(YAT)] }));
    for (let f = 1; f <= 8; f++) {
      const at = pos(route(WAIT(0), 0), f / 8);
      s4.push(
        snap({ chips: [x(at, "run"), y(YAT)], v: at[0] >= GATE_X ? 0 : 1 })
      );
    }
    s4.push(...rest(3));

    return [
      scene(
        s1,
        "스레드 5 개가 도착하고 앞의 3 개가 wait 로 값을 하나씩 줄이며 들어갑니다."
      ),
      scene(s2, "값이 0 이라 남은 2 개는 문 앞에서 멈춥니다."),
      scene(
        s3,
        "T1 이 signal 로 값을 1 늘리자 대기하던 T4 가 깨어나 들어가고 값은 다시 0 이 됩니다."
      ),
      scene(
        s4,
        "값 0 에서 wait 로 멈춘 X 가 다른 스레드 Y 의 signal 로 깨어나 들어갑니다."
      ),
    ];
  },
};
