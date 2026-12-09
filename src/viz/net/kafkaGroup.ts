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

export const PARTITIONS = 3;
export const idleConsumers = (consumers: number, partitions: number) =>
  Math.max(0, consumers - partitions);

const PY = [50, 125, 200];
const CY = [10, 62, 114, 166, 218];
const PX = 230;
const CX = 500;

const pts = (a: [number, number], b: [number, number], n: number) =>
  moveAlong([a, b], n, (x, y) => [x, y] as [number, number]);
const dot = (p: [number, number], cls = "act") => circle(p[0], p[1], 6, cls);

type C = { cls: string; tag?: string; to?: number };
const live = (to: number): C => ({ cls: "cmp", to });
const idle: C = { cls: "off", tag: "(놂)" };
const three = [live(0), live(1), live(2)];
const five = [...three, idle, idle];

const wire = (p: number, c: number): [number, number][] => [
  [PX + 82, PY[p] + 22],
  [CX - 2, CY[c] + 17],
];

function draw(cons: C[], flowAt = -1, extra = "", over = ""): string {
  let g = "";
  const n = 4;
  cons.forEach((c, i) => {
    if (c.to === undefined) return;
    const [a, b] = wire(c.to, i);
    g += line(a[0], a[1], b[0], b[1], "wire faint");
    if (flowAt >= 0)
      for (const o of [0, 0.5]) {
        const u = ((flowAt + 1) / n + o) % 1 || 1;
        g += dot([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]);
      }
  });
  g += extra;
  PY.forEach((y, i) => {
    g += rect(PX, y, 80, 44, "box", 6) + text(PX + 40, y + 27, "P" + i, "b");
  });
  cons.forEach((c, i) => {
    g += rect(CX, CY[i], 110, 34, c.cls, 6);
    g += text(
      CX + 55,
      CY[i] + 22,
      "C" + (i + 1) + (c.tag ? " " + c.tag : ""),
      "b" + (c.cls === "cmp" ? " hot" : "")
    );
  });
  return g + text(555, 272, "group billing", "b hot") + over;
}

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 110,
  caption,
});
const flows = (cons: C[], extra = "", over = "") =>
  [0, 1, 2, 3].map(i => draw(cons, i, extra, over));

const stop: C = { cls: "box", tag: "멈춤" };
const dead: C = { cls: "off", tag: "장애" };

export const viz: NetViz = {
  title: "컨슈머 그룹은 파티션을 나눠 맡고, 리밸런싱으로 다시 나눕니다",
  label:
    "같은 group.id 의 컨슈머가 파티션을 하나씩 맡고, 컨슈머가 파티션보다 많으면 노는 것과, 컨슈머 장애 때 classic, cooperative, KIP-848 리밸런싱이 어떻게 다른지 보여 주는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const search = (flowAt: number) => {
      let g =
        rect(30, 100, 110, 50, "box", 6) + text(85, 130, "group search", "b");
      for (let p = 0; p < 3; p++) {
        const a: [number, number] = [PX - 2, PY[p] + 22];
        const b: [number, number] = [142, 128];
        g = line(a[0], a[1], b[0], b[1], "wire faint") + g;
        if (flowAt >= 0) {
          const u = (flowAt + 1) / 4;
          g += dot([lerp(a[0], b[0], u), lerp(a[1], b[1], u)], "bluebox");
        }
      }
      return g;
    };
    const other = [0, 1, 2, 3].map(i => draw(five, i, "", "") + search(i));

    const CO: [number, number] = [402, 226];
    const coord = (hb: number, as?: [number, number]) =>
      rect(352, 226, 100, 40, "box", 6) +
      text(402, 251, "코디네이터", "b sm") +
      (hb >= 0
        ? [0, 1]
            .map(k =>
              dot(
                [
                  lerp(CX, CO[0], (hb + 1) / 2),
                  lerp(CY[k] + 17, CO[1], (hb + 1) / 2),
                ],
                "bluebox"
              )
            )
            .join("")
        : "") +
      (as ? dot(as, "act") : "");
    const hd = (s: string) => text(16, 24, s, "h", "start");

    const rebalance = [
      draw(
        [three[0], three[1], dead, idle, idle],
        0,
        hd("classic · eager 할당")
      ),
      draw([stop, stop, dead, idle, idle], -1, hd("classic · eager 할당")),
      draw([stop, stop, dead, idle, idle], -1, hd("classic · eager 할당")),
      draw(
        [stop, stop, dead, { cls: "box", tag: "멈춤", to: 2 }, idle],
        -1,
        hd("classic · eager 할당")
      ),
      ...[0, 1].map(i =>
        draw(
          [live(0), live(1), dead, live(2), idle],
          i * 2,
          hd("classic · eager 할당")
        )
      ),
    ];
    const H2 = hd("classic · CooperativeSticky");
    const coop = [
      draw([three[0], three[1], dead, idle, idle], 0, H2),
      draw([three[0], three[1], dead, idle, idle], 1, H2),
      ...[0, 1, 2].map(i =>
        draw([live(0), live(1), dead, live(2), idle], i + 1, H2)
      ),
      draw([live(0), live(1), dead, live(2), idle], 3, H2),
    ];
    const H3 = hd("KIP-848 컨슈머 프로토콜");
    const kip = [
      draw([three[0], three[1], dead, idle, idle], 0, H3 + coord(-1)),
      ...[0, 1].map(i =>
        draw([three[0], three[1], dead, idle, idle], i + 1, H3 + coord(i))
      ),
      ...pts(CO, [CX - 2, CY[3] + 17], 3).map((p, i) =>
        draw(
          [live(0), live(1), dead, i === 2 ? live(2) : idle, idle],
          i + 1,
          H3 + coord(-1, p)
        )
      ),
    ];

    return [
      sc("P0~P2 의 레코드가 C1~C3 로 하나씩 흐릅니다.", flows(three)),
      sc(
        "컨슈머가 5명이면 파티션 " +
          PARTITIONS +
          "개를 넘는 " +
          idleConsumers(5, PARTITIONS) +
          "명은 레코드를 받지 못하고 놉니다.",
        flows(
          five,
          text(
            CX - 12,
            245,
            "놀고 있음 " + idleConsumers(5, PARTITIONS),
            "sm hot",
            "end"
          )
        )
      ),
      sc("다른 그룹의 컨슈머는 같은 레코드를 독립적으로 따로 읽습니다.", other),
      sc(
        "eager 할당은 컨슈머 하나가 죽으면 그룹 전체가 멈춘 채 파티션을 다시 나눕니다.",
        rebalance
      ),
      sc(
        "같은 classic 프로토콜이라도 CooperativeSticky 는 죽은 컨슈머의 P2 만 새 컨슈머에게 넘기고 나머지는 계속 읽습니다.",
        coop
      ),
      sc(
        "KIP-848 은 코디네이터가 하트비트를 받으며 P2 의 새 주인을 정해 줍니다.",
        kip
      ),
    ];
  },
};
