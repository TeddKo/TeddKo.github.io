import {
  circle,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];
const pt = (x: number, y: number): P => [x, y];
const SL: P = [265, 186];
const SR: P = [415, 186];

type Obj = { p: P; name: string; cls?: string };
type F = {
  l?: Obj;
  r?: Obj;
  dot?: P;
  tray?: [string, number][];
  chip?: [number, number, string, number];
  old?: boolean;
};

const obj = (o: Obj) =>
  rect(o.p[0] - 50, o.p[1] - 15, 100, 30, o.cls ?? "box") +
  text(
    o.p[0],
    o.p[1] + 4,
    o.name,
    o.cls === "bluebox" ? "b inv" : o.cls === "off" ? "b mut" : "b"
  );
const slot = (p: P, s: string) =>
  rect(p[0] - 50, p[1] - 15, 100, 30, "soft") +
  text(p[0], p[1] + 4, s, "sm mut");
const chipAt = (x: number, y: number, s: string, w: number) =>
  rect(x - w / 2, y - 10, w, 20, "bluebox", 5) +
  text(x, y + 4, s, "sm mono inv");

function frame(f: F): string {
  let g =
    rect(190, 120, 300, 92, "panel") + text(204, 138, "Service", "h", "start");
  const at = (o: Obj | undefined, p: P) =>
    !!o && Math.abs(o.p[0] - p[0]) < 1 && Math.abs(o.p[1] - p[1]) < 1;
  g +=
    (at(f.l, SL) ? "" : slot(SL, "Logger")) +
    (at(f.r, SR) ? "" : slot(SR, "Cache"));
  g +=
    rect(250, 228, 180, 32, "panel") +
    text(262, 248, "출력", "sm mut", "start");
  (f.tray ?? []).forEach(
    ([s, x]) => (g += chipAt(x, 244, s, s.length > 2 ? 56 : 28))
  );
  if (f.old)
    g +=
      rect(190, 8, 300, 92, "panel") +
      text(204, 26, "Service", "h mut", "start") +
      obj({ p: [265, 68], name: LG, cls: "off" }) +
      obj({ p: [415, 68], name: MC, cls: "off" }) +
      text(476, 138, "가짜 구현(예시)", "sm mut", "end");
  else g += rect(295, 18, 90, 24, "soft") + text(340, 34, "호출", "sm");
  if (f.dot) g += circle(f.dot[0], f.dot[1], 6, "act");
  if (f.l) g += obj(f.l);
  if (f.r) g += obj(f.r);
  if (f.chip) g += chipAt(f.chip[0], f.chip[1], f.chip[2], f.chip[3]);
  return g;
}

const LG = "ConsoleLogger";
const MC = "MapCache";

export const viz: NetViz = {
  title: "by 위임으로 두 인터페이스 기능을 조합하기",
  label:
    "Service 가 Logger 와 Cache 객체를 생성자로 받아 log 와 get 호출을 각 객체에 넘기고 새 Service 에 가짜 구현을 넘기는 과정",
  W: 680,
  H: 268,
  scenes(): Scene[] {
    const l0 = moveAlong([[70, 186], SL], 8, pt);
    const r0 = moveAlong([[610, 186], SR], 8, pt);
    const s1 = l0.map((a, i) =>
      frame({ l: { p: a, name: LG }, r: { p: r0[i], name: MC } })
    );

    const dl = moveAlong(
      [
        [340, 42],
        [340, 134],
        [265, 171],
      ],
      6,
      pt
    );
    const cl = moveAlong(
      [
        [265, 201],
        [330, 222],
        [340, 244],
      ],
      6,
      pt
    );
    const idle = { l: { p: SL, name: LG }, r: { p: SR, name: MC } };
    const act = (c: "l" | "r") => ({
      ...idle,
      [c]: { ...idle[c], cls: "cmp" },
    });
    const s2 = [
      ...dl.map(p => frame({ ...idle, dot: p })),
      frame(act("l")),
      ...cl.map(p => frame({ ...act("l"), chip: [p[0], p[1], "log: x", 52] })),
    ];
    const dr = moveAlong(
      [
        [340, 42],
        [340, 134],
        [415, 171],
      ],
      6,
      pt
    );
    const cr = moveAlong(
      [
        [415, 201],
        [415, 222],
        [400, 244],
      ],
      6,
      pt
    );
    const old: [string, number][] = [["log: x", 340]];
    const s3 = [
      ...dr.map(p => frame({ ...idle, dot: p, tray: old })),
      frame({ ...act("r"), tray: old }),
      ...cr.map(p =>
        frame({ ...act("r"), tray: old, chip: [p[0], p[1], "1", 28] })
      ),
    ];

    const s4 = l0.map((a, i) =>
      frame({
        old: true,
        l: { p: a, name: LG },
        r: { p: r0[i], name: "FakeCache", cls: "bluebox" },
      })
    );

    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 115,
      caption,
    });
    return [
      sc(
        s1,
        "ConsoleLogger 와 MapCache 가 생성자로 들어와 Logger 와 Cache 자리에 끼워집니다."
      ),
      sc(s2, 'log("x") 호출이 ConsoleLogger 로 넘어가 log: x 가 출력됩니다.'),
      sc(s3, 'get("a") 호출이 MapCache 로 넘어가 1 이 출력됩니다.'),
      sc(
        s4,
        "새 Service 가 만들어져 ConsoleLogger 와 FakeCache 가 생성자로 들어오고 기존 Service 는 흐려집니다."
      ),
    ];
  },
};
