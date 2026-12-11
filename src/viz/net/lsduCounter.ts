import { chip, fly, rect, scene, text, type Pt } from "./lsduKit.ts";
import type { NetViz } from "./svg.ts";

/** 카운터를 클릭할 때 서버를 다녀오는 방식(Hotwire 는 Stimulus 가 브라우저에서 처리). */
export const LANES = [
  {
    name: "Livewire",
    ask: "호출 · 스냅샷",
    askW: 92,
    back: "HTML",
    backW: 50,
    trips: true,
  },
  {
    name: "Phoenix LiveView",
    ask: "이벤트",
    askW: 54,
    back: "diff",
    backW: 40,
    trips: true,
  },
  {
    name: "Blazor Server",
    ask: "이벤트",
    askW: 54,
    back: "UI 갱신",
    backW: 62,
    trips: true,
  },
  {
    name: "Hotwire",
    ask: "",
    askW: 0,
    back: "",
    backW: 0,
    trips: false,
  },
];

type St = {
  vals: (number | string)[];
  trips: number[];
  fresh: boolean[];
  frame?: boolean;
  serverOn?: boolean;
};
const LY = [62, 126, 190, 254];

function draw(s: St, chips = ""): string {
  let g = text(664, 34, "서버 왕복", "sm mut", "end");
  g += text(220, 34, "브라우저", "sm mut");
  LANES.forEach((l, i) => {
    const y = LY[i];
    g += text(10, y + 4, l.name, "b", "start");
    g += rect(150, y - 20, 140, 40, "panel", 6);
    g +=
      rect(156, y - 14, 48, 28, s.fresh[i] ? "cmp" : "box", 5) +
      text(180, y + 5, s.vals[i], "h");
    if (!l.trips)
      g +=
        rect(208, y - 14, 76, 28, s.frame ? "cmp" : "soft", 5) +
        text(246, y + 4, "Turbo Frame", "sm mut");
    g +=
      l.trips || s.serverOn
        ? rect(500, y - 20, 80, 40, "box", 6) + text(540, y + 4, "서버", "b")
        : rect(500, y - 20, 80, 40, "soft", 6) +
          text(540, y + 4, "서버", "sm mut");
    g += text(664, y + 4, "왕복 " + s.trips[i], "b", "end");
  });
  return g + chips;
}

const OUT = (y: number): Pt[] => [
  [340, y],
  [452, y],
];
const BACK = (y: number): Pt[] => [
  [452, y],
  [340, y],
];

export const viz: NetViz = {
  title: "같은 카운터, 클릭이 가는 곳",
  label:
    "카운터 버튼을 누르면 Livewire, Phoenix LiveView, Blazor Server 는 서버를 다녀오고 Hotwire Stimulus 는 브라우저에서 끝나는 모습",
  W: 680,
  H: 290,
  scenes() {
    const sceneFor = (
      prev: number | string,
      next: number | string,
      t: number,
      h: number,
      n = 6,
      tail = true
    ): string[] => {
      const before: St = {
        vals: [prev, prev, prev, next],
        trips: [t, t, t, h],
        fresh: [false, false, false, true],
      };
      const after: St = {
        vals: [next, next, next, next],
        trips: [t + 1, t + 1, t + 1, h],
        fresh: [true, true, true, false],
      };
      const lanes = LANES.slice(0, 3);
      const reqFrames = Array.from({ length: n }, (_, f) =>
        draw(
          before,
          lanes
            .map((l, i) => {
              const [a, b] = OUT(LY[i]);
              const k = (f + 1) / n;
              return chip(a[0] + (b[0] - a[0]) * k, LY[i], l.askW, l.ask);
            })
            .join("")
        )
      );
      const resFrames = Array.from({ length: n }, (_, f) =>
        draw(
          { ...before, fresh: [false, false, false, false] },
          lanes
            .map((l, i) => {
              const [a, b] = BACK(LY[i]);
              const k = (f + 1) / n;
              return chip(
                a[0] + (b[0] - a[0]) * k,
                LY[i],
                l.backW,
                l.back,
                "bluebox"
              );
            })
            .join("")
        )
      );
      return [
        ...reqFrames,
        ...resFrames,
        draw(after),
        ...(tail
          ? [draw({ ...after, fresh: [false, false, false, false] })]
          : []),
      ];
    };
    const end: St = {
      vals: [3, 3, 3, 3],
      trips: [3, 3, 3, 0],
      fresh: [false, false, false, false],
      serverOn: true,
    };
    const y = LY[3];
    const save = [
      ...fly(OUT(y), 6, (x, yy) => draw(end, chip(x, yy, 44, "링크"))),
      ...fly(BACK(y), 6, (x, yy) =>
        draw(end, chip(x, yy, 88, "Turbo Frame", "bluebox"))
      ),
      draw({ ...end, trips: [3, 3, 3, 1], frame: true }),
      draw({ ...end, trips: [3, 3, 3, 1], frame: true }),
    ];
    const menu = [
      ...sceneFor("닫힘", "열림", 3, 1, 4, false),
      ...sceneFor("열림", "닫힘", 4, 1, 4),
    ];
    return [
      scene(
        "첫 클릭에서 Stimulus 의 숫자는 바로 오르고 나머지 셋은 응답이 돌아와야 오릅니다.",
        sceneFor(0, 1, 0, 0)
      ),
      scene(
        "두 번 더 클릭하면 서버 왕복이 셋 모두 3 이 되는 동안 Hotwire 는 그대로입니다.",
        [...sceneFor(1, 2, 1, 0, 4, false), ...sceneFor(2, 3, 2, 0, 4)],
        75
      ),
      scene(
        "저장이 필요한 변화는 링크로 서버를 다녀오고 프레임 안만 바뀝니다.",
        save,
        90
      ),
      scene(
        "드롭다운을 열고 닫을 때 Livewire, Phoenix LiveView, Blazor Server 는 토글마다 서버를 다녀오고 Hotwire 는 브라우저 안에서 끝납니다.",
        menu,
        75
      ),
    ];
  },
};
