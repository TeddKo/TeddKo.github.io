import { circle, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { along, chip, scene, solid } from "./k8sKit.ts";

export const DESIRED = 3;
/** 양수면 Pod 를 만들고 음수면 지운다. 조정 루프가 메우는 차이. */
export const diff = (desired: number, observed: number) => desired - observed;

/** Pod 슬롯 하나: 크기 s(0~1), 죽은 상태, 수동 생성 여부. */
type Slot = { s: number; dead?: boolean; manual?: boolean };
const SX = [40, 190, 340, 490];
const SY = 124;
const slotMid = (i: number): [number, number] => [SX[i] + 55, SY + 28];
const CTRL: [number, number] = [320, 38];
const MAN: [number, number] = [602, 38];

function draw(slots: Slot[], under = "", hotCtrl = false): string {
  const observed = slots.filter(p => p.s >= 0.99 && !p.dead).length;
  const mismatch = observed !== DESIRED;
  let g =
    rect(16, 96, 648, 112, "panel", 8) +
    text(26, 112, "Pod", "h", "start") +
    under;
  g +=
    solid(16, 20, 170, 36, "box") +
    text(101, 43, "Deployment 복제본 " + DESIRED, "b") +
    solid(250, 20, 140, 36, hotCtrl ? "cmp" : "box") +
    text(320, 43, "컨트롤러", "b" + (hotCtrl ? " hot" : "")) +
    solid(530, 20, 134, 36, "box") +
    text(597, 43, "kubectl 수동", "b");
  g += text(
    26,
    82,
    "원하는 " + DESIRED + " · 관측 " + observed,
    "b" + (mismatch ? " hot" : ""),
    "start"
  );
  slots.forEach((p, i) => {
    if (p.s <= 0.02) return;
    const h = 56 * p.s;
    const y = SY + (56 - h) / 2;
    g += solid(
      SX[i],
      y,
      110,
      h,
      p.dead ? "off" : p.manual ? "cmp" : p.s < 1 ? "cmp" : "box",
      6
    );
    if (p.s > 0.6)
      g +=
        text(
          SX[i] + 55,
          SY + 25,
          "Pod " + (i + 1),
          "b" + (p.manual ? " hot" : "")
        ) +
        text(
          SX[i] + 55,
          SY + 43,
          p.dead ? "죽음" : p.manual ? "수동" : "Running",
          "sm mut"
        );
  });
  return g;
}

const ok: Slot = { s: 1 };
const gone: Slot = { s: 0 };

export const viz: NetViz = {
  title: "선언한 값이 항상 이기는 조정 루프",
  label:
    "복제본 3개로 선언한 Deployment 에서 Pod 하나가 죽으면 컨트롤러가 하나를 새로 만들고, 수동으로 Pod 를 더 만들면 하나를 지우는 조정 루프",
  W: 680,
  H: 222,
  scenes(): Scene[] {
    const three = [ok, ok, ok, gone];
    const patrol: [number, number][] = [
      CTRL,
      slotMid(0),
      slotMid(1),
      slotMid(2),
    ];
    const s1 = tween(12, t => {
      const [x, y] = along(patrol, t);
      return draw(three, circle(x, y, 5, "act"), true);
    });
    const s2 = tween(5, t =>
      draw([ok, { s: 1 - 0.8 * t, dead: t > 0.5 }, ok, gone])
    );
    const dead: Slot[] = [ok, { s: 0.2, dead: true }, ok, gone];
    const s3 = [
      ...tween(5, t => {
        const [x, y] = along([CTRL, slotMid(1)], t);
        return draw(dead, chip(x, y, "차이 " + diff(DESIRED, 2)), true);
      }),
      ...tween(4, t => draw([ok, { s: 0.2 + 0.8 * t }, ok, gone])),
    ];
    const s4 = [
      ...tween(5, t => {
        const [x, y] = along([MAN, slotMid(3)], t);
        return draw(three, chip(x, y, "Pod 추가", "mut"));
      }),
      ...tween(3, t => draw([ok, ok, ok, { s: t, manual: true }])),
    ];
    const four: Slot[] = [ok, ok, ok, { s: 1, manual: true }];
    const s5 = [
      ...tween(5, t => {
        const [x, y] = along([CTRL, slotMid(3)], t);
        return draw(four, chip(x, y, "차이 " + diff(DESIRED, 4)), true);
      }),
      ...tween(4, t => draw([ok, ok, ok, { s: 1 - t, manual: true }])),
    ];
    return [
      scene(s1, "컨트롤러가 Pod 를 계속 관측해 선언한 3 과 비교합니다.", 110),
      scene(s2, "Pod 하나가 죽자 관측값이 2 로 떨어집니다.", 110),
      scene(s3, "차이만큼 컨트롤러가 Pod 를 새로 만들어 3 이 됩니다.", 110),
      scene(s4, "사람이 Pod 를 하나 더 만들면 관측값이 4 가 됩니다.", 110),
      scene(s5, "4 가 되는 순간 컨트롤러가 하나를 지워 3 으로 맞춥니다.", 110),
    ];
  },
};
