import {
  moveAlong,
  tween,
  lerp,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip } from "./stqKit.ts";
import { bfsFrames } from "../search/bfsFrames.ts";
import {
  graph,
  LANE,
  NR,
  POS,
  slot,
  token,
  type NCls,
} from "./srchGraphKit.ts";

const QX = (i: number) => 440 + i * 52;
const QY = 64;
const OX = (i: number) => 387 + i * 34;
const OY = 176;
const QSLOTS = 4;

export type Ev = {
  cur: number;
  order: number[];
  rest: number[];
  after: number[];
  fresh: number[];
};

/** 모델의 (꺼냄, 넣음) 프레임 쌍을 이벤트로 묶는다. */
export function events(): Ev[] {
  const fr = bfsFrames();
  const out: Ev[] = [];
  for (let k = 0; fr[1 + 2 * k]?.cur >= 0; k++) {
    const d = fr[1 + 2 * k];
    const e = fr[2 + 2 * k];
    out.push({
      cur: d.cur,
      order: d.order,
      rest: d.list,
      after: e.list,
      fresh: e.list.slice(d.list.length),
    });
  }
  return out;
}

type St = {
  done: number[];
  cur: number;
  queued: number[];
  hot: [number, number][];
  queue: { id: number; slot: number }[];
  order: number[];
  tokens: { x: number; y: number; id: number; cls: NCls }[];
};

const draw = (s: St) =>
  graph(
    (i): NCls =>
      i === s.cur
        ? "act"
        : s.done.includes(i)
          ? "bluebox"
          : s.queued.includes(i)
            ? "cmp"
            : "box",
    s.hot
  ) +
  text(372, QY + 4, "큐", "b", "start") +
  Array.from({ length: QSLOTS }, (_, i) => slot(QX(i), QY, 44)).join("") +
  text(QX(0), QY + 30, "앞", "sm mut") +
  text(QX(QSLOTS - 1), QY + 30, "뒤", "sm mut") +
  text(372, OY - 34, "방문 순서", "b", "start") +
  Array.from({ length: 8 }, (_, i) => slot(OX(i), OY, 30)).join("") +
  s.queue.map(q => chip(QX(q.slot), QY, q.id, "cmp", 44, 28)).join("") +
  s.order.map((id, i) => chip(OX(i), OY, id, "bluebox", 30, 28)).join("") +
  s.tokens.map(t => token(t.x, t.y, t.id, t.cls)).join("");

const scene = (steps: St[], caption: string, stepMs: number): Scene => {
  const f = steps.map(draw);
  return { svg: f[f.length - 1], steps: f, stepMs, caption };
};

const FL = 5;
const REJECT_AT = 5;
const REJECT_TO = 7;
const top = (n: number): [number, number] => [POS[n][0], POS[n][1] - NR];

