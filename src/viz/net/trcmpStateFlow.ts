import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type P = [number, number];
type Bar = "bluebox" | "act" | "off";
type St = {
  dot?: P;
  dotCls?: string;
  card?: Bar[];
  scr?: Bar[];
  ghost?: boolean;
  scrLit?: boolean;
  gate?: "ok" | "missing";
  mark?: P;
};

const FLOW_X = 138;
const ROOM = { y: 2, h: 26 };
const DATA = { y: 44, h: 26 };
const DOM_TOP = 92;

const BASE: Bar[] = ["bluebox", "bluebox", "bluebox"];
const CARD = { x: 258, y: 118, w: 154, h: 56 };

function draw(s: St): string {
  const card = s.card ?? BASE;
  const scr = s.scr ?? BASE;
  let g = "";
  const fy = s.dot && s.dot[0] === FLOW_X ? s.dot[1] : -1;
  const on = (y: number, h: number) => fy >= y - 1 && fy <= y + h + 1;
  g += rect(10, ROOM.y, 130, ROOM.h, on(ROOM.y, ROOM.h) ? "cmp" : "box", 6);
  g += rect(10, DATA.y, 130, DATA.h, on(DATA.y, DATA.h) ? "cmp" : "box", 6);
  g += rect(10, DOM_TOP, 130, 90, on(DOM_TOP, 52) ? "cmp" : "box", 6);
  g += arrow(FLOW_X, ROOM.y + ROOM.h, FLOW_X, DATA.y - 1, "wire");
  g += arrow(FLOW_X, DATA.y + DATA.h, FLOW_X, DOM_TOP - 1, "wire");
  g += rect(230, 80, 210, 110, "panel", 8);
  if (s.ghost) g += rect(CARD.x + 8, CARD.y + 8, CARD.w, CARD.h, "soft", 6);
  g += rect(CARD.x, CARD.y, CARD.w, CARD.h, "box", 6);
  g += rect(520, 100, 140, 70, s.scrLit ? "cmp" : "box", 6);
  card.forEach((c, i) => (g += rect(268 + i * 46, 142, 36, 22, c, 4)));
  scr.forEach((c, i) => (g += rect(532 + i * 42, 132, 32, 26, c, 4)));
  g += arrow(141, 142, 229, 142, "wire");
  g += arrow(441, 125, 519, 125, "wire");
  g += arrow(519, 155, 441, 155, "wire");
  if (s.gate) g += rect(238, 118, 8, 56, s.gate === "ok" ? "cmp" : "off", 3);
  g += circle(118, 128, 5, "off") + circle(118, 156, 5, "act");
  if (s.dot) g += circle(s.dot[0], s.dot[1], 6, s.dotCls ?? "act");
  if (s.mark)
    g +=
      circle(s.mark[0], s.mark[1], 8, "act") +
      text(s.mark[0], s.mark[1] + 4, "×", "b inv");
  g += text(75, ROOM.y + 17, "Room·DataStore", "sm b");
  g += text(75, DATA.y + 17, "core:data", "sm b");
  g += text(75, DOM_TOP + 16, "core:domain", "sm b");
  g += text(20, 132, "이전 책", "sm mut", "start");
  g += text(20, 160, "현재 책", "sm b", "start");
  g += text(335, 96, "ReaderViewModel", "sm b");
  g += text(335, 136, "uiState", "sm mut");
  g += text(590, 116, "화면", "sm b");
  g += text(480, 115, "StateFlow", "sm mut");
  g += text(480, 172, "동작", "sm mut");
  if (s.gate)
    g += text(
      240,
      111,
      s.gate === "ok" ? "열린 문서 확인" : "확인 빠짐",
      s.gate === "ok" ? "sm mut" : "sm b hot",
      "start"
    );
  return g;
}

const scene = (frames: St[], caption: string): Scene => ({
  svg: draw(frames[frames.length - 1]),
  steps: frames.map(draw),
  stepMs: 90,
  caption,
});

const go = (pts: P[], n: number, f: (p: P) => St) =>
  moveAlong(pts, n, (x, y) => f([x, y]));

