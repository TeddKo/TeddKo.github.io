import {
  circle,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Box = [number, number, number, number];
const ORD: Box = [30, 70, 120, 56];
const APP: Box = [280, 70, 120, 56];
const INV: Box = [530, 70, 120, 56];
const COM: Box = [280, 170, 120, 40];
const DWN: Box = [530, 244, 120, 32];
const DB: Box = [30, 244, 120, 30];
const READ: [number, number][] = [
  [150, 98],
  [278, 98],
];
const WRITE: [number, number][] = [
  [402, 98],
  [528, 98],
];
const TOCOM: [number, number][] = [
  [340, 128],
  [340, 168],
];
const TODB: [number, number][] = [
  [290, 128],
  [150, 242],
];
const TODWN: [number, number][] = [
  [590, 128],
  [590, 242],
];

const pts = (a: [number, number], b: [number, number], n: number) =>
  moveAlong([a, b], n, (x, y) => [x, y] as [number, number]);
const dot = (p: [number, number], cls = "act") => circle(p[0], p[1], 6, cls);

type N = { cls?: string; chips?: string[]; tag?: string };
const node = ([x, y, w, h]: Box, label: string, n: N = {}) => {
  let g =
    rect(x, y, w, h, n.cls ?? "box", 6) +
    text(x + w / 2, y + 20, label, "b" + (n.cls === "cmp" ? " hot" : ""));
  (n.chips ?? []).forEach((c, i) => {
    g += rect(x + 12 + i * 22, y + h - 22, 18, 12, c, 3);
  });
  return g + (n.tag ? text(x + w / 2, y + h + 16, n.tag, "sm mut") : "");
};

type S = { ord?: N; app?: N; inv?: N; com?: N; dwn?: N; db?: N; tx?: string };
const draw = (s: S, under = "", over = "") =>
  (s.tx
    ? rect(268, 46, 398, 190, "soft", 10) +
      text(278, 62, s.tx, "sm hot", "start")
    : "") +
  under +
  node(ORD, "orders 토픽", { chips: ["act"], ...s.ord }) +
  node(APP, "처리 앱", s.app) +
  node(INV, "invoices 토픽", s.inv) +
  node(COM, "offset 커밋", { tag: "offset 0", ...s.com }) +
  (s.dwn ? node(DWN, "다운스트림", s.dwn) : "") +
  (s.db ? node(DB, "외부 DB", s.db) : "") +
  over;

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 150,
  caption,
});
const mv = (path: [number, number][], n: number, cls = "act") =>
  pts(path[0], path[1], n).map(p => dot(p, cls));
const die: N = { cls: "off", tag: "장애" };
const AT = (t: string): N => ({ tag: t });

export const viz: NetViz = {
  title: "offset 커밋 시점이 전달 보장을 정합니다",
  label:
    "처리 전 커밋은 유실, 처리 후 커밋은 중복, 출력과 offset 을 한 트랜잭션으로 묶으면 함께 확정되거나 취소되고 외부 DB 는 트랜잭션 밖인 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const most = [
      ...mv(READ, 3).map(d => draw({ app: { cls: "cmp" } }, d)),
      ...mv(TOCOM, 2).map((d, i) =>
        draw(
          {
            app: { cls: "cmp" },
            com: i === 1 ? { cls: "cmp", tag: "offset 1" } : {},
          },
          d
        )
      ),
      draw(
        {
          app: { ...die, tag: "처리 전 장애" },
          com: { cls: "cmp", tag: "offset 1" },
        },
        "",
        text(590, 142, "유실", "b hot")
      ),
    ];

    const least = [
      ...mv(READ, 2).map(d => draw({ app: { cls: "cmp" } }, d)),
      ...mv(WRITE, 2).map((d, i) =>
        draw({ app: { cls: "cmp" }, inv: { chips: i === 1 ? ["act"] : [] } }, d)
      ),
      draw({ app: { ...die, tag: "커밋 전 장애" }, inv: { chips: ["act"] } }),
      ...mv(READ, 2, "box").map(d =>
        draw({ app: { cls: "cmp", tag: "재시작" }, inv: { chips: ["act"] } }, d)
      ),
      ...mv(WRITE, 2, "box").map((d, i) =>
        draw(
          {
            app: { cls: "cmp" },
            inv: { chips: i === 1 ? ["act", "act"] : ["act"] },
          },
          d
        )
      ),
    ];
    least[least.length - 1] = draw(
      { app: { cls: "cmp" }, inv: { chips: ["act", "act"] } },
      "",
      text(590, 142, "중복", "b hot")
    );

    const wait: N = { chips: ["off"] };
    const exact = [
      ...mv(READ, 2).map(d =>
        draw({ tx: "트랜잭션", app: { cls: "cmp" }, dwn: { cls: "off" } }, d)
      ),
      ...mv(WRITE, 2).map((d, i) =>
        draw(
          {
            tx: "트랜잭션",
            app: { cls: "cmp" },
            inv: i === 1 ? wait : {},
            dwn: { cls: "off" },
          },
          d + mv(TOCOM, 2)[i]
        )
      ),
      draw({
        tx: "트랜잭션 commit",
        app: { cls: "cmp" },
        inv: { chips: ["act"] },
        com: { cls: "cmp", tag: "offset 1" },
        dwn: { cls: "off" },
      }),
      ...mv(TODWN, 2).map((d, i) =>
        draw(
          {
            tx: "트랜잭션 commit",
            app: { cls: "cmp" },
            inv: { chips: ["act"] },
            com: { cls: "cmp", tag: "offset 1" },
            dwn: { cls: i === 1 ? "cmp" : "off" },
          },
          d
        )
      ),
    ];

    const PEND = rect(374, 190, 18, 12, "off", 3);
    const abort = [
      ...mv(READ, 2).map(d =>
        draw(
          { tx: "트랜잭션", app: { cls: "cmp" }, dwn: { cls: "off" }, db: {} },
          d
        )
      ),
      ...mv(WRITE, 2).map((d, i) =>
        draw(
          {
            tx: "트랜잭션",
            app: { cls: "cmp" },
            inv: i === 1 ? wait : {},
            dwn: { cls: "off" },
            db: {},
          },
          d + mv(TODB, 2)[i] + mv(TOCOM, 2)[i],
          i === 1 ? PEND : ""
        )
      ),
      draw(
        {
          tx: "트랜잭션",
          app: { cls: "cmp" },
          inv: wait,
          dwn: { cls: "off" },
          db: { chips: ["act"] },
        },
        "",
        PEND
      ),
      draw(
        {
          tx: "트랜잭션 abort",
          app: { tag: "abort" },
          dwn: { cls: "off" },
          db: { chips: ["act"] },
        },
        "",
        text(590, 142, "취소", "b hot") +
          text(160, 263, "남음", "b hot", "start")
      ),
    ];

    return [
      sc(
        "처리 전에 offset 을 커밋하면, 처리 중 죽은 레코드는 다시 오지 않아 유실됩니다.",
        most
      ),
      sc(
        "처리 후에 커밋하면, 출력을 내고 커밋 전에 죽은 레코드를 다시 받아 같은 출력이 두 번 쌓입니다.",
        least
      ),
      sc(
        "트랜잭션 안에서는 출력과 offset 이 함께 commit 되고, 그 뒤에야 다운스트림 컨슈머에게 보입니다.",
        exact
      ),
      sc(
        "abort 하면 출력과 offset 은 함께 취소되지만, 트랜잭션 밖의 외부 DB 쓰기는 남습니다.",
        abort
      ),
    ];
  },
};
