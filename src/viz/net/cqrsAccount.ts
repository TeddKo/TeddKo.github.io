import {
  arrow,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Chip = [number, number, string, string];
type St = {
  bal: number;
  ver: number;
  pend: number;
  gate?: "ok" | "no" | "dim";
  hl?: string[];
  tok?: Chip[];
};

const HIST: [number, number][] = [
  [110, 34],
  [535, 34],
  [535, 76],
];

const bx = (x: number, y: number, w: number, h: number, c: string, s: string) =>
  (c === "cmp" ? rect(x, y, w, h, "box", 6) : "") +
  rect(x, y, w, h, c, 6) +
  text(x + w / 2, y + h / 2 + 4, s, "b");

function draw(st: St): string {
  const hl = (k: string) => (st.hl?.includes(k) ? "cmp" : "box");
  const gate =
    st.gate === "ok"
      ? "cmp"
      : st.gate === "no" || st.gate === "dim"
        ? "off"
        : "box";
  let g = line(126, 34, 535, 34) + arrow(535, 34, 535, 76);
  g +=
    arrow(116, 100, 188, 100) +
    arrow(280, 100, 338, 100) +
    arrow(430, 100, 488, 100);
  g += arrow(385, 122, 385, 156) + arrow(535, 122, 535, 156);
  g +=
    bx(16, 12, 110, 44, "box", "저장된 이력") +
    bx(16, 78, 100, 44, "box", "명령 메서드");
  g +=
    bx(190, 78, 90, 44, gate, "검증") +
    bx(340, 78, 90, 44, hl("raise"), "raise") +
    bx(490, 78, 90, 44, hl("on"), "on");
  if (st.gate === "no") g += text(235, 142, "잔액 부족", "sm hot");
  g +=
    (hl("pend") === "cmp" ? rect(310, 158, 150, 86, "box", 8) : "") +
    rect(310, 158, 150, 86, hl("pend"), 8) +
    text(320, 178, "pending", "sm b", "start");
  if (st.pend)
    g +=
      rect(320, 196, 130, 24, "bluebox", 4) +
      text(385, 212, "Deposited", "sm b inv");
  g +=
    (hl("state") === "cmp" ? rect(478, 158, 170, 86, "box", 8) : "") +
    rect(478, 158, 170, 86, hl("state"), 8);
  g +=
    text(488, 178, "balance", "sm b", "start") +
    text(638, 178, Math.round(st.bal), "sm b", "end");
  g += rect(488, 186, 150, 10, "panel", 3);
  if (st.bal > 0.5) g += rect(488, 186, (150 * st.bal) / 150, 10, "bluebox", 3);
  g +=
    text(488, 222, "version", "sm b", "start") +
    text(638, 222, Math.round(st.ver), "sm b", "end");
  for (let i = 0; i < 3; i++)
    g += rect(488 + i * 20, 230, 14, 6, i < st.ver ? "act" : "panel", 2);
  st.tok?.forEach(([x, y, s, c]) => {
    const w = 14 + s.length * 7;
    g +=
      rect(x - w / 2, y - 10, w, 20, c, 4) +
      text(x, y + 4, s, "sm b " + (c === "off" ? "" : "inv"));
  });
  return g;
}

const sc = (steps: string[], caption: string, stepMs = 110): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

export const viz: NetViz = {
  title: "명령은 검증 뒤 raise 로, 복원은 on 만 거친다",
  label:
    "Account 에서 검증에 막힌 명령은 이벤트가 되지 못하고, 통과한 명령은 raise 로 on 에 적용되고 pending 에 쌓이며, 저장된 이력에서 복원할 때는 검증 없이 같은 on 만 타는 과정",
  W: 680,
  H: 254,
  scenes(): Scene[] {
    const S1 = [
      ...moveAlong(
        [
          [112, 100],
          [180, 100],
        ],
        4,
        (x, y) =>
          draw({ bal: 0, ver: 1, pend: 0, tok: [[x, y, "withdraw", "act"]] })
      ),
      draw({
        bal: 0,
        ver: 1,
        pend: 0,
        gate: "no",
        tok: [[180, 100, "withdraw", "act"]],
      }),
      ...moveAlong(
        [
          [180, 100],
          [112, 100],
        ],
        3,
        (x, y) =>
          draw({
            bal: 0,
            ver: 1,
            pend: 0,
            gate: "no",
            tok: [[x, y, "withdraw", "off"]],
          })
      ),
    ];
    const S2 = [
      ...moveAlong(
        [
          [112, 100],
          [235, 100],
        ],
        4,
        (x, y) =>
          draw({ bal: 0, ver: 1, pend: 0, tok: [[x, y, "deposit", "act"]] })
      ),
      ...moveAlong(
        [
          [235, 100],
          [385, 100],
        ],
        5,
        (x, y) =>
          draw({
            bal: 0,
            ver: 1,
            pend: 0,
            gate: "ok",
            tok: [[x, y, "Deposited", "bluebox"]],
          })
      ),
      draw({ bal: 0, ver: 1, pend: 0, gate: "ok", hl: ["raise"] }),
    ];
    const S3 = [
      ...moveAlong(
        [
          [385, 100],
          [535, 100],
        ],
        4,
        (x, y) =>
          draw({
            bal: 0,
            ver: 1,
            pend: 0,
            gate: "ok",
            tok: [[x, y, "Deposited", "bluebox"]],
          })
      ),
      ...tween(3, t =>
        draw({
          bal: lerp(0, 100, t),
          ver: t === 1 ? 2 : 1,
          pend: 0,
          gate: "ok",
          hl: ["on", "state"],
        })
      ),
    ];
    const S4 = [
      ...moveAlong(
        [
          [385, 100],
          [385, 170],
        ],
        3,
        (x, y) =>
          draw({
            bal: 100,
            ver: 2,
            pend: 0,
            gate: "ok",
            tok: [[x, y, "Deposited", "bluebox"]],
          })
      ),
      draw({ bal: 100, ver: 2, pend: 1, gate: "ok", hl: ["pend"] }),
    ];
    const len = [425, 42];
    const hist = (f: number): St => {
      const p = (k: number) => Math.min(1, Math.max(0, (f - 3 * k) / 9));
      const done = [0, 1].filter(k => p(k) >= 1).length;
      const land = [0, 1].some(k => p(k) >= 1 && f - 3 * k < 11);
      const tok: Chip[] = [];
      [0, 1].forEach(k => {
        if (p(k) <= 0 || p(k) >= 1) return;
        const d = p(k) * (len[0] + len[1]);
        tok.push(
          d <= len[0]
            ? [lerp(110, 535, d / len[0]), 34, "e" + (k + 1), "bluebox"]
            : [
                535,
                lerp(34, 76, (d - len[0]) / len[1]),
                "e" + (k + 1),
                "bluebox",
              ]
        );
      });
      return {
        bal: [0, 0, 100][done],
        ver: done,
        pend: 0,
        gate: "dim",
        hl: [...(land ? ["on"] : []), ...(done ? ["state"] : [])],
        tok,
      };
    };
    const S5 = [
      draw({ bal: 0, ver: 0, pend: 0, gate: "dim" }),
      ...Array.from({ length: 13 }, (_, f) => draw(hist(f + 1))),
    ];
    return [
      sc(S1, "검증에서 막힌 명령은 이벤트를 만들지 못합니다."),
      sc(S2, "검증을 통과한 명령만 이벤트가 됩니다."),
      sc(S3, "raise 는 이벤트를 on 에 넘겨 상태를 바꿉니다."),
      sc(S4, "같은 이벤트는 pending 에도 쌓입니다."),
      sc(S5, "이력 복원은 검증 없이 같은 on 만 거칩니다."),
    ];
  },
};
