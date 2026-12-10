import { line, rect, text, type NetViz } from "./svg.ts";
import { at, chip, dot, node, scene, seg, type Pt } from "./wswasKit.ts";

const Y = 110;
const CL: Pt = [65, Y];

const client = () => node(20, Y - 25, 90, 50, "클라이언트");

function proxy(t: number): string {
  const P: Pt = [290, Y];
  const B: Pt = [575, Y];
  const a = at([CL, P], seg(t, 0, 0.3));
  const b = at([P, B], seg(t, 0.3, 0.55));
  const c = at([B, P], seg(t, 0.55, 0.75));
  const d = at([P, CL], seg(t, 0.75, 1));
  const d1 =
    t < 0.3
      ? dot(a, "act")
      : t < 0.55
        ? dot(b, "bluebox")
        : t < 0.75
          ? dot(c, "bluebox")
          : dot(d, "act");
  return (
    line(110, Y, 230, Y, "wire") +
    line(350, Y, 520, Y, "wire") +
    d1 +
    client() +
    node(230, Y - 25, 120, 50, "리버스 프록시", "cmp", "Nginx") +
    node(520, Y - 25, 110, 50, "뒤쪽 서버")
  );
}

const ys = [45, 110, 175];

function lb(t: number): string {
  let g = line(110, Y, 230, Y, "wire");
  ys.forEach(y => (g += line(350, Y, 520, y, "wire faint")));
  const hit = [false, false, false];
  let d = "";
  ys.forEach((y, i) => {
    const p = seg(t, i * 0.27, i * 0.27 + 0.45);
    if (p > 0 && p < 1) d += dot(at([CL, [290, Y], [575, y]], p), "act");
    if (p > 0.85) hit[i] = true;
  });
  g +=
    d + client() + node(230, Y - 25, 120, 50, "로드 밸런서", "cmp", "ALB 등");
  ys.forEach(
    (y, i) =>
      (g += node(
        520,
        y - 18,
        110,
        36,
        "서버 " + (i + 1),
        hit[i] ? "cmp" : "box"
      ))
  );
  return g;
}

function cdn(t: number): string {
  const C: Pt = [255, Y];
  const O: Pt = [575, Y];
  const first = at([CL, C, O, C, CL], seg(t, 0, 0.55));
  const second = at([CL, C, CL], seg(t, 0.6, 1));
  const d =
    t < 0.57 ? dot(first, "act") : t > 0.6 ? dot(second, "bluebox") : "";
  const far = seg(t, 0, 0.55) > 0.2 && seg(t, 0, 0.55) < 0.8;
  return (
    line(110, Y, 200, Y, "wire") +
    line(310, Y, 520, Y, "wire") +
    d +
    client() +
    node(200, Y - 25, 110, 50, "CDN", "cmp", "가까운 엣지") +
    node(520, Y - 25, 110, 50, "웹 서버", far ? "cmp" : "box", "원본") +
    (t > 0.4 ? chip([255, Y + 52], 76, "logo.png", "box", "sm mono") : "")
  );
}

const ST = [
  ["인증", 245, 50],
  ["rate limit", 320, 78],
  ["라우팅", 395, 56],
  ["로깅", 455, 44],
] as const;

function gw(t: number): string {
  const pa = seg(t, 0, 0.42);
  const pb = seg(t, 0.3, 0.7);
  const pc = seg(t, 0.58, 1);
  const A = at(
    [
      [65, Y],
      [500, Y],
      [585, 70],
    ],
    pa
  );
  const B: Pt = [
    pb < 0.5 ? 65 + 255 * (pb / 0.5) : 320 - 255 * ((pb - 0.5) / 0.5),
    Y,
  ];
  const Cc = at(
    [
      [65, Y],
      [500, Y],
      [585, 160],
    ],
    pc
  );
  const live: [number, boolean, number][] = [
    [A[0], false, pa],
    [B[0], true, pb],
    [Cc[0], false, pc],
  ];
  let g =
    line(110, Y, 200, Y, "wire") +
    line(500, Y, 535, 70, "wire faint") +
    line(500, Y, 535, 160, "wire faint");
  live.forEach(([, , p], i) => {
    if (p > 0 && p < 1)
      g += dot([A, B, Cc][i], i === 1 && pb > 0.5 ? "bluebox" : "act");
  });
  g += client();
  g += rect(200, 40, 300, 150, "cmp", 8) + text(350, 58, "API 게이트웨이", "b");
  ST.forEach((s, i) => {
    const lit =
      (pb > 0.5 && pb < 1 && (i === 1 || i === 3)) ||
      live.some(
        ([x, bad, p]) =>
          p > 0 && p < 1 && x > s[1] - 35 && x < s[1] + 35 && !(bad && i > 1)
      );
    g += chip([s[1], 78], s[2], s[0], lit ? "act" : "box");
  });
  if (pb > 0.5 && pb < 1) g += text(320, 140, "초과", "sm hot b");
  g += node(535, 50, 100, 40, "API 서버 1", pa > 0.85 ? "cmp" : "box");
  g += node(535, 140, 100, 40, "API 서버 2", pc > 0.85 ? "cmp" : "box");
  g += text(350, 212, "Kong · AWS API Gateway", "sm mut");
  return g;
}

export const viz: NetViz = {
  title:
    "리버스 프록시, 로드 밸런서, CDN, API 게이트웨이는 제품이 아니라 위치와 역할",
  label:
    "요청이 프록시를 지나 뒤쪽 서버로 가고, 로드 밸런서가 서버 세 대에 나누고, CDN 이 정적 자산을 가까이서 내주고, API 게이트웨이가 인증과 rate limit 과 라우팅과 로깅을 거는 과정",
  W: 680,
  H: 240,
  scenes() {
    return [
      scene(
        "클라이언트는 프록시에만 요청하고 프록시가 뒤쪽 서버에 대신 전달합니다.",
        proxy,
        18
      ),
      scene("업스트림이 서버 세 대(예시)면 요청이 셋으로 나뉩니다.", lb, 16),
      scene(
        "두 번째 요청은 원본까지 가지 않고 CDN 에서 바로 돌아옵니다.",
        cdn,
        16
      ),
      scene(
        "요청마다 인증, rate limit 같은 정책이 걸리고 한도를 넘은 요청은 되돌아갑니다.",
        gw,
        18
      ),
    ];
  },
};
