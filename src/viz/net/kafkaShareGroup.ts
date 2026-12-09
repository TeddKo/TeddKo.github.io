import {
  circle,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type R = { cls: string; tag?: string };
const RX = (n: number) => 70 + n * 90;
const RC = (n: number) => RX(n) + 38;
const CXs = [120, 300, 480];

const pts = (a: [number, number], b: [number, number], n: number) =>
  moveAlong([a, b], n, (x, y) => [x, y] as [number, number]);
const dot = (p: [number, number], cls = "act") => circle(p[0], p[1], 6, cls);

const RIDX = [0, 1, 2, 3, 4, 5];

function draw(
  recs: R[],
  cons: string[],
  under = "",
  over = "",
  row = ""
): string {
  let g = text(16, 24, "파티션 P0", "h", "start") + under;
  recs.forEach((r, n) => {
    g += rect(RX(n), 50, 76, 34, r.cls, 4);
    g += text(RC(n), 72, "r" + n, "mono b" + (r.cls === "cmp" ? " hot" : ""));
    if (r.tag) g += text(RC(n), 100, r.tag, "sm mut");
  });
  cons.forEach((c, i) => {
    g += rect(CXs[i] - 50, 190, 100, 36, c, 6);
    g += text(
      CXs[i],
      213,
      "C" + (i + 1) + (c === "off" ? " (놂)" : ""),
      "b" + (c === "cmp" ? " hot" : "")
    );
  });
  return g + row + over;
}

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 110,
  caption,
});
const down = (n: number, c: number, u: number, cls = "act") =>
  dot([lerp(RC(n), CXs[c], u), lerp(88, 188, u)], cls);
const plain: R[] = RIDX.map(() => ({ cls: "box" }));
const on = ["cmp", "cmp", "cmp"];

export const viz: NetViz = {
  title:
    "share group 은 같은 파티션을 여러 컨슈머가 레코드 단위로 나눠 처리합니다",
  label:
    "컨슈머 그룹에서는 파티션을 한 명이 독점하지만, share group 에서는 여러 컨슈머가 같은 파티션을 나눠 처리하고 레코드마다 ack 하며, 완료 순서가 어긋나는 과정",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    const group = tween(4, u =>
      draw(
        plain,
        ["cmp", "off", "off"],
        RIDX.map(n => line(RC(n), 88, CXs[0], 188, "wire faint")).join("") +
          RIDX.map(n => down(n, 0, u)).join("")
      )
    );
    const dest = (n: number) => n % 3;
    const share = tween(4, u =>
      draw(
        plain,
        on,
        RIDX.map(n => line(RC(n), 88, CXs[dest(n)], 188, "wire faint")).join(
          ""
        ) + RIDX.map(n => down(n, dest(n), u)).join("")
      )
    );

    const ackRecs = (acked: number[], tag?: string): R[] =>
      RIDX.map(n => ({
        cls: acked.includes(n) ? "cmp" : "box",
        tag: n === 3 ? tag : acked.includes(n) ? "ack" : undefined,
      }));
    const redo = [0, 1, 2, 3, 4, 5].map(i => {
      const r2 = i < 3 ? down(2, 2, (i + 1) / 3) : "";
      const r3 =
        i < 2
          ? down(3, 0, (i + 1) / 2, "bluebox")
          : i < 4
            ? down(3, 0, 1 - (i - 1) / 2)
            : down(3, 1, (i - 3) / 2, "bluebox");
      return draw(
        ackRecs(i >= 3 ? [0, 1, 2] : [0, 1], i === 5 ? "전달 2" : undefined),
        on,
        "",
        r2 + r3
      );
    });

    const lock = (f: number) =>
      text(480, 246, "잠금", "sm mut") +
      rect(430, 252, 100, 8, "panel", 3) +
      rect(430, 252, 100 * f, 8, "bluebox", 3);
    const held = (tag?: string): R[] =>
      RIDX.map(n => ({
        cls: n < 2 ? "cmp" : "box",
        tag: n === 2 ? tag : undefined,
      }));
    const renew = [
      draw(held("처리 중"), on, "", lock(0.8)),
      draw(held("처리 중"), on, "", lock(0.5)),
      draw(held("처리 중"), on, "", lock(0.2)),
      ...pts([480, 188], [RC(2), 88], 2).map(p =>
        draw(held("RENEW"), on, "", lock(0.2) + dot(p, "bluebox"))
      ),
      draw(held("RENEW"), on, "", lock(1)),
    ];

    const done = [1, 0, 2, 4, 3, 5];
    const CON = [0, 1, 2, 0, 1, 2];
    const finish = Array.from({ length: 14 }, (_, k) => {
      let g = "";
      done.forEach((id, j) => {
        const p = Math.min(1, (k - 2 * j) / 3);
        if (p < 0) return;
        const x = lerp(CXs[CON[id]], RC(j), p);
        const y = lerp(237, 270, p);
        g +=
          rect(x - 26, y - 11, 52, 22, "cmp", 4) +
          text(x, y + 4, "r" + id, "mono b sm hot");
      });
      return draw(
        plain,
        on,
        "",
        g,
        text(16, 274, "완료 순서", "sm mut", "start")
      );
    });

    return [
      sc(
        "컨슈머 그룹에서는 파티션의 레코드가 모두 컨슈머 한 명에게만 가고 나머지는 놉니다.",
        group
      ),
      sc(
        "share group 에서는 같은 파티션의 레코드가 컨슈머 세 명에게 나뉩니다.",
        share
      ),
      sc(
        "ack 는 레코드 단위이고, 처리하지 못한 r3 은 다시 전달되어 전달 횟수가 2 가 됩니다.",
        redo
      ),
      sc("처리가 길어지는 레코드는 RENEW ack 로 잠금을 연장합니다.", renew),
      sc(
        "컨슈머마다 처리 속도가 달라 완료 순서가 레코드 순서와 어긋납니다.",
        finish
      ),
    ];
  },
};