export const viz: NetViz = {
  title: "상태가 ViewModel 에서 화면으로 흐르는 길",
  label:
    "저장소의 값이 ViewModel 의 uiState 를 거쳐 화면으로 흐르고 화면의 동작이 되돌아오며, 이전 책의 결과는 문서 확인에서 걸러지는 과정",
  W: 680,
  H: 200,
  scenes(): Scene[] {
    const c1: Bar[] = ["bluebox", "bluebox", "act"];
    const s1: St[] = [
      ...go(
        [
          [FLOW_X, ROOM.y + ROOM.h],
          [FLOW_X, 142],
          [256, 142],
        ],
        14,
        dot => ({ dot })
      ),
      { card: c1 },
    ];

    const s2: St[] = [
      ...go(
        [
          [413, 125],
          [518, 125],
        ],
        6,
        dot => ({ dot, card: c1 })
      ),
      { card: c1, scr: c1, scrLit: true },
    ];

    const c3: Bar[] = ["act", "bluebox", "act"];
    const s3: St[] = [
      ...go(
        [
          [518, 155],
          [442, 155],
        ],
        5,
        dot => ({ dot, card: c1, scr: c1, scrLit: true })
      ),
      ...tween(2, () => ({ card: c3, scr: c1, ghost: true, scrLit: true })),
      ...go(
        [
          [413, 125],
          [518, 125],
        ],
        5,
        dot => ({ dot, card: c3, scr: c1, ghost: true })
      ),
      { card: c3, scr: c3, scrLit: true, ghost: true },
    ];

    const c4: Bar[] = ["bluebox", "act", "bluebox"];
    const aGo = moveAlong(
      [
        [142, 128],
        [226, 128],
      ],
      4,
      (x, y) => [x, y] as P
    );
    const aBack = moveAlong(
      [
        [226, 128],
        [142, 128],
      ],
      4,
      (x, y) => [x, y] as P
    );
    const bGo = moveAlong(
      [
        [142, 156],
        [256, 156],
      ],
      8,
      (x, y) => [x, y] as P
    );
    const s4b: string[] = [];
    const frame4 = (i: number): string => {
      const a: P | null = i < 4 ? aGo[i] : i < 8 ? aBack[i - 4] : null;
      let g = draw({
        gate: "ok",
        dot: bGo[Math.min(i, 7)],
        card: i >= 7 ? c4 : BASE,
        mark: i >= 3 && i < 8 ? [232, 128] : undefined,
      });
      if (a) g += circle(a[0], a[1], 6, "off");
      return g;
    };
    for (let i = 0; i < 8; i++) s4b.push(frame4(i));
    s4b.push(draw({ gate: "ok", card: c4 }));

    const c5: Bar[] = ["bluebox", "off", "bluebox"];
    const s5: St[] = [
      ...go(
        [
          [142, 128],
          [256, 128],
        ],
        8,
        dot => ({ dot, dotCls: "off", gate: "missing" })
      ),
      ...tween(1, () => ({ card: c5, gate: "missing" as const })),
      ...go(
        [
          [413, 125],
          [518, 125],
        ],
        5,
        dot => ({ dot, dotCls: "off", card: c5, gate: "missing" as const })
      ),
      { card: c5, scr: c5, scrLit: true, gate: "missing" },
    ];

    const sc4: Scene = {
      svg: s4b[s4b.length - 1],
      steps: s4b,
      stepMs: 90,
      caption:
        "이전 책 점은 열린 문서 확인에서 되돌아가고 현재 책 점만 uiState 에 들어갑니다.",
    };

    return [
      scene(
        s1,
        "Room·DataStore 의 값 점이 core:data 와 core:domain 을 지나 ViewModel 의 uiState 카드에 들어갑니다."
      ),
      scene(
        s2,
        "바뀐 uiState 카드가 StateFlow 를 따라 화면으로 흘러가 그려집니다."
      ),
      scene(
        s3,
        "화면의 동작 점이 ViewModel 에 닿으면 이전 카드가 남고 새 카드가 만들어집니다."
      ),
      sc4,
      scene(
        s5,
        "확인이 빠진 함수에서는 이전 책 점이 uiState 를 지나 화면까지 갑니다."
      ),
    ];
  },
};
