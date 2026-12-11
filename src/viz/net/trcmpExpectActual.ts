import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  tween,
  lerp,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];

const CM = { x: 230, y: 24, w: 220, h: 44 };
const AN = { x: 60, y: 170, w: 200, h: 44 };
const IO = { x: 420, y: 170, w: 200, h: 44 };
const A0: P = [300, 69];
const A1: P = [180, 168];
const I0: P = [380, 69];
const I1: P = [500, 168];

type Split = {
  dots?: { p: P; label: string; side: 1 | -1 }[];
  chips?: [P, P];
  lit?: boolean;
};

const chip = (p: P, w: number, cls: string, label: string, tcls: string) =>
  rect(p[0] - w / 2, p[1] - 9, w, 18, cls, 4) +
  text(p[0], p[1] + 4, label, tcls);

function drawSplit(s: Split): string {
  let g = "";
  g += rect(CM.x, CM.y, CM.w, CM.h, s.lit ? "cmp" : "box", 6);
  g += rect(AN.x, AN.y, AN.w, AN.h, "box", 6);
  g += rect(IO.x, IO.y, IO.w, IO.h, "box", 6);
  g += arrow(A0[0], A0[1], A1[0], A1[1], "wire faint");
  g += arrow(I0[0], I0[1], I1[0], I1[1], "wire faint");
  s.dots?.forEach(d => (g += circle(d.p[0], d.p[1], 6, "act")));
  if (s.chips) {
    g += chip(s.chips[0], 64, "bluebox", "접힘 정보", "sm b inv");
    g += chip(s.chips[1], 44, "off", "null", "sm b");
  }
  s.dots?.forEach(
    d =>
      (g += text(
        d.p[0] + d.side * 10,
        d.p[1] - 8,
        d.label,
        "sm b",
        d.side > 0 ? "start" : "end"
      ))
  );
  g += text(CM.x + CM.w / 2, CM.y + 27, "expect 선언", "sm b");
  g += text(AN.x + AN.w / 2, AN.y + 27, "androidMain · actual", "sm b");
  g += text(IO.x + IO.w / 2, IO.y + 27, "iosMain · actual", "sm b");
  return g;
}

const LX0 = 100;
const LX1 = 500;
const L1 = 96;
const L2 = 176;

type Lane = {
  head: string;
  lane2: string;
  off2?: boolean;
  cache?: "box" | "cmp" | "act";
  draw?: P | null;
  meas?: P | null;
  crash?: boolean;
};

function drawLane(s: Lane): string {
  let g = text(340, 16, s.head, "h");
  g += rect(LX0 - 12, L1 - 16, LX1 - LX0 + 24, 32, "panel", 6);
  g += rect(LX0 - 12, L2 - 16, LX1 - LX0 + 24, 32, s.off2 ? "off" : "panel", 6);
  if (s.cache) {
    g +=
      line(LX1 + 12, L1, 548, 122, "wire faint") +
      line(LX1 + 12, L2, 548, 150, "wire faint");
    g += rect(548, 106, 116, 60, s.cache, 6);
  }
  if (s.draw) g += rect(s.draw[0] - 22, s.draw[1] - 9, 44, 18, "bluebox", 4);
  if (s.meas) g += rect(s.meas[0] - 22, s.meas[1] - 9, 44, 18, "act", 4);
  if (s.draw) g += text(s.draw[0], s.draw[1] + 4, "그리기", "sm b inv");
  if (s.meas) g += text(s.meas[0], s.meas[1] + 4, "측정", "sm b inv");
  g += text(12, L1 + 4, "Main", "sm b", "start");
  g += text(12, L2 + 4, s.lane2, "sm b", "start");
  if (s.cache) {
    g += text(
      606,
      133,
      "텍스트 스타일",
      "sm b" + (s.cache === "act" ? " inv" : "")
    );
    g += text(606, 149, "캐시", "sm b" + (s.cache === "act" ? " inv" : ""));
  }
  if (s.crash)
    g += text(606, 190, "ConcurrentModificationException", "sm b hot");
  if (s.crash) g += text(606, 206, "앱 종료", "sm b hot");
  return g;
}

const scene = (frames: string[], caption: string): Scene => ({
  svg: frames[frames.length - 1],
  steps: frames,
  stepMs: 100,
  caption,
});

