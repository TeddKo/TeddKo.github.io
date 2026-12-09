import {
  circle,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type N = { cls?: string; recs?: number; tag?: string };
type Box = [number, number, number, number];
const P: Box = [30, 90, 110, 70];
const L: Box = [290, 90, 110, 70];
const F1: Box = [520, 40, 110, 60];
const F2: Box = [520, 170, 110, 60];
const SEND: [number, number][] = [
  [142, 125],
  [288, 125],
];
const ACK: [number, number][] = [
  [288, 145],
  [142, 145],
];
const R1: [number, number][] = [
  [402, 110],
  [518, 70],
];
const R2: [number, number][] = [
  [402, 140],
  [518, 200],
];

const pts = (a: [number, number], b: [number, number], n: number) =>
  moveAlong([a, b], n, (x, y) => [x, y] as [number, number]);
const dot = (p: [number, number], cls = "act") => circle(p[0], p[1], 6, cls);

const node = ([x, y, w, h]: Box, label: string, n: N = {}) => {
  let g =
    rect(x, y, w, h, n.cls ?? "box", 6) +
    text(x + w / 2, y + 20, label, "b" + (n.cls === "cmp" ? " hot" : ""));
  for (let i = 0; i < (n.recs ?? 0); i++)
    g += rect(x + 12 + i * 20, y + h - 26, 16, 14, "act", 3);
  return g + (n.tag ? text(x + w / 2, y + h + 16, n.tag, "sm mut") : "");
};

type S = { p?: N; l?: N; f1?: N; f2?: N };
const draw = (head: string, s: S, under = "", over = "") =>
  text(16, 24, head, "h", "start") +
  line(142, 125, 288, 125, "wire faint") +
  line(402, 110, 518, 70, "wire faint") +
  line(402, 140, 518, 200, "wire faint") +
  under +
  node(P, "프로듀서", s.p) +
  node(L, "leader", s.l) +
  node(F1, "follower 1", s.f1) +
  node(F2, "follower 2", s.f2) +
  over;

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 110,
  caption,
});
const done: N = { cls: "cmp", tag: "성공" };

export const viz: NetViz = {
  title: "acks 는 누가 받아야 성공으로 칠지를 정합니다",
  label:
    "프로듀서의 acks 0, 1, all 에서 성공 응답 시점과 leader 장애 시 유실, 시퀀스 번호로 중복을 거르는 과정, 배치가 차서 한 번에 전송되는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const ack0 = pts(SEND[0], SEND[1], 4).map((p, i) =>
      draw(
        "acks=0",
        { p: done, l: i === 3 ? { cls: "cmp", recs: 1 } : {} },
        dot(p)
      )
    );

    const lead1: N = { cls: "cmp", recs: 1 };
    const ack1 = [
      ...pts(SEND[0], SEND[1], 3).map((p, i) =>
        draw("acks=1", { l: i === 2 ? lead1 : {} }, dot(p))
      ),
      ...pts(ACK[0], ACK[1], 3).map((p, i) =>
        draw("acks=1", { l: lead1, p: i === 2 ? done : {} }, dot(p, "bluebox"))
      ),
      draw("acks=1", { p: done, l: { cls: "off", recs: 1, tag: "장애" } }),
      draw(
        "acks=1",
        { p: done, l: { cls: "off", tag: "장애" } },
        "",
        text(345, 76, "유실", "b hot")
      ),
    ];

    const all = [
      ...pts(SEND[0], SEND[1], 3).map((p, i) =>
        draw("acks=all", { l: i === 2 ? lead1 : {} }, dot(p))
      ),
      ...pts(R1[0], R1[1], 3).map((p, i) => {
        const q = pts(R2[0], R2[1], 3)[i];
        const f = i === 2 ? { cls: "cmp", recs: 1 } : {};
        return draw("acks=all", { l: lead1, f1: f, f2: f }, dot(p) + dot(q));
      }),
      ...pts(ACK[0], ACK[1], 3).map((p, i) =>
        draw(
          "acks=all",
          {
            l: lead1,
            f1: { cls: "cmp", recs: 1 },
            f2: { cls: "cmp", recs: 1 },
            p: i === 2 ? done : {},
          },
          dot(p, "bluebox")
        )
      ),
    ];

    const RETRY: [number, number][] = [
      [142, 105],
      [288, 105],
    ];
    const seq = { cls: "cmp", recs: 1, tag: "seq 5 기록" };
    const H = "enable.idempotence=true";
    const lost: [number, number] = [215, 145];
    const idem = [
      ...pts(SEND[0], SEND[1], 3).map((p, i) =>
        draw(H, { p: { tag: "seq 5" }, l: i === 2 ? seq : {} }, dot(p))
      ),
      ...pts(ACK[0], lost, 2).map(p =>
        draw(H, { p: { tag: "seq 5" }, l: seq }, dot(p, "bluebox"))
      ),
      draw(
        H,
        { p: { tag: "seq 5" }, l: seq },
        "",
        text(215, 150, "×", "b hot")
      ),
      ...pts(RETRY[0], RETRY[1], 3).map(p =>
        draw(H, { p: { tag: "재시도 seq 5" }, l: seq }, dot(p))
      ),
      draw(
        H,
        { p: { tag: "재시도 seq 5" }, l: { ...seq, tag: "중복 버림" } },
        "",
        text(215, 97, "중복", "sm hot")
      ),
      ...pts(ACK[0], ACK[1], 3).map((p, i) =>
        draw(
          H,
          {
            p: i === 2 ? { cls: "cmp", tag: "성공" } : { tag: "재시도 seq 5" },
            l: { ...seq, tag: "중복 버림" },
          },
          dot(p, "bluebox")
        )
      ),
    ];

    const bars = (a: number, b: number) =>
      text(30, 190, "batch.size", "sm mut", "start") +
      rect(30, 196, 110, 10, "panel", 3) +
      (a > 0 ? rect(30, 196, 110 * a, 10, "bluebox", 3) : "") +
      text(30, 224, "linger.ms", "sm mut", "start") +
      rect(30, 230, 110, 10, "panel", 3) +
      (b > 0 ? rect(30, 230, 110 * b, 10, "bluebox", 3) : "");
    const batch = [
      ...[1, 2, 3, 4].map(i =>
        draw("batch", { p: { cls: "cmp", recs: i } }, "", bars(i / 4, 0.2 * i))
      ),
      ...pts(SEND[0], [266, 125], 3).map((p, i) =>
        draw(
          "batch",
          { l: i === 2 ? { cls: "cmp", recs: 4 } : {} },
          rect(p[0] - 22, p[1] - 7, 44, 14, "act", 3),
          bars(0, 0)
        )
      ),
    ];

    return [
      sc(
        "acks=0 은 보내자마자 성공으로 치고, 레코드는 뒤따라 leader 에 닿을 수도 있습니다.",
        ack0
      ),
      sc(
        "acks=1 은 leader 에 쓰면 성공 응답을 주지만, follower 로 복제되기 전에 leader 가 죽으면 레코드가 사라집니다.",
        ack1
      ),
      sc(
        "acks=all 은 follower 까지 복제된 뒤에야 성공 응답이 돌아옵니다.",
        all
      ),
      sc(
        "응답이 유실돼 재시도로 같은 시퀀스 번호가 다시 와도 leader 는 한 번만 기록하고 성공 응답을 줍니다.",
        idem
      ),
      sc(
        "레코드가 배치에 쌓이다가 한도에 닿으면 leader 로 한 번에 전송됩니다.",
        batch
      ),
    ];
  },
};