export const viz: NetViz = {
  title: "BFS: 큐로 가까운 노드부터 방문합니다",
  label:
    "노드 0 에서 시작해 큐에서 하나씩 꺼내 방문하고 방문하지 않은 이웃을 큐 뒤에 넣으며 0, 1, 2, 3, 4, 5, 6, 7 순으로 방문하는 과정",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const evs = events();
    const SM = 60;
    const empty: St = {
      done: [],
      cur: -1,
      queued: [],
      hot: [],
      queue: [],
      order: [],
      tokens: [],
    };
    const start = moveAlong(
      [top(0), [POS[0][0], LANE], [QX(0), LANE], [QX(0), QY - 16]],
      FL,
      (x, y): St => ({
        ...empty,
        queued: [0],
        tokens: [{ x, y, id: 0, cls: "cmp" }],
      })
    );
    start[FL - 1] = { ...empty, queued: [0], queue: [{ id: 0, slot: 0 }] };

    const seg = (k: number, prevQueued: number[]): St[] => {
      const e = evs[k];
      const done = evs.slice(0, k).map(x => x.cur);
      const queued = [
        ...e.rest,
        ...prevQueued.filter(
          n => !e.rest.includes(n) && n !== e.cur && !done.includes(n)
        ),
      ];
      const keep = queued.filter(n => n !== e.cur);
      const popped = moveAlong(
        [
          [QX(0), QY],
          [QX(0), 112],
          [OX(k), 112],
          [OX(k), OY - 16],
        ],
        FL,
        (x, y): St => ({
          done,
          cur: e.cur,
          queued: keep,
          hot: [],
          queue: [],
          order: e.order.slice(0, -1),
          tokens: [{ x, y, id: e.cur, cls: "bluebox" }],
        })
      );
      const shifted = tween(FL, t => ({
        ...popped[Math.round(t * FL) - 1],
        queue: e.rest.map((id, r) => ({ id, slot: lerp(r + 1, r, t) })),
      }));
      shifted[FL - 1] = {
        done,
        cur: e.cur,
        queued: keep,
        hot: [],
        queue: e.rest.map((id, r) => ({ id, slot: r })),
        order: e.order,
        tokens: [],
      };
      const out = [...shifted];
      const dup = k === REJECT_AT ? REJECT_TO : -1;
      if (dup >= 0) {
        const [x0, y0] = POS[e.cur];
        const [x1, y1] = POS[dup];
        const d = Math.hypot(x1 - x0, y1 - y0);
        const at = (r: number): [number, number] => [
          x0 + ((x1 - x0) * r) / d,
          y0 + ((y1 - y0) * r) / d,
        ];
        const bounce = moveAlong(
          [at(NR + 6), at(d - NR - 12), at(NR + 6)],
          2 * FL,
          (x, y): St => ({
            ...shifted[FL - 1],
            hot: [[e.cur, dup]],
            tokens: [{ x, y, id: dup, cls: "cmp" }],
          })
        );
        out.push(...bounce, shifted[FL - 1]);
      }
      if (e.fresh.length) {
        const flights = e.fresh.map(n =>
          moveAlong(
            [
              top(n),
              [POS[n][0], LANE],
              [QX(e.after.indexOf(n)), LANE],
              [QX(e.after.indexOf(n)), QY - 16],
            ],
            FL,
            (x, y) => ({ x, y, id: n })
          )
        );
        for (let f = 0; f < FL; f++) {
          const landed = f === FL - 1;
          out.push({
            done,
            cur: e.cur,
            queued: [...keep, ...(landed ? e.fresh : [])],
            hot: landed ? [] : e.fresh.map((n): [number, number] => [e.cur, n]),
            queue: e.after
              .filter(n => landed || e.rest.includes(n))
              .map(id => ({ id, slot: e.after.indexOf(id) })),
            order: e.order,
            tokens: landed
              ? []
              : flights.map(fl => ({ ...fl[f], cls: "cmp" as NCls })),
          });
        }
      }
      return out;
    };

    const all = evs.map((_, k) => seg(k, evs[k - 1]?.after ?? [0]));
    const finalSt: St = {
      done: evs.map(e => e.cur),
      cur: -1,
      queued: [],
      hot: [],
      queue: [],
      order: evs.map(e => e.cur),
      tokens: [],
    };
    return [
      scene(start, "시작 노드 0 이 큐에 들어갑니다.", SM),
      scene(all[0], "0 을 꺼내 방문하고 이웃 1, 2 를 큐 뒤에 넣습니다.", SM),
      scene(all[1], "1 을 꺼내면 새 이웃 3, 4 가 큐 뒤로 들어갑니다.", SM),
      scene(all[2], "2 를 꺼내면 새 이웃 5, 6 이 큐 뒤로 들어갑니다.", SM),
      scene(
        [...all[3], ...all[4]],
        "3, 4 를 꺼내면 4 의 이웃 7 이 큐 뒤로 들어갑니다.",
        SM
      ),
      scene(all[5], "7 은 이미 표시돼 다시 넣지 않습니다.", SM),
      scene(
        [...all.slice(6).flat(), finalSt, finalSt],
        "나머지는 큐 앞에서 차례로 나오고 큐가 비면 끝납니다.",
        SM
      ),
    ];
  },
};
