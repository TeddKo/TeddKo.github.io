import {
  arrow,
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Cell = { k: string; cls?: string };
type Lane = (Cell | null)[];
const X0 = 110;
const CW = 44;
const CH = 32;
const LANES = [80, 150, 220];

export const base: Cell[][] = [
  [{ k: "u1" }, { k: "u1" }, { k: "u3" }],
  [{ k: "u2" }, { k: "u2" }],
  [{ k: "u4" }],
];

const cx = (n: number) => X0 + n * CW + (CW - 4) / 2;
const cy = (lane: number) => LANES[lane] + CH / 2;

function draw(lanes: Lane[], extra = "", ys = LANES): string {
  let g = text(
    16,
    24,
    "토픽 orders · 파티션 " + lanes.length + "개",
    "h",
    "start"
  );
  lanes.forEach((cells, i) => {
    const y = ys[i];
    g += text(16, y + 20, "P" + i, "b", "start");
    cells.forEach((c, n) => {
      if (!c) return;
      g += rect(X0 + n * CW, y, CW - 4, CH, c.cls ?? "box", 4);
      g += text(
        cx(n),
        y + 14,
        c.k,
        "mono sm" + (c.cls === "cmp" ? " hot" : "")
      );
      g += text(cx(n), y + 27, n, "sm mut");
    });
  });
  return g + extra;
}

const prod = (k: string) =>
  rect(520, 30, 140, 30, "box", 6) + text(590, 50, "프로듀서 key=" + k, "b sm");

const ptrA = (pos: number) =>
  arrow(cx(pos), LANES[0] - 18, cx(pos), LANES[0] - 2, "wire hot") +
  text(cx(pos), LANES[0] - 22, "A " + Math.round(pos), "b sm hot");
const ptrB = (pos: number) =>
  arrow(cx(pos), LANES[0] + CH + 18, cx(pos), LANES[0] + CH + 2, "wire blue") +
  text(cx(pos), LANES[0] + CH + 30, "B " + Math.round(pos), "b sm blue");

const pts = (a: [number, number], b: [number, number], n: number) =>
  moveAlong([a, b], n, (x, y) => [x, y] as [number, number]);

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 130,
  caption,
});

export const viz: NetViz = {
  title: "파티션은 순서가 있는 로그이고, 읽어도 레코드는 남습니다",
  label:
    "프로듀서가 key 로 파티션에 레코드를 붙이고, 파티션을 늘리면 key 의 대응이 바뀌며, 두 컨슈머가 각자의 offset 으로 읽고 되감으며, 보존 정책이 세그먼트를 지우거나 key 별 마지막 값만 남기는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const append: string[] = [];
    let cur: Lane[] = base.map(l => [...l]);
    for (const [k, lane] of [
      ["u1", 0],
      ["u2", 1],
      ["u1", 0],
    ] as const) {
      const chip = prod(k);
      pts([590, 62], [cx(cur[lane].length), cy(lane)], 2).forEach(([x, y]) =>
        append.push(draw(cur, chip + circle(x, y, 6, "act")))
      );
      cur = cur.map((l, i) => (i === lane ? [...l, { k, cls: "cmp" }] : l));
      append.push(draw(cur, chip));
    }
    const plain: Lane[] = cur.map(l => l.map(c => ({ k: c!.k })));
    const del = (s: number) =>
      draw(
        [
          plain[0].map((c, n) =>
            n < 3 ? (s >= 4 ? null : s > 0 ? { ...c!, cls: "off" } : c) : c
          ),
          plain[1],
          plain[2],
        ],
        (s < 4
          ? rect(X0 - 4, LANES[0] - 5, 3 * CW + 4, CH + 10, "soft", 4)
          : "") +
          text(cx(5), LANES[0] + 19, "retention.ms 초과", "sm mut", "start")
      );
    const keys = ["u1", "u3", "u1", "u5", "u3", "u1"];
    const compact = (s: number) =>
      draw(
        [
          keys.map((k, n) =>
            n < 3
              ? s >= 4
                ? null
                : { k, cls: s > n ? "off" : "box" }
              : { k, cls: s >= 4 ? "cmp" : "box" }
          ),
          plain[1],
          plain[2],
        ],
        text(cx(6), LANES[0] + 19, "key 별 마지막 값만", "sm mut", "start")
      );
    const Y4 = [50, 105, 160, 215];
    const lanes3: Lane[] = plain.map(l => [...l]);
    const grow: string[] = [];
    const head = (k: string) => prod(k);
    pts([590, 62], [cx(plain[0].length), Y4[0] + CH / 2], 2).forEach(([x, y]) =>
      grow.push(
        draw(lanes3.slice(0, 3), head("u1") + circle(x, y, 6, "act"), Y4)
      )
    );
    const lanes4: Lane[] = [
      [...plain[0], { k: "u1", cls: "cmp" }],
      plain[1],
      plain[2],
    ];
    grow.push(draw(lanes4, head("u1"), Y4));
    const newLane = (extra = "") =>
      draw([...lanes4, []], head("u1") + extra, Y4);
    grow.push(newLane(text(cx(1), Y4[3] + 20, "새 파티션", "sm hot", "start")));
    pts([590, 62], [cx(0), Y4[3] + CH / 2], 3).forEach(([x, y]) =>
      grow.push(newLane(circle(x, y, 6, "act")))
    );
    grow.push(
      draw([...lanes4, [{ k: "u1", cls: "cmp" }]], head("u1"), Y4) +
        text(
          cx(2),
          Y4[3] + 20,
          "같은 key 가 P0 이 아닌 P3 로",
          "sm hot",
          "start"
        )
    );
    return [
      sc(
        "key 해시로 파티션이 정해져, 같은 key 의 레코드는 늘 같은 파티션 끝에 다음 offset 으로 붙습니다.",
        append
      ),
      sc("파티션을 늘리면 같은 key 의 대응이 바뀝니다.", grow),
      sc(
        "읽어도 레코드는 그대로 남고, 컨슈머 A 와 B 는 각자의 offset 으로 읽습니다.",
        tween(6, t => draw(plain, ptrA(lerp(0, 5, t)) + ptrB(lerp(0, 2, t))))
      ),
      sc(
        "B 가 offset 을 0 으로 되돌리면 같은 레코드를 처음부터 다시 읽습니다.",
        tween(5, t => draw(plain, ptrA(5) + ptrB(lerp(2, 0, t))))
      ),
      sc(
        "오래된 세그먼트는 보존 기간을 넘기면 통째로 지워지고, 남은 레코드의 offset 은 그대로입니다.",
        [0, 1, 2, 4].map(del)
      ),
      sc(
        "compact 는 key 마다 마지막 값만 남기고, 남은 레코드의 offset 은 바뀌지 않습니다.",
        [0, 2, 3, 4].map(compact)
      ),
    ];
  },
};
