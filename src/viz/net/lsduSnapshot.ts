import { chip, fly2, line, rect, scene, text, type Pt } from "./lsduKit.ts";
import type { NetViz } from "./svg.ts";

/** 클릭마다 서버가 스냅샷 값에서 시작해 1 을 더한다. server 는 그 요청을 받은 서버 번호. */
export const RUN = [
  { server: 0, from: 0, to: 1 },
  { server: 1, from: 1, to: 2 },
];

type St = {
  page: string;
  snap: string | null;
  comp: [string | null, string | null];
};

const CY = [88, 206];

function draw(s: St, chips = ""): string {
  let g =
    line(250, 150, 330, CY[0], "wire faint") +
    line(250, 150, 330, CY[1], "wire faint") +
    text(282, 158, "HTTP", "sm mut");
  g += rect(10, 28, 240, 244, "panel", 8) + text(130, 48, "브라우저", "h");
  g +=
    rect(28, 62, 204, 112, "box", 6) +
    text(80, 84, "카운터", "sm mut") +
    text(80, 130, s.page, "h") +
    rect(150, 118, 70, 30, "box", 6) +
    text(185, 137, "클릭", "b");
  g +=
    rect(28, 190, 204, 64, "soft", 6) + text(130, 206, "받은 스냅샷", "sm mut");
  if (s.snap !== null) g += chip(130, 232, 92, "스냅샷 " + s.snap, "act");
  for (let i = 0; i < 2; i++) {
    const y0 = 36 + i * 118;
    g +=
      rect(330, y0, 340, 104, "panel", 8) +
      text(352, y0 + 22, "S" + (i + 1), "b");
    const v = s.comp[i];
    g +=
      v === null
        ? rect(392, y0 + 14, 260, 76, "soft", 8) +
          text(522, y0 + 56, "없음", "sm mut")
        : rect(392, y0 + 14, 260, 76, "cmp", 8) +
          text(522, y0 + 40, "컴포넌트", "b sm") +
          text(522, y0 + 70, v, "h");
  }
  return g + chips;
}

const callPath = (i: number): Pt[] => [
  [185, 133],
  [300, 133],
  [378, CY[i] - 8],
];
const snapPath = (i: number): Pt[] => [
  [130, 232],
  [292, 232],
  [378, CY[i] + 16],
];
const htmlBack = (i: number): Pt[] => [
  [378, CY[i] - 8],
  [300, 110],
  [225, 96],
];
const snapBack = (i: number): Pt[] => [
  [378, CY[i] + 16],
  [292, 232],
  [130, 232],
];

const comps = (i: number, v: string): [string | null, string | null] =>
  i === 0 ? [v, null] : [null, v];
const none: [null, null] = [null, null];

/** 요청이 서버로 가서 컴포넌트가 새로 만들어지고 값이 채워진 뒤 실행되는 장면. */
function request(i: number, from: number, to: number): string[] {
  const b: St = { page: String(from), snap: String(from), comp: none };
  return [
    ...fly2(callPath(i), snapPath(i), 6, (c, s) =>
      draw(
        b,
        chip(c[0], c[1], 44, "호출") +
          chip(s[0], s[1], 92, "스냅샷 " + from, "act")
      )
    ),
    draw({ ...b, comp: comps(i, "-") }),
    draw({ ...b, comp: comps(i, String(from)) }),
    draw({ ...b, comp: comps(i, String(to)) }),
    draw({ ...b, comp: comps(i, String(to)) }),
  ];
}

/** 새 스냅샷과 HTML 이 돌아오고 서버의 컴포넌트가 사라지는 장면. */
function reply(i: number, from: number, to: number): string[] {
  const b: St = {
    page: String(from),
    snap: String(from),
    comp: comps(i, String(to)),
  };
  const a: St = {
    page: String(to),
    snap: String(to),
    comp: comps(i, String(to)),
  };
  return [
    ...fly2(htmlBack(i), snapBack(i), 6, (h, s) =>
      draw(
        b,
        chip(h[0], h[1], 50, "HTML", "bluebox") +
          chip(s[0], s[1], 92, "스냅샷 " + to, "act")
      )
    ),
    draw(a),
    draw({ ...a, comp: none }),
  ];
}

export const viz: NetViz = {
  title: "Livewire 의 스냅샷 왕복",
  label:
    "Livewire 가 요청마다 스냅샷으로 컴포넌트를 새로 만들어 서버 두 대에서 이어 처리하는 과정",
  W: 680,
  H: 290,
  scenes() {
    const [r1, r2] = RUN;
    const first: St = { page: "-", snap: null, comp: comps(0, "0") };
    const got: St = { page: "0", snap: "0", comp: comps(0, "0") };
    return [
      scene(
        "처음 렌더링에서 서버가 만든 컴포넌트의 프로퍼티가 스냅샷이 되어 HTML 과 함께 브라우저로 갑니다.",
        [
          ...fly2(htmlBack(0), snapBack(0), 6, (h, s) =>
            draw(
              first,
              chip(h[0], h[1], 50, "HTML", "bluebox") +
                chip(s[0], s[1], 92, "스냅샷 0", "act")
            )
          ),
          draw(got),
          draw(got),
          draw({ ...got, comp: none }),
        ]
      ),
      scene(
        "클릭하면 HTTP 요청에 호출과 스냅샷을 실어 보내고, S1 이 컴포넌트를 새로 만들어 값을 채운 뒤 메서드를 실행합니다.",
        request(r1.server, r1.from, r1.to)
      ),
      scene(
        "새 스냅샷과 HTML 을 받으면 서버의 컴포넌트는 사라지고 값은 브라우저에만 남습니다.",
        reply(r1.server, r1.from, r1.to)
      ),
      scene(
        "다음 클릭을 S2 가 받아도 스냅샷이 함께 오니 같은 값에서 이어 처리합니다.",
        request(r2.server, r2.from, r2.to)
      ),
      scene(
        "S1 과 S2 모두 비어 있고 최신 값은 브라우저가 들고 있는 스냅샷에 있습니다.",
        reply(r2.server, r2.from, r2.to),
        90
      ),
    ];
  },
};
