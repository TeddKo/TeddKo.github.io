import {
  arrow,
  circle,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip } from "./aacvmKit.ts";

type Row = {
  alive: boolean;
  chipK: number;
  dotK: number;
  fill: number;
  cleared: boolean;
};

const OWNERS = [
  "Activity",
  "NavBackStackEntry A",
  "NavBackStackEntry B",
  "Compose 스코프",
];
const EVENTS = ["destroy", "pop", "pop", "이탈"];
const Y = [34, 92, 140, 188];
const BAR = 160;

function drawRow(r: Row, i: number): string {
  const y = Y[i];
  const ox = i === 0 ? 24 : 44;
  const name = OWNERS[i];
  let g = rect(ox, y, 170, 44, r.alive ? "cmp" : "off", 8);
  g += text(ox + 85, y + 16, name, r.alive ? "b sm" : "mut sm");
  g += arrow(ox + 170, y + 30, ox + 200, y + 30, "wire");
  g += chip(
    ox + 200,
    y + 12,
    96,
    30,
    r.cleared ? "onCleared()" : "ViewModel",
    r.cleared ? "off" : "act"
  );
  g += text(ox + 320, y + 16, "viewModelScope 작업", "sm mut", "start");
  g += rect(ox + 320, y + 24, BAR, 12, "panel", 3);
  if (r.fill > 1)
    g += rect(
      ox + 320,
      y + 24,
      Math.min(BAR, r.fill),
      12,
      r.cleared ? "off" : "bluebox",
      3
    );
  if (r.cleared) g += text(ox + 330 + BAR, y + 34, "취소", "sm b hot", "start");
  if (r.chipK > 0 && r.dotK === 0)
    g += chip(
      lerp(ox - 30, ox + 57, r.chipK),
      y + 24,
      56,
      18,
      EVENTS[i],
      "box"
    );
  if (r.dotK > 0)
    g += circle(lerp(ox + 85, ox + 248, r.dotK), y + 30, 5, "act");
  return g;
}

/** 소유자가 사라질 때 그 소유자와 그 안에 든 소유자의 ViewModel 이 비워진다. 0 번(Activity)이 사라지면 안에 든 것이 모두 비워진다. */
export function survivors(gone: number[]): boolean[] {
  return OWNERS.map((_, i) => !(gone.includes(0) || gone.includes(i)));
}

export const viz: NetViz = {
  title: "ViewModel 은 소유자가 사라질 때 비워집니다",
  label:
    "Activity 안의 NavBackStackEntry 와 Compose 스코프가 각자 ViewModel 을 갖고, 소유자가 사라질 때 그 소유자의 ViewModel 만 onCleared 되고 Activity 가 destroy 되면 남은 것이 모두 비워지는 과정",
  W: 680,
  H: 256,
  scenes(): Scene[] {
    const rows: Row[] = OWNERS.map(() => ({
      alive: true,
      chipK: 0,
      dotK: 0,
      fill: 0,
      cleared: false,
    }));
    const gone: number[] = [];
    const snap = () =>
      rect(8, 26, 664, 218, survivors(gone)[0] ? "soft" : "off", 10) +
      rows.map((r, i) => drawRow(r, i)).join("");
    const tick = (inc: number) =>
      rows.forEach(r => {
        if (!r.cleared) r.fill += inc;
      });
    const sc = (caption: string, steps: string[]): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 110,
      caption,
    });
    const play = (idx: number, caption: string): Scene => {
      const before = survivors(gone);
      gone.push(idx);
      const after = survivors(gone);
      const hit = rows.map((_, i) => i).filter(i => before[i] && !after[i]);
      const steps: string[] = [];
      tween(5, f => {
        rows[idx].chipK = f;
        tick(3);
        steps.push(snap());
      });
      rows[idx].chipK = 0;
      hit.forEach(i => (rows[i].alive = false));
      tween(6, f => {
        hit.forEach(i => (rows[i].dotK = f));
        tick(3);
        steps.push(snap());
      });
      hit.forEach(i => {
        rows[i].dotK = 0;
        rows[i].cleared = true;
      });
      tween(3, () => {
        tick(3);
        steps.push(snap());
      });
      return sc(caption, steps);
    };
    return [
      sc(
        "Activity 안의 엔트리 두 개와 Compose 스코프가 각자 ViewModel 을 갖고, viewModelScope 작업이 진행 중입니다.",
        tween(10, () => {
          tick(5);
          return snap();
        })
      ),
      play(
        3,
        "Compose 에서 스코프를 따로 잡았다면 컴포저블이 컴포지션을 떠날 때 비워집니다."
      ),
      play(
        1,
        "NavBackStackEntry 는 백 스택에서 pop 될 때 비워지고, 다른 엔트리는 그대로 진행됩니다."
      ),
      play(
        0,
        "Activity 가 종료되어 destroy 되면 ViewModelStore 가 비워지고 남은 ViewModel 도 onCleared() 와 함께 작업이 취소됩니다."
      ),
    ];
  },
};
