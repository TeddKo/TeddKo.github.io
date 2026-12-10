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
import { chip, type P } from "./aacvmKit.ts";

const VX = 20;
const MX = 265;
const RX = 510;
const BW = 150;
const BY = 56;
const BH = 160;

type St = {
  dep: number;
  cross: boolean;
  mover: { p: P; label: string; mode: "box" | "act" } | null;
  slot: "A" | "B";
  slotHot: boolean;
  notify: P | null;
  path: boolean;
  screen: boolean;
};

function draw(s: St): string {
  let g =
    text(95, 44, "View", "h") +
    text(340, 44, "ViewModel", "h") +
    text(585, 44, "Model", "h");
  g += rect(VX, BY, BW, BH, s.screen ? "cmp" : "panel", 8);
  g += rect(MX, BY, BW, BH, "panel", 8);
  g += rect(RX, BY, BW, BH, "panel", 8);
  g += chip(
    VX + 25,
    130,
    100,
    30,
    s.screen ? "화면 B" : "화면 A",
    s.screen ? "act" : "box"
  );
  g += chip(
    MX + 25,
    130,
    100,
    30,
    s.slot === "A" ? "선택 상태 A" : "선택 상태 B",
    s.slotHot ? "cmp" : "box"
  );
  g += chip(RX + 25, 130, 100, 30, "Model 타입", "box");
  if (s.dep > 0) {
    g += arrow(VX + BW, 100, lerp(VX + BW, MX, s.dep), 100, "wire ink");
  }
  if (s.cross)
    g +=
      arrow(MX - 6, 202, VX + BW + 6, 202, "wire dash faint") +
      line(212 - 8, 194, 212 + 8, 210, "wire hot") +
      line(212 - 8, 210, 212 + 8, 194, "wire hot");
  if (s.path)
    g += `<polyline points="340,216 340,240 95,240 95,216" fill="none" class="wire dash hot" />`;
  if (s.notify)
    g += `<circle cx="${s.notify[0]}" cy="${s.notify[1]}" r="6" class="act" />`;
  if (s.mover)
    g += chip(
      s.mover.p[0] - 34,
      s.mover.p[1] - 10,
      68,
      20,
      s.mover.label,
      s.mover.mode
    );
  return g;
}

const base: St = {
  dep: 0,
  cross: false,
  mover: null,
  slot: "A",
  slotHot: false,
  notify: null,
  path: false,
  screen: false,
};

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 90,
  caption,
});

const lane = (a: P, b: P, n: number, label: string, mode: "box" | "act") =>
  moveAlong([a, b], n, (x, y) => ({ p: [x, y] as P, label, mode }));

export const viz: NetViz = {
  title: "MVVM 에서 ViewModel 이 맡는 일",
  label:
    "View 에서 ViewModel 로 향하는 의존 화살표와 끊긴 반대 방향, View 의 Command 가 ViewModel 에 닿고, Model 타입이 View 타입으로 바뀌고, 뷰 상태 변경이 변경 알림으로 View 에 전해지는 과정",
  W: 680,
  H: 256,
  scenes(): Scene[] {
    const out: Scene[] = [];
    out.push(
      sc(
        "의존 화살표는 View 에서 ViewModel 로 뻗고, 반대 방향은 끊겨 있습니다.",
        [
          ...tween(8, f => draw({ ...base, dep: f })),
          ...tween(3, f => draw({ ...base, dep: 1, cross: f >= 0.5 })),
          draw({ ...base, dep: 1, cross: true }),
        ]
      )
    );
    out.push(
      sc(
        "View 가 호출할 Command 는 ViewModel 이 받습니다.",
        lane([95, 100], [340, 100], 12, "Command", "act").map(m =>
          draw({ ...base, dep: 1, cross: true, mover: m })
        )
      )
    );
    const A: P = [585, 176];
    const B: P = [340, 176];
    const C: P = [95, 176];
    out.push(
      sc(
        "Model 타입은 ViewModel 의 데이터 변환기를 거쳐 View 가 쓸 수 있는 타입으로 바뀝니다.",
        [
          ...lane(A, B, 8, "Model 타입", "box"),
          ...lane(B, C, 8, "View 타입", "act"),
        ].map(m => draw({ ...base, dep: 1, cross: true, mover: m }))
      )
    );
    const s4: string[] = [];
    lane([95, 100], [340, 100], 7, "Command", "act").forEach(m =>
      s4.push(draw({ ...base, dep: 1, cross: true, mover: m }))
    );
    tween(3, f =>
      s4.push(
        draw({
          ...base,
          dep: 1,
          cross: true,
          slot: f >= 0.5 ? "B" : "A",
          slotHot: true,
        })
      )
    );
    const pathPts: P[] = [
      [340, 216],
      [340, 240],
      [95, 240],
      [95, 216],
    ];
    moveAlong(pathPts, 12, (x, y) => [x, y] as P).forEach((p, i, a) =>
      s4.push(
        draw({
          ...base,
          dep: 1,
          cross: true,
          slot: "B",
          slotHot: true,
          path: true,
          notify: p,
          screen: i === a.length - 1,
        })
      )
    );
    s4.push(
      draw({
        ...base,
        dep: 1,
        cross: true,
        slot: "B",
        slotHot: true,
        path: true,
        screen: true,
      })
    );
    out.push(
      sc(
        "ViewModel 이 뷰 상태를 바꾸면 변경 알림이 View 로 가서 화면이 갱신됩니다.",
        s4
      )
    );
    return out;
  },
};
