import { arrow, circle, line, rect, text, type NetViz } from "./svg.ts";
import { along, scene, seg, type Pt } from "./wfMotion.ts";

const POOL: Pt = [160, 168];

function base(lit: number, waitDb: number, waitApi: number): string {
  const node = (x: number, y: number, w: number, label: string, i: number) =>
    rect(x, y, w, 44, lit === i ? "cmp" : "box") +
    text(x + w / 2, y + 27, label, "b" + (lit === i ? " hot" : ""));
  return (
    node(10, 60, 70, "클라이언트", 0) +
    node(110, 60, 100, "컨트롤러", 1) +
    node(250, 60, 120, "UserRepository", 2) +
    node(410, 60, 110, "WebClient", 3) +
    node(550, 60, 110, "Profile", 4) +
    arrow(80, 82, 110, 82, "wire faint") +
    arrow(210, 82, 250, 82, "wire faint") +
    arrow(520, 82, 550, 82, "wire faint") +
    line(310, 104, 310, 150, "wire faint") +
    line(465, 104, 465, 150, "wire faint") +
    rect(110, 150, 100, 44, "panel") +
    text(160, 188, "스레드 풀", "sm mut") +
    rect(250, 150, 120, 44, "box") +
    text(310, 172, "DB", "b") +
    rect(262, 180, 96, 8, "panel", 3) +
    (waitDb > 0 ? rect(262, 180, 96 * waitDb, 8, "bluebox", 3) : "") +
    rect(410, 150, 110, 44, "box") +
    text(465, 172, "외부 API", "b") +
    rect(420, 180, 90, 8, "panel", 3) +
    (waitApi > 0 ? rect(420, 180, 90 * waitApi, 8, "bluebox", 3) : "")
  );
}

const dot = (pos: Pt, cls: string, r = 9) => circle(pos[0], pos[1], r, cls);
const worker = (pos: Pt) => dot(pos, "act", 7);

/** 스레드 풀에서 x 열 노드 아래까지 가는 길. 노드 행 아래 y=127 복도를 쓴다. */
const toCol = (x: number): Pt[] => [
  [160, 150],
  [160, 127],
  [x, 127],
  [x, 108],
];
const rev = (pts: Pt[]) => [...pts].reverse();
const from = (x: number, y: number): Pt[] => [
  [x, 108],
  [x, 127],
  [y, 127],
  [y, 108],
];

/** 구간 [a, b] 마다 경로를 따라 이동하고, 끝난 구간의 끝점에 머문다. */
const track = (p: number, parts: [number, number, Pt[]][]): Pt => {
  let pos = POOL;
  for (const [a, b, pts] of parts) {
    const u = seg(p, a, b);
    if (u > 0) pos = along(pts, u);
  }
  return pos;
};

const legend = () =>
  circle(24, 208, 7, "act") +
  text(36, 212, "스레드", "sm mut", "start") +
  circle(110, 208, 7, "cmp") +
  text(122, 212, "요청·결과", "sm mut", "start");

function arrive(p: number): string {
  const uq = seg(p, 0, 0.25);
  const m = seg(p, 0.3, 0.55);
  const sub = seg(p, 0.6, 0.8);
  const wp = track(p, [
    [0.05, 0.3, toCol(160)],
    [0.5, 0.75, rev(toCol(160))],
  ]);
  let g = base(uq >= 1 ? 1 : 0, 0, 0) + legend() + worker(wp);
  g += rect(300, 4, 110, 22, sub > 0 ? "cmp" : "box", 4);
  g += text(355, 19, "프레임워크", "sm b" + (sub > 0 ? " hot" : ""));
  if (uq < 1)
    g += dot(
      along(
        [
          [80, 82],
          [110, 82],
        ],
        uq
      ),
      "cmp"
    );
  if (m > 0) {
    const [cx, cy] = along(
      [
        [160, 38],
        [255, 16],
      ],
      m
    );
    g += rect(cx - 30, cy - 10, 60, 20, "cmp", 4);
    g += text(cx, cy + 4, "Mono", "mono sm b hot");
  }
  if (sub > 0)
    g +=
      arrow(300, 15, 288, 15, "wire hot") +
      text(355, 40, "subscribe", "mono sm hot");
  return g;
}

function toDb(p: number): string {
  const wp = track(p, [
    [0, 0.3, toCol(310)],
    [0.45, 0.7, rev(toCol(310))],
  ]);
  const q = seg(p, 0.3, 0.5);
  let g = base(2, seg(p, 0.5, 1), 0) + legend() + worker(wp);
  if (q > 0 && q < 1)
    g += dot(
      along(
        [
          [310, 108],
          [310, 150],
        ],
        q
      ),
      "cmp"
    );
  return g;
}

function toApi(p: number): string {
  const wp = track(p, [
    [0.05, 0.25, toCol(310)],
    [0.25, 0.4, from(310, 160)],
    [0.4, 0.6, from(160, 465)],
    [0.6, 0.8, rev(toCol(465))],
  ]);
  const got = seg(p, 0, 0.12);
  const q = seg(p, 0.55, 0.7);
  let g = base(p < 0.4 ? 1 : 3, 1, seg(p, 0.7, 1)) + legend() + worker(wp);
  if (p < 0.25)
    g += dot(
      along(
        [
          [310, 150],
          [310, 108],
        ],
        got
      ),
      "cmp"
    );
  if (q > 0 && q < 1)
    g += dot(
      along(
        [
          [465, 108],
          [465, 150],
        ],
        q
      ),
      "cmp"
    );
  return g;
}

function reply(p: number): string {
  const wp = track(p, [
    [0.05, 0.3, toCol(465)],
    [0.3, 0.55, from(465, 605)],
    [0.6, 0.8, rev(toCol(605))],
  ]);
  const r = seg(p, 0.6, 1);
  let g = base(p >= 0.55 ? 4 : 3, 0, 1) + legend() + worker(wp);
  if (p < 0.3)
    g += dot(
      along(
        [
          [465, 150],
          [465, 108],
        ],
        seg(p, 0, 0.2)
      ),
      "cmp"
    );
  if (r > 0 && r < 1)
    g += dot(
      along(
        [
          [605, 60],
          [605, 30],
          [45, 30],
          [45, 60],
        ],
        r
      ),
      "cmp"
    );
  return g;
}

export const viz: NetViz = {
  title: "WebFlux 컨트롤러의 요청 처리 흐름",
  label:
    "컨트롤러가 R2DBC 리포지토리로 사용자를 읽고 그 이름으로 WebClient 가 외부 API 를 호출해 Profile 로 합쳐 응답하는 논블로킹 흐름",
  W: 680,
  H: 220,
  scenes() {
    return [
      scene(
        12,
        arrive,
        "컨트롤러는 Mono<Profile> 만 돌려주고, 프레임워크가 이를 구독하는 동안 스레드는 풀로 돌아갑니다."
      ),
      scene(
        14,
        toDb,
        "스레드가 findById 로 DB 를 호출해 두고 풀로 돌아가, 응답을 기다리는 동안 다른 일을 합니다."
      ),
      scene(
        20,
        toApi,
        "DB 결과가 오면 스레드가 컨트롤러의 flatMap 으로 사용자 이름을 넘겨 WebClient 로 외부 API 를 호출하고 다시 풀로 돌아갑니다."
      ),
      scene(
        14,
        reply,
        "외부 API 결과가 오면 스레드가 map 으로 Profile 에 합쳐 응답으로 돌려줍니다."
      ),
    ];
  },
};
