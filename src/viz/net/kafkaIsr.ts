import {
  circle,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const RF = 3;
export const MIN_ISR = 2;
/** acks=all 쓰기는 ISR 크기가 min.insync.replicas 이상일 때만 성공한다. */
export const writable = (isr: number) => isr >= MIN_ISR;

type B = {
  cls?: string;
  recs?: number;
  pend?: number;
  tag?: string;
  label?: string;
};
const POS = [
  { x: 90, y: 100, w: 130, h: 80 },
  { x: 400, y: 40, w: 130, h: 70 },
  { x: 400, y: 160, w: 130, h: 70 },
];
const IN: [number, number][] = [
  [155, 38],
  [155, 98],
];
const OUT: [number, number][] = [
  [155, 182],
  [155, 216],
];
const TO1: [number, number][] = [
  [222, 128],
  [398, 75],
];
const TO2: [number, number][] = [
  [222, 152],
  [398, 195],
];

const pts = (a: [number, number], b: [number, number], n: number) =>
  moveAlong([a, b], n, (x, y) => [x, y] as [number, number]);
const dot = (p: [number, number], cls = "act") => circle(p[0], p[1], 6, cls);

type S = {
  b: B[];
  isr?: number[];
  prod?: string;
  cons?: string;
  head?: string;
  wires?: boolean;
};

function draw(s: S, under = "", over = ""): string {
  let g = s.head ? text(664, 24, s.head, "h hot", "end") : "";
  if (s.wires !== false)
    g +=
      line(220, 128, 400, 75, "wire faint") +
      line(220, 152, 400, 195, "wire faint");
  g += under;
  const names = ["leader", "follower 1", "follower 2"];
  s.b.forEach((b, i) => {
    const p = POS[i];
    g += rect(p.x, p.y, p.w, p.h, b.cls ?? (i ? "box" : "cmp"), 6);
    g += text(p.x + p.w / 2, p.y + 22, b.label ?? names[i], "b");
    const n = b.recs ?? 0;
    for (let k = 0; k < n; k++)
      g += rect(
        p.x + 10 + k * 17,
        p.y + p.h - 26,
        14,
        14,
        k >= n - (b.pend ?? 0) ? "off" : "act",
        3
      );
    if (b.tag) g += text(p.x + p.w / 2, p.y + p.h + 16, b.tag, "sm mut");
  });
  (s.isr ?? []).forEach((i, k) => {
    const p = POS[i];
    g += rect(p.x - 5, p.y - 5, p.w + 10, p.h + 10, "soft", 8);
    if (k === 0) g += text(p.x - 5, p.y - 12, "ISR", "sm hot", "start");
  });
  if (s.prod !== undefined)
    g +=
      rect(95, 6, 120, 30, "box", 6) +
      text(155, 26, "프로듀서", "b") +
      (s.prod ? text(230, 26, s.prod, "sm mut", "start") : "");
  if (s.cons !== undefined)
    g += rect(95, 218, 120, 26, s.cons, 6) + text(155, 236, "컨슈머", "b");
  return g + over;
}

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 110,
  caption,
});
const rec = (n: number, pend = 0, cls?: string): B => ({ cls, recs: n, pend });

