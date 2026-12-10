import { rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { along, chip, scene, solid } from "./k8sKit.ts";

export const REPLICAS = 2;
export const MAX_SURGE = 1;
export const MAX_UNAVAILABLE = 0;

/** v1 과 v2 ReplicaSet 의 ready 와 not-ready Pod 수. */
export type Step = { v1: number; v2: number; v2n: number };
export const STEPS: Step[] = [
  { v1: 2, v2: 0, v2n: 0 },
  { v1: 2, v2: 0, v2n: 1 },
  { v1: 1, v2: 1, v2n: 0 },
  { v1: 1, v2: 1, v2n: 1 },
  { v1: 0, v2: 2, v2n: 0 },
];
/** 롤링 업데이트 한도 안인지: 가용 Pod 는 복제본 - maxUnavailable 이상, 전체는 복제본 + maxSurge 이하. */
export const withinLimits = (s: Step) =>
  s.v1 + s.v2 >= REPLICAS - MAX_UNAVAILABLE &&
  s.v1 + s.v2 + s.v2n <= REPLICAS + MAX_SURGE;

/** Pod 한 칸: 크기 s(0~1), 준비 진행도 p(1 이면 ready). */
type Pod = { s: number; p: number };
const R: Pod = { s: 1, p: 1 };
const NO: Pod = { s: 0, p: 0 };
type Frame = { v1: Pod[]; v2: Pod[]; tpl: string; under?: string };

const Y1 = 56;
const Y2 = 124;
const px = (i: number) => 190 + i * 110;

function row(y: number, name: string, pods: Pod[], cls: string) {
  let g = text(16, y + 28, name, "b", "start");
  pods.forEach((p, i) => {
    if (p.s <= 0.02) return;
    const h = 44 * p.s;
    const yy = y + (44 - h) / 2;
    const ready = p.p >= 1;
    g += solid(px(i), yy, 96, h, ready ? cls : "off", 6);
    if (p.s > 0.6) {
      g += text(
        px(i) + 48,
        y + 21,
        ready ? "ready" : "기동 중",
        "sm" + (ready ? "" : " mut")
      );
      if (!ready)
        g +=
          rect(px(i) + 12, y + 29, 72, 6, "panel", 3) +
          rect(px(i) + 12, y + 29, 72 * p.p, 6, "act", 3);
    }
  });
  return g;
}

function draw(f: Frame): string {
  const all = [...f.v1, ...f.v2];
  const total = all.filter(p => p.s > 0.5).length;
  const avail = all.filter(p => p.s > 0.5 && p.p >= 1).length;
  return (
    text(
      16,
      22,
      "복제본 " +
        REPLICAS +
        " · maxSurge " +
        MAX_SURGE +
        " · maxUnavailable " +
        MAX_UNAVAILABLE,
      "h",
      "start"
    ) +
    (f.under ?? "") +
    solid(560, 8, 104, 22, "box") +
    text(612, 24, f.tpl, "b hot") +
    row(Y1, "ReplicaSet v1", f.v1, "box") +
    row(
      Y2,
      f.tpl === "템플릿 v2" || f.v2.some(p => p.s > 0.02)
        ? "ReplicaSet v2"
        : "",
      f.v2,
      "cmp"
    ) +
    text(
      190,
      206,
      "가용 " + avail,
      "b" + (avail < REPLICAS ? " hot" : ""),
      "start"
    ) +
    text(
      300,
      206,
      "전체 " + total,
      "b" + (total > REPLICAS ? " hot" : ""),
      "start"
    ) +
    text(410, 206, "상한 " + (REPLICAS + MAX_SURGE), "sm mut", "start")
  );
}

const grow = (n: number, f: (p: Pod) => Frame) =>
  tween(n, t =>
    draw(f({ s: Math.min(1, t * 2), p: Math.max(0, (t - 0.3) / 0.7) }))
  );
const shrink = (n: number, f: (p: Pod) => Frame) =>
  tween(n, t => draw(f({ s: 1 - t, p: 1 })));

export const viz: NetViz = {
  title: "Deployment 롤링 업데이트와 롤백",
  label:
    "Deployment 의 Pod 템플릿을 바꾸면 새 ReplicaSet 이 생기고, 새 Pod 가 ready 가 된 뒤 이전 Pod 를 하나씩 내려 교체하며, rollout undo 로 이전 ReplicaSet 으로 되돌리는 과정",
  W: 680,
  H: 222,
  scenes(): Scene[] {
    const f = (
      v1: Pod[],
      v2: Pod[],
      tpl = "템플릿 v2",
      under?: string
    ): Frame => ({ v1, v2, tpl, under });
    const s1 = tween(6, t => {
      const [x, y] = along(
        [
          [612, 30],
          [612, 70],
          [330, 146],
        ],
        t
      );
      return draw(
        f([R, R], [NO, NO], "템플릿 v1", t < 1 ? chip(x, y, "템플릿 v2") : "")
      );
    });
    s1.push(draw(f([R, R], [NO, NO], "템플릿 v2")));
    const s2 = grow(8, p => f([R, R], [p, NO]));
    const s3 = shrink(5, p => f([R, p], [R, NO]));
    const s4 = [
      ...grow(7, p => f([R, NO], [R, p])),
      ...shrink(5, p => f([p, NO], [R, R])),
    ];
    const s5 = [
      ...tween(5, t => {
        const [x, y] = along(
          [
            [612, 30],
            [612, 70],
            [330, 80],
          ],
          t
        );
        return draw(
          f([NO, NO], [R, R], "템플릿 v2", chip(x, y, "rollout undo", "blue"))
        );
      }),
      ...grow(6, p => f([p, NO], [R, R], "템플릿 v1")),
      ...shrink(4, p => f([R, NO], [R, p], "템플릿 v1")),
      ...grow(5, p => f([R, p], [R, NO], "템플릿 v1")),
      ...shrink(4, p => f([R, R], [p, NO], "템플릿 v1")),
    ];
    return [
      scene(s1, "Pod 템플릿을 v2 로 바꾸면 새 ReplicaSet 이 생깁니다.", 100),
      scene(s2, "maxSurge 1 만큼 새 Pod 가 먼저 뜨고 ready 가 됩니다.", 100),
      scene(
        s3,
        "ready 가 된 뒤에야 v1 Pod 하나를 내려 가용 2 를 지킵니다.",
        100
      ),
      scene(s4, "같은 순서로 한 대씩 바꿔 v2 Pod 2개가 됩니다.", 100),
      scene(
        s5,
        "rollout undo 는 이전 ReplicaSet 으로 같은 방식으로 되돌립니다.",
        100
      ),
    ];
  },
};
