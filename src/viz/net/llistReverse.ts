import { lerp, text, type NetViz, type Scene } from "./svg.ts";
import { reverseFrames } from "../ds/linkedReverseFrames.ts";
import { chip, frames, link, node, nullBox, type P } from "./llistKit.ts";

const F = reverseFrames();
const N = F[0].nxt.length - 2;
export const HEAD_END = F[F.length - 1].head;
/** 뒤집은 뒤 각 노드가 가리키는 위치(0 = 왼쪽 null). */
export const FINAL = F[F.length - 1].nxt.slice(1, N + 1);

const Y = 152;
const cx = (p: number) => 60 + p * 112;
const isNull = (p: number) => p === 0 || p === N + 1;
const center = (p: number): P => ({ x: cx(p), y: Y });
const inLeft = (p: number): P => ({ x: cx(p) - (isNull(p) ? 22 : 28), y: Y });
const bottom = (p: number): P => ({ x: cx(p), y: Y + (isNull(p) ? 13 : 17) });
const LANE = { head: 24, prev: 50, curr: 76, next: 102 };

type St = {
  head: string;
  k: number[];
  prev: number;
  curr: number;
  next: number | null;
  hot: number | null;
  headPos: number;
  rise: number;
};

const mix = (a: P, b: P, t: number): P => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});

function draw(s: St): string {
  let g = text(14, 20, s.head, "h", "start");
  g += nullBox(center(0)) + nullBox(center(N + 1));
  for (let p = 1; p <= N; p++) g += node(center(p), p);
  for (let p = 1; p <= N; p++) {
    const a = mix({ x: cx(p) + 28, y: Y }, bottom(p), s.k[p - 1]);
    const b = mix(inLeft(p + 1), bottom(p - 1), s.k[p - 1]);
    g += link(a, b, s.hot === p ? "wire hot" : "wire", 56 * s.k[p - 1]);
  }
  const lane = (
    name: keyof typeof LANE,
    pos: number | null,
    label: string,
    cls: string
  ) => {
    if (pos === null) return "";
    const c = { x: cx(pos), y: LANE[name] - s.rise };
    return (
      `<line x1="${c.x}" y1="${c.y + 9}" x2="${c.x}" y2="${Y - 17}" class="wire faint" />` +
      chip(c, label, cls)
    );
  };
  g += lane("head", s.headPos, "head", "cmp");
  g += lane("prev", s.prev, "prev", "bluebox");
  g += lane("curr", s.curr, "curr", "act");
  g += lane("next", s.next, "next", "box");
  return g;
}

export const viz: NetViz = {
  title: "연결 리스트 뒤집기: 화살표 방향만 하나씩 돌립니다",
  label:
    "prev, curr, next 포인터로 노드 1~4 의 화살표 방향을 하나씩 반대로 돌리고 head 를 노드 4 로 옮기는 과정",
  W: 680,
  H: 227,
  scenes(): Scene[] {
    const init: St = {
      head: "시작",
      k: [0, 0, 0, 0],
      prev: 0,
      curr: 1,
      next: null,
      hot: null,
      headPos: 1,
      rise: 0,
    };
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 90,
      caption,
    });
    const out: Scene[] = [
      sc(
        frames(5, t => draw({ ...init, rise: 15 * (1 - t) })),
        "prev 는 null, curr 는 head 에서 출발합니다."
      ),
    ];
    let k = [0, 0, 0, 0];
    for (let i = 0; i < N; i++) {
      const fr = F[3 * i];
      const curr = fr.curr as number;
      const prev = fr.prev as number;
      const nxt = fr.nxt[curr];
      const head = "노드 " + curr + " 처리";
      const base: St = { ...init, head, k, prev, curr, headPos: 1 };
      const a = frames(3, t => draw({ ...base, next: lerp(curr, nxt, t) }));
      const b = frames(4, t => {
        const kk = k.slice();
        kk[curr - 1] = t;
        return draw({ ...base, k: kk, next: nxt, hot: curr });
      });
      k = k.slice();
      k[curr - 1] = 1;
      const c = frames(3, t =>
        draw({
          ...base,
          k,
          prev: lerp(prev, curr, t),
          curr: lerp(curr, nxt, t),
          next: t === 1 ? null : nxt,
        })
      );
      out.push(
        sc(
          [...a, ...b, ...c],
          "next 를 잡고, 화살표를 돌리고, 둘 다 한 칸 전진합니다."
        )
      );
    }
    const done: St = { ...init, k, prev: N, curr: N + 1, headPos: 1 };
    out.push(
      sc(
        frames(6, t =>
          draw({ ...done, head: "완료", headPos: lerp(1, HEAD_END, t) })
        ),
        "curr 가 null 에 닿으면 head 가 노드 4 로 옮겨 갑니다."
      )
    );
    return out;
  },
};
