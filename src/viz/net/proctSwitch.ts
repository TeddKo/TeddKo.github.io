import { circle, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { hold, pos, scene, type Pt } from "./proctKit.ts";

type Cls = "act" | "bluebox" | "soft";
type St = {
  kernel: boolean;
  sched: boolean;
  pcbB: boolean;
  cpu: Cls[];
  pa: Cls[];
  pb: Cls[];
  cache: Cls[];
  dots: { x: number; y: number; c: "act" | "bluebox" }[];
};

export const REGS = 4;
export const CACHE_CELLS = 6;
const cpuAt = (i: number): Pt => [295 + 32 * i, 131];
const paAt = (i: number): Pt => [45 + 34 * i, 95];
const pbAt = (i: number): Pt => [45 + 34 * i, 215];
const cacheAt = (i: number): Pt => [
  550 + 44 * (i % 3),
  108 + 40 * Math.floor(i / 3),
];

const cell = (c: Pt, cls: Cls, w = 26) =>
  rect(c[0] - w / 2, c[1] - 13, w, 26, cls, 4);

function draw(s: St): string {
  let g =
    rect(200, 6, 290, 24, s.kernel ? "cmp" : "panel", 6) +
    text(345, 22, "커널", "sm mut");
  g += rect(20, 40, 150, 90, "panel", 8) + text(95, 60, "A 의 PCB", "b");
  g +=
    rect(20, 160, 150, 90, s.pcbB ? "cmp" : "panel", 8) +
    text(95, 180, "B 의 PCB", "b");
  g +=
    rect(270, 70, 150, 130, "panel", 8) +
    text(345, 92, "CPU", "h") +
    text(345, 166, "레지스터 + PC", "sm mut");
  g +=
    rect(270, 215, 150, 32, s.sched ? "cmp" : "panel", 6) +
    text(345, 236, "스케줄러", "b");
  g += rect(520, 50, 150, 150, "panel", 8) + text(595, 72, "CPU 캐시", "h");
  for (let i = 0; i < REGS; i++)
    g +=
      cell(cpuAt(i), s.cpu[i]) +
      cell(paAt(i), s.pa[i]) +
      cell(pbAt(i), s.pb[i]);
  for (let i = 0; i < CACHE_CELLS; i++) g += cell(cacheAt(i), s.cache[i], 36);
  for (const d of s.dots) g += circle(d.x, d.y, 8, d.c);
  return g;
}

/** 프로세스 전환과 스레드 전환에서 달라지는 것: 페이지 테이블과 TLB. */
export const TLB_CELLS = 6;
const TX = (i: number) => 446 + 40 * i;
const RY = [40, 170];
function drawTlb(token: number, flipped: boolean, flushed: number): string {
  let g = "";
  RY.forEach((y, r) => {
    const proc = r === 0;
    g +=
      rect(20, y, 170, 80, "panel", 8) +
      text(105, y + 32, proc ? "프로세스 전환" : "스레드 전환", "b");
    g += text(
      105,
      y + 52,
      proc ? "TLB 태그 없을 때" : "같은 프로세스 안",
      "sm mut"
    );
    g +=
      rect(240, y + 10, 140, 60, "box", 8) +
      text(310, y + 36, "페이지 테이블", "b");
    g += circle(310, y + 54, 7, proc && flipped ? "bluebox" : "act");
    g += text(546, y + 22, "TLB", "sm mut");
    for (let i = 0; i < TLB_CELLS; i++)
      g += rect(
        TX(i) - 16,
        y + 30,
        32,
        32,
        proc && i < flushed ? "soft" : "act",
        4
      );
  });
  for (const y of [121, 151])
    g +=
      rect(token - 20, y, 40, 18, "box", 5) +
      text(token, y + 13, "전환", "sm b");
  return g;
}

export const viz: NetViz = {
  title: "컨텍스트 스위칭에서 저장되고 다시 채워지는 것",
  label:
    "프로세스 A 에서 B 로 바뀔 때 레지스터가 PCB 로 저장·복원되고 캐시가 다시 채워지며, 프로세스 전환에서만 페이지 테이블이 바뀌고 TLB 태그가 없으면 TLB 가 비는 모습",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const A: Cls[] = ["act", "act", "act", "act"];
    const B: Cls[] = ["bluebox", "bluebox", "bluebox", "bluebox"];
    const E: Cls[] = ["soft", "soft", "soft", "soft"];
    let st: St = {
      kernel: false,
      sched: false,
      pcbB: false,
      cpu: A,
      pa: E,
      pb: B,
      cache: Array(CACHE_CELLS).fill("soft"),
      dots: [],
    };
    const snap = (p: Partial<St> = {}) => draw((st = { ...st, ...p }));
    const rest = (n: number, p: Partial<St> = {}) =>
      hold(n, 0).map(() => snap(p));
    const set = (a: Cls[], i: number, v: Cls) =>
      a.map((x, k) => (k === i ? v : x));

    const s1: string[] = [...rest(1)];
    for (let i = 0; i < CACHE_CELLS; i++)
      s1.push(...rest(2, { cache: set(st.cache, i, "act") }));

    const s2: string[] = [...rest(2, { kernel: true })];
    const staggered = (
      from: (i: number) => Pt,
      to: (i: number) => Pt,
      c: "act" | "bluebox",
      n: number,
      gap: number,
      done: (i: number) => Partial<St>
    ) => {
      const out: string[] = [];
      const total = n + gap * (REGS - 1);
      for (let f = 1; f <= total; f++) {
        const dots: St["dots"] = [];
        let p: Partial<St> = {};
        for (let i = 0; i < REGS; i++) {
          const t = (f - gap * i) / n;
          if (t >= 1) p = { ...p, ...done(i) };
          else if (t > 0) {
            const [x, y] = pos([from(i), to(i)], t);
            dots.push({ x, y, c });
          }
        }
        out.push(snap({ ...p, dots }));
      }
      return out;
    };
    s2.push(
      ...staggered(cpuAt, paAt, "act", 6, 2, i => ({
        pa: set(st.pa, i, "act"),
        cpu: set(st.cpu, i, "soft"),
      }))
    );
    s2.push(...rest(2, { dots: [] }));

    const s3: string[] = [
      ...rest(2, { sched: true, pcbB: true, kernel: true }),
    ];
    s3.push(
      ...staggered(pbAt, cpuAt, "bluebox", 6, 2, i => ({
        cpu: set(st.cpu, i, "bluebox"),
      }))
    );
    s3.push(...rest(2, { dots: [], kernel: false, sched: false }));

    const s4: string[] = [...rest(1, { pcbB: false })];
    for (let i = 0; i < CACHE_CELLS; i++) {
      const to = cacheAt(i);
      s4.push(
        ...tween(5, t => {
          const [x, y] = pos([[420, 135], to], t);
          return snap({ dots: [{ x, y, c: "bluebox" }] });
        })
      );
      s4.push(snap({ dots: [], cache: set(st.cache, i, "bluebox") }));
    }
    s4.push(...rest(1));

    const s5: string[] = [];
    const xs = (t: number) => 170 + 400 * t;
    for (const t of tween(14, t => t)) {
      const x = xs(t);
      s5.push(
        drawTlb(x, x > 310, [0, 1, 2, 3, 4, 5].filter(i => x > TX(i)).length)
      );
    }
    s5.push(drawTlb(xs(1), true, TLB_CELLS));

    return [
      scene(
        s1,
        "A 가 실행되는 동안 레지스터는 CPU 에 있고 캐시는 A 의 데이터로 차오릅니다."
      ),
      scene(
        s2,
        "커널로 들어가 A 의 레지스터와 프로그램 카운터를 PCB 에 저장합니다."
      ),
      scene(
        s3,
        "스케줄러가 B 를 고르고 B 의 PCB 에서 레지스터를 CPU 로 복원합니다."
      ),
      scene(
        s4,
        "B 는 A 가 채운 캐시를 쓰지 못하고 자기 데이터로 다시 채웁니다."
      ),
      scene(
        s5,
        "프로세스 전환은 페이지 테이블을 바꾸고 태그가 없으면 TLB 를 비우지만 같은 프로세스의 스레드 전환은 그대로입니다."
      ),
    ];
  },
};
