import { lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { frames, link, node, NH, type P } from "./llistKit.ts";

/** 배열 칸 8개, 캐시 라인 하나에 칸 4개 (예시 값). */
export const CELLS = 8;
export const LINE = 4;
/** 리스트 순서대로 본 노드가 놓인 메모리 자리. 노드마다 다른 줄에 흩어져 있다. */
const SLOT = [3, 0, 6, 2, 7, 1, 5, 4];

/** 배열을 앞에서 끝까지 읽을 때의 캐시 미스 수. */
export const ARRAY_MISSES = Math.ceil(CELLS / LINE);
/** 노드가 모두 다른 줄에 흩어졌을 때 리스트를 끝까지 읽을 때의 캐시 미스 수. */
export const LIST_MISSES = new Set(SLOT).size;

const AY = 85;
const LY = 185;
const ax = (i: number): number => 150 + 56 * i + (i >= LINE ? 14 : 0);
const lx = (slot: number): number => 150 + 62 * slot;
const aTop = (i: number): P => ({ x: ax(i), y: AY - 24 });
const lTop = (k: number): P => ({ x: lx(SLOT[k]), y: LY - 24 });

/** p: 읽기 진행(−1 = 시작 전, 정수 = 그 칸에 도착). */
type St = { head: string; a: number | null; l: number | null };

const arrived = (p: number) => Math.floor(p + 1e-9);

function curve(a: P, b: P, up: boolean): { c: P; sign: number } {
  const sign = up ? -1 : 1;
  return {
    c: {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2 + sign * (22 + Math.abs(b.x - a.x) / 8),
    },
    sign,
  };
}

const bez = (a: P, c: P, b: P, t: number): P => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

/** 리스트의 k → k+1 이동 경로: 짝수 번째는 위로, 홀수 번째는 아래로 휜다. */
function hopCurve(k: number) {
  const up = k % 2 === 0;
  const dy = up ? -24 : 24;
  const a = { x: lx(SLOT[k]), y: LY + dy };
  const b = { x: lx(SLOT[k + 1]), y: LY + dy };
  return { a, b, ...curve(a, b, up) };
}

function listDot(p: number): P {
  const k = Math.min(Math.floor(p + 1e-9), CELLS - 2);
  const t = p - k;
  if (p >= CELLS - 1) return hopCurve(CELLS - 2).b;
  if (p <= 0) return { x: lx(SLOT[0]), y: LY - 24 };
  const h = hopCurve(k);
  return bez(h.a, h.c, h.b, t);
}

function draw(s: St): string {
  let g = text(340, 20, s.head, "h");
  g +=
    text(14, AY + 4, "배열", "sm b", "start") +
    text(14, LY + 4, "연결 리스트", "sm b", "start");
  const aa = s.a === null ? -1 : arrived(s.a);
  const la = s.l === null ? -1 : arrived(s.l);
  for (let ln = 0; ln < CELLS / LINE; ln++) {
    const x0 = ax(ln * LINE) - 32;
    const x1 = ax(ln * LINE + LINE - 1) + 32;
    g += rect(x0, AY - 28, x1 - x0, 56, "soft", 8);
  }
  for (let i = 0; i < CELLS; i++) {
    const loaded = aa >= 0 && Math.floor(i / LINE) <= Math.floor(aa / LINE);
    g += node({ x: ax(i), y: AY }, i, loaded ? "cmp" : "box");
  }
  for (let k = 0; k < CELLS - 1; k++) {
    const h = hopCurve(k);
    const e = h.sign < 0 ? -(NH / 2) : NH / 2;
    const done = s.l !== null && s.l > k;
    g += link(
      { x: h.a.x, y: LY + e },
      { x: h.b.x, y: LY + e },
      done ? "wire" : "wire faint",
      h.sign * (22 + Math.abs(h.b.x - h.a.x) / 8) * 1.0
    );
  }
  for (let k = 0; k < CELLS; k++)
    g += node({ x: lx(SLOT[k]), y: LY }, k, la >= k ? "cmp" : "box");
  if (aa >= 0)
    g += text(670, AY + 4, "미스 " + (Math.floor(aa / LINE) + 1), "b", "end");
  if (la >= 0) g += text(670, LY + 4, "미스 " + (la + 1), "b", "end");
  if (s.a !== null) {
    const i = Math.min(Math.max(s.a, 0), CELLS - 1);
    const lo = Math.floor(i);
    const x = lerp(ax(lo), ax(Math.min(lo + 1, CELLS - 1)), i - lo);
    const y = AY - 24 - 14 * Math.sin(Math.PI * (i - lo));
    g += `<circle cx="${x}" cy="${y}" r="7" class="act" />`;
  }
  if (s.l !== null) {
    const d = listDot(Math.max(s.l, 0));
    g += `<circle cx="${d.x}" cy="${d.y}" r="7" class="act" />`;
  }
  return g;
}

export const viz: NetViz = {
  title: "캐시: 배열은 줄째 읽고, 리스트는 건너뛸 때마다 새로 가져옵니다",
  label:
    "배열 8칸은 캐시 라인 두 줄로, 흩어진 노드 8개는 줄 8개로 읽을 때 캐시 미스가 2번과 8번 나는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 100,
      caption,
    });
    const N = CELLS - 1;
    const run = (per: number, a: boolean, l: boolean, head: string) => {
      const out = [draw({ head, a: a ? -1 : null, l: l ? -1 : null })];
      for (let k = 0; k <= N * per; k++) {
        const p = k / per;
        out.push(draw({ head, a: a ? p : null, l: l ? p : null }));
      }
      return out;
    };
    return [
      sc(
        run(3, true, false, "예시: 한 줄에 칸 4개"),
        "배열은 한 칸을 읽으면 이웃 칸이 한 줄로 함께 채워집니다."
      ),
      sc(
        run(4, false, true, "예시: 노드가 흩어진 경우"),
        "흩어진 노드는 건너뛸 때마다 미스 카운터가 오릅니다."
      ),
      sc(
        run(4, true, true, "같은 8개 원소 읽기"),
        "같은 8개 원소를 읽는 동안 배열은 미스 2번, 리스트는 8번입니다."
      ),
    ];
  },
};