export const viz: NetViz = {
  title: "ISR 의 복제본이 모두 받아야 commit 되고, 컨슈머에게 보입니다",
  label:
    "leader 에 쓴 레코드가 follower 로 복제되어 commit 되고, 뒤처진 복제본이 ISR 에서 빠지며, min.insync.replicas 미만이면 쓰기가 거절되고, leader 장애 때 ISR 안에서 새 leader 가 뽑히는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const all = [0, 1, 2];
    const commit = [
      ...pts(IN[0], IN[1], 3).map((p, i) =>
        draw(
          {
            b: [rec(i === 2 ? 4 : 3, i === 2 ? 1 : 0), rec(3), rec(3)],
            isr: all,
            prod: "",
            cons: "off",
          },
          dot(p)
        )
      ),
      ...pts(TO1[0], TO1[1], 3).map((p, i) => {
        const q = pts(TO2[0], TO2[1], 3)[i];
        const f = i === 2 ? rec(4, 1) : rec(3);
        return draw(
          { b: [rec(4, 1), f, f], isr: all, cons: "off" },
          dot(p) + dot(q)
        );
      }),
      draw({ b: [rec(4), rec(4), rec(4)], isr: all, cons: "cmp" }),
      ...pts(OUT[0], OUT[1], 3).map(p =>
        draw({ b: [rec(4), rec(4), rec(4)], isr: all, cons: "cmp" }, dot(p))
      ),
    ];

    const bar = (f: number) =>
      text(400, 252, "replica.lag.time.max.ms", "sm mut", "start") +
      rect(400, 258, 130, 8, "panel", 3) +
      (f > 0 ? rect(400, 258, 130 * f, 8, f >= 1 ? "act" : "bluebox", 3) : "");
    const along = (a: [number, number], b: [number, number], u: number) =>
      dot([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]);
    const lag = [
      [5, 4, 0.15],
      [5, 5, 0.3],
      [6, 5, 0.5],
      [6, 6, 0.7],
      [6, 6, 1],
    ].map(([l, f, t], i) =>
      draw(
        { b: [rec(l), rec(f), rec(4)], isr: all },
        along(TO1[0], TO1[1], ((i + 1) * 0.3) % 1 || 1) +
          along(TO1[0], TO1[1], ((i + 1) * 0.3 + 0.5) % 1 || 1) +
          along(TO2[0], TO2[1], Math.min(0.55, (i + 1) * 0.2)) +
          (i >= 2 ? text(319, 182, "×", "b hot") : ""),
        bar(t)
      )
    );
    lag.push(
      draw({
        b: [rec(6), rec(6), { cls: "off", recs: 4, tag: "ISR 이탈" }],
        isr: [0, 1],
      })
    );

    const lagged: B = { cls: "off", recs: 4, tag: "ISR 밖" };
    const ok = [
      ...pts(IN[0], IN[1], 3).map((p, i) =>
        draw(
          {
            b: [i === 2 ? rec(5, 1) : rec(4), rec(4), lagged],
            isr: [0, 1],
            prod: "",
            head: "ISR 2 ≥ min 2",
          },
          dot(p)
        )
      ),
      ...pts(TO1[0], TO1[1], 2).map((p, i) =>
        draw(
          {
            b: [rec(5, 1), i === 1 ? rec(5, 1) : rec(4), lagged],
            isr: [0, 1],
            prod: "",
            head: "ISR 2 ≥ min 2",
          },
          dot(p)
        )
      ),
      ...pts(IN[1], IN[0], 2).map((p, i) =>
        draw(
          {
            b: [rec(5), rec(5), lagged],
            isr: [0, 1],
            prod: i === 1 ? "성공" : "",
            head: "ISR 2 ≥ min 2",
          },
          dot(p, "bluebox")
        )
      ),
    ];

    const dead: B = { cls: "off", recs: 0, tag: "장애" };
    const no = (prod: string, under = "") =>
      draw(
        { b: [rec(5), dead, lagged], isr: [0], prod, head: "ISR 1 < min 2" },
        under
      );
    const reject = [
      no(""),
      ...pts(IN[0], IN[1], 3).map(p => no("", dot(p))),
      ...pts(IN[1], IN[0], 3).map((p, i) =>
        no(i === 2 ? "쓰기 거절" : "", dot(p))
      ),
    ];

    const ctl =
      rect(255, 100, 80, 36, "box", 6) + text(295, 123, "컨트롤러", "b sm");
    const elect = (n: number, p?: [number, number]) =>
      draw(
        {
          b: [
            { cls: "off", recs: 5, tag: "장애" },
            n >= 4
              ? { cls: "cmp", recs: 5, label: "새 leader" }
              : rec(5, 0, "box"),
            { cls: "off", recs: 4, tag: "ISR 밖: 후보 아님" },
          ],
          isr: [1],
          head: "별도 상황: leader 장애",
          wires: false,
        },
        "",
        ctl + (p ? dot(p) : "")
      );
    const win = [
      elect(0),
      ...pts([337, 112], [398, 78], 3).map(p => elect(1, p)),
      elect(4),
    ];

    return [
      sc(
        "leader 의 레코드가 follower 로 복제되고, ISR 이 모두 받아 commit 된 뒤에야 컨슈머가 읽습니다.",
        commit
      ),
      sc(
        "follower 2 가 replica.lag.time.max.ms 를 넘겨 뒤처지면 ISR 에서 빠집니다.",
        lag
      ),
      sc("ISR 이 min.insync.replicas 이상이면 acks=all 쓰기가 성공합니다.", ok),
      sc(
        "ISR 이 min.insync.replicas 아래로 줄면 acks=all 쓰기는 거절됩니다.",
        reject
      ),
      sc(
        "leader 가 죽으면 컨트롤러가 ISR 안의 follower 를 새 leader 로 뽑고, ISR 밖의 follower 는 후보가 아닙니다.",
        win
      ),
    ];
  },
};
