import {
  arrow,
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Chip = { x: number; y: number; w: number; label: string; cls: string };
type S = {
  url: string;
  urlHot: boolean;
  backHot: boolean;
  routerHot: boolean;
  ring: number;
  dot: [number, number] | null;
  chip: Chip | null;
  hist: string[];
  cur: number;
  name: string;
  fill: number;
  off: boolean;
  tag: string;
  hTag: string;
};

/** 히스토리 항목 목록과 현재 위치: pushState 는 항목을 쌓고 뒤로 가기는 위치만 옮긴다. */
export function route() {
  const hist = ["/"];
  let cur = 0;
  hist.push("/orders");
  cur = hist.length - 1;
  const afterPush = { len: hist.length, cur, hist: [...hist] };
  cur -= 1;
  return { afterPush, afterBack: { len: hist.length, cur, hist: [...hist] } };
}

const w = (s: Partial<S>): S => ({
  url: "/",
  urlHot: false,
  backHot: false,
  routerHot: false,
  ring: 0,
  dot: null,
  chip: null,
  hist: ["/"],
  cur: 0,
  name: "홈",
  fill: 1,
  off: false,
  tag: "요청 없음",
  hTag: "",
  ...s,
});

const LINK: [number, number] = [125, 97];
const L2R: [number, number][] = [LINK, [149, 97]];
const PUSHP: [number, number][] = [
  [260, 97],
  [474, 97],
  [474, 196],
  [458, 196],
];
const POPP: [number, number][] = [
  [472, 226],
  [472, 97],
  [260, 97],
];
const REQP: [number, number][] = [
  [322, 55],
  [516, 55],
];
const resp = (x0: number): [number, number][] => [
  [x0, 86],
  [x0 - 170, 86],
];

function draw(s: S): string {
  let g = text(250, 20, "브라우저", "h");
  g += rect(10, 28, 480, 224, "panel", 8);
  g += arrow(490, 55, 519, 55, "wire faint");
  g += arrow(519, 86, 491, 86, "wire faint");
  g += rect(520, 40, 150, 70, "panel", 6) + text(595, 58, "서버", "b");
  if (s.tag) g += text(595, 128, s.tag, "sm b");
  g += rect(22, 44, 38, 22, s.backHot ? "act" : "box", 4);
  g += text(41, 59, "뒤로", s.backHot ? "sm inv" : "sm");
  g += rect(66, 44, 252, 22, s.urlHot ? "cmp" : "box", 4);
  g += text(72, 59, s.url, "mono sm", "start");
  g +=
    rect(22, 84, 112, 26, "box", 5) +
    text(30, 101, "링크 /orders", "mono sm", "start");
  g += arrow(134, 97, 149, 97, "wire");
  g += rect(150, 84, 110, 26, s.routerHot ? "cmp" : "box", 5);
  g += text(205, 101, "JS 라우터", "b");
  g +=
    rect(22, 126, 296, 112, "panel", 6) +
    text(28, 142, "화면 영역", "sm mut", "start");
  if (s.off) g += rect(36, 156, 268, 66, "off", 4);
  else {
    g += text(170, 166, s.name, "h");
    g += rect(36, 182, 268, 14, "panel", 3);
    if (s.fill > 0.02) g += rect(36, 182, 268 * s.fill, 14, "bluebox", 3);
  }
  g +=
    rect(350, 128, 140, 124, "panel", 6) +
    text(358, 146, "히스토리", "sm mut", "start");
  s.hist.forEach((p, i) => {
    const y = 214 - i * 30;
    g += rect(362, y, 96, 24, s.cur === i ? "cmp" : "box", 5);
    g += text(410, y + 16, p, "mono sm");
  });
  if (s.hTag) g += text(420, 120, s.hTag, "sm mono mut");
  if (s.chip) {
    const c = s.chip;
    g += rect(c.x - c.w / 2, c.y - 9, c.w, 18, c.cls, 4);
    g += text(c.x, c.y + 4, c.label, c.cls === "bluebox" ? "sm b inv" : "sm b");
  }
  if (s.ring) g += circle(LINK[0], LINK[1], s.ring, "wire ink");
  if (s.dot) g += circle(s.dot[0], s.dot[1], 5, "box");
  g +=
    rect(90, 268, 22, 12, "cmp", 3) +
    text(118, 278, "현재 항목", "sm mut", "start") +
    rect(200, 268, 22, 12, "bluebox", 3) +
    text(228, 278, "응답 파일·그려진 화면", "sm mut", "start") +
    rect(390, 268, 22, 12, "off", 3) +
    text(418, 278, "404 응답", "sm mut", "start") +
    circle(500, 274, 5, "box") +
    text(510, 278, "클릭·이벤트", "sm mut", "start");
  return g;
}

const ROUTE = route();
const PUSHED = { hist: ROUTE.afterPush.hist, cur: ROUTE.afterPush.cur };
const dotAlong = (p: [number, number][], n: number, b: Partial<S>) =>
  moveAlong(p, n, (x, y) => w({ ...b, dot: [x, y] }));
const ORDERS = { url: "/orders", ...PUSHED, name: "주문 목록" };

function s1(): S[] {
  return [
    ...tween(3, f => w({ ring: lerp(3, 9, f) })),
    ...dotAlong(L2R, 3, { tag: "" }),
    ...moveAlong(
      [
        [260, 97],
        [310, 97],
        [260, 97],
      ],
      6,
      (x, y) => w({ routerHot: true, tag: "", dot: [x, y] })
    ),
    ...Array(2).fill(w({ routerHot: true })),
  ];
}
function s2(): S[] {
  const b = { routerHot: true, hTag: "history.pushState" };
  return [
    ...dotAlong(PUSHP, 6, b),
    w({ ...b, hist: ["/", "/orders"], cur: 1 }),
    ...Array(2).fill(w({ ...b, ...PUSHED, url: "/orders", urlHot: true })),
  ];
}
function s3(): S[] {
  const b = { ...PUSHED, url: "/orders", routerHot: true };
  return [
    ...moveAlong(
      [
        [205, 110],
        [205, 126],
      ],
      2,
      (x, y) => w({ ...b, dot: [x, y] })
    ),
    ...tween(2, f => w({ ...b, fill: 1 - f })),
    ...tween(5, f => w({ ...b, name: "주문 목록", fill: f })),
  ];
}
const BACK = { hist: ROUTE.afterBack.hist, cur: ROUTE.afterBack.cur };
function s4(): S[] {
  const b = { ...ORDERS, fill: 1, hTag: "popstate" };
  const back = { ...BACK, url: "/", urlHot: true, backHot: true };
  const old = { ...back, name: "주문 목록", fill: 1 };
  return [
    ...Array(2).fill(w({ ...b, backHot: true })),
    ...Array(2).fill(w(old)),
    ...dotAlong(POPP, 5, { ...old, hTag: "popstate", routerHot: true }),
    ...tween(2, f =>
      w({ ...old, hTag: "popstate", routerHot: true, fill: 1 - f })
    ),
    ...tween(3, f =>
      w({ ...back, hTag: "popstate", routerHot: true, name: "홈", fill: f })
    ),
  ];
}
function s5(): S[] {
  const b = { ...ORDERS, tag: "폴백 설정 없음" };
  return [
    w({ ...b, urlHot: true, tag: "" }),
    ...dotAlong(REQP, 4, { ...b, tag: "", urlHot: true }),
    ...moveAlong(resp(550), 4, (x, y) =>
      w({ ...b, off: false, chip: { x, y, w: 40, label: "404", cls: "off" } })
    ),
    ...Array(2).fill(w({ ...b, off: true })),
  ];
}
function s6(): S[] {
  const b = { ...ORDERS, tag: "알 수 없는 경로 → index.html" };
  return [
    ...dotAlong(REQP, 4, { ...b, off: true, tag: "" }),
    ...moveAlong(resp(562), 4, (x, y) =>
      w({
        ...b,
        off: true,
        chip: { x, y, w: 70, label: "index.html", cls: "bluebox" },
      })
    ),
    ...tween(4, f => w({ ...b, name: "주문 목록", fill: f })),
  ];
}

export const viz: NetViz = {
  title: "SPA 라우터는 URL 과 화면을 어떻게 맞출까",
  label:
    "링크 클릭을 가로채 pushState 로 URL 을 바꾸고 화면을 다시 그리며 폴백 설정 시 새로고침에 index.html 을 돌려주는 과정",
  W: 680,
  H: 292,
  scenes(): Scene[] {
    const defs: [S[], string][] = [
      [s1(), "링크 클릭을 JS 라우터가 가로채 요청이 나가지 않습니다."],
      [s2(), "pushState 가 히스토리 항목을 쌓고 URL 을 바꿉니다."],
      [s3(), "라우터가 URL 에 맞는 화면을 다시 그립니다."],
      [s4(), "뒤로 가기는 popstate 로 알려 화면을 다시 그립니다."],
      [
        s5(),
        "정적 호스팅에서 폴백 설정이 없으면 새로고침한 /orders 요청에 서버가 404 를 줍니다.",
      ],
      [s6(), "알 수 없는 경로에 index.html 을 돌려주면 앱이 뜹니다."],
    ];
    return defs.map(([a, caption]) => {
      const steps = a.map(draw);
      return { svg: steps[steps.length - 1], steps, stepMs: 80, caption };
    });
  },
};