export const viz: NetViz = {
  title: "expect 호출이 플랫폼마다 갈라지는 곳",
  label:
    "commonMain 의 expect 호출이 androidMain 과 iosMain 의 actual 로 갈라지고, 측정 디스패처가 iOS 에서는 Main 인 이유",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const A = { label: "Android 빌드", side: -1 as const };
    const I = { label: "iOS 빌드", side: 1 as const };
    const callA = tween(2, t =>
      drawSplit({ dots: [{ p: [300, lerp(4, 22, t)] as P, ...A }] })
    );
    const runA = tween(5, t =>
      drawSplit({
        lit: true,
        dots: [
          { p: [lerp(A0[0], A1[0], t), lerp(A0[1], A1[1], t)] as P, ...A },
        ],
      })
    );
    const callI = tween(2, t =>
      drawSplit({
        lit: true,
        dots: [
          { p: A1, ...A },
          { p: [380, lerp(4, 22, t)] as P, ...I },
        ],
      })
    );
    const runI = tween(5, t =>
      drawSplit({
        lit: true,
        dots: [
          { p: A1, ...A },
          { p: [lerp(I0[0], I1[0], t), lerp(I0[1], I1[1], t)] as P, ...I },
        ],
      })
    );
    const s1 = [...callA, ...runA, ...callI, ...runI];

    const up = tween(7, t =>
      drawSplit({
        lit: true,
        chips: [
          [lerp(A1[0], 300, t), lerp(A1[1] - 12, 82, t)],
          [lerp(I1[0], 380, t), lerp(I1[1] - 12, 82, t)],
        ],
      })
    );
    const s2 = [
      ...up,
      drawSplit({
        lit: true,
        chips: [
          [300, 82],
          [380, 82],
        ],
      }),
    ];

    const lanes = <T>(n: number, f: (d: number, m: number) => T) =>
      tween(n, t =>
        f(lerp(LX0 + 24, LX1 - 24, t), lerp(LX0 + 24, LX1 - 24, t))
      );
    const s3 = lanes(8, (d, m): Lane => ({
      head: "Android",
      lane2: "Default",
      draw: [d, L1],
      meas: [m, L2],
    }));

    const s4 = [
      ...lanes(8, (d, m) =>
        drawLane({
          head: "iOS · 측정을 백그라운드에 두면",
          lane2: "백그라운드",
          cache: "box" as const,
          draw: [d, L1] as P,
          meas: [m, L2] as P,
        })
      ),
      drawLane({
        head: "iOS · 측정을 백그라운드에 두면",
        lane2: "백그라운드",
        cache: "act",
        crash: true,
      }),
    ];

    const w1 = tween(6, t =>
      drawLane({
        head: "iOS · 측정을 Main 에 올리면",
        lane2: "쓰지 않음",
        off2: true,
        cache: "box",
        draw: [lerp(LX0 + 100, LX1 - 24, t), L1],
        meas: [lerp(LX0 + 24, LX0 + 60, t), L1],
      })
    );
    const w2 = tween(6, t =>
      drawLane({
        head: "iOS · 측정을 Main 에 올리면",
        lane2: "쓰지 않음",
        off2: true,
        cache: "cmp",
        meas: [lerp(LX0 + 60, LX1 - 24, t), L1],
      })
    );
    const s5 = [
      ...w1,
      ...w2,
      drawLane({
        head: "iOS · 측정을 Main 에 올리면",
        lane2: "쓰지 않음",
        off2: true,
        cache: "cmp",
      }),
    ];

    const s3f = s3.map(drawLane);
    return [
      scene(
        s1,
        "Android 빌드와 iOS 빌드의 호출이 각자 androidMain 과 iosMain 의 actual 로 이어집니다."
      ),
      scene(
        s2,
        "Android actual 은 접힘 정보를, iOS actual 은 null 을 돌려줍니다."
      ),
      scene(
        s3f,
        "Android 에서는 측정 칩이 Default 줄에서 그리기 칩과 나란히 달립니다."
      ),
      scene(
        s4,
        "iOS 에서 측정 칩을 백그라운드 줄에 두면 그리기 칩과 같은 캐시에 동시에 닿습니다."
      ),
      scene(
        s5,
        "측정 칩이 Main 줄에서 그리기 칩 뒤에 서서 캐시에 하나씩 닿습니다."
      ),
    ];
  },
};
