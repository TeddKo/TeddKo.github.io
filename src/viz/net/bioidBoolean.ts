import {
  circle,
  line,
  moveAlong,
  path,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
type Box = [number, number, number, number];
const mv = (pts: Pt[], n: number) => moveAlong(pts, n, (x, y) => [x, y] as Pt);
const dot = (p: Pt, cls = "act", label = "") =>
  circle(p[0], p[1], 6, cls) +
  (label ? text(p[0], p[1] - 11, label, "sm b") : "");

type N = {
  cls?: string;
  sub?: string;
  tag?: string;
  chip?: boolean;
  hot?: boolean;
};
const P: Box = [30, 60, 120, 60];
const A: Box = [280, 60, 120, 60];
const S: Box = [530, 60, 120, 60];
const K: Box = [280, 170, 120, 56];
const F: Box = [30, 170, 120, 56];

const node = ([x, y, w, h]: Box, label: string, n: N = {}) => {
  let g =
    rect(x, y, w, h, n.cls ?? "box", 6) +
    text(x + w / 2, y + 20, label, "b" + (n.cls === "cmp" ? " hot" : ""));
  if (n.sub) g += text(x + w / 2, y + 40, n.sub, "sm mut");
  if (n.chip)
    g +=
      rect(x + w / 2 - 20, y + 34, 40, 16, "bluebox", 4) +
      text(x + w / 2, y + 46, "토큰", "sm inv");
  return (
    g +
    (n.tag
      ? text(x + w / 2, y + h + 16, n.tag, n.hot ? "sm hot b" : "sm mut")
      : "")
  );
};

const PA: Pt[] = [
  [158, 90],
  [272, 90],
];
const AS: Pt[] = [
  [408, 90],
  [522, 90],
];
const SA: Pt[] = [
  [522, 90],
  [408, 90],
];
const AK: Pt[] = [
  [340, 128],
  [340, 162],
];
const KA: Pt[] = [
  [340, 162],
  [340, 128],
];
const PK: Pt[] = [
  [158, 104],
  [215, 198],
  [272, 198],
];
const FA: Pt[] = [
  [158, 185],
  [215, 105],
  [272, 95],
];

type St = { p?: N; a?: N; s?: N; k?: N; f?: N };
const draw = (
  head: string,
  st: St,
  over = "",
  withKey = false,
  withForge = false
) =>
  text(16, 24, head, "h", "start") +
  line(158, 90, 272, 90, "wire faint") +
  line(408, 90, 522, 90, "wire faint") +
  (withKey
    ? line(340, 128, 340, 162, "wire faint") +
      path("M158 104L215 198L272 198", "wire faint")
    : "") +
  node(P, "생체 프롬프트", st.p) +
  node(A, "앱", st.a) +
  node(S, "서버", st.s) +
  (withKey
    ? node(K, "개인키", {
        cls: "off",
        sub: "잠김",
        tag: "보안 하드웨어",
        ...st.k,
      })
    : "") +
  (withForge ? node(F, "위조 콜백", { tag: "Frida 같은 도구", ...st.f }) : "") +
  over;

const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 100,
  caption,
});

export const viz: NetViz = {
  title: "성공 콜백만 믿는 앱과 서명을 확인하는 서버",
  label:
    "프롬프트가 success 만 돌려주는 구조에서 위조 콜백도 토큰이 서버로 가는 모습과, 보안 하드웨어 키가 challenge 에 서명해야 서버가 통과시키는 모습",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const T: N = { chip: true, sub: "" };
    const H1 = "boolean 만 받는 구조";
    const s1 = [
      ...mv(PA, 4).map(p => draw(H1, { a: T }, dot(p, "act", "true"))),
      draw(H1, { a: { ...T, cls: "cmp" } }),
      ...mv(AS, 4).map(p =>
        draw(H1, { a: { ...T, cls: "cmp" } }, dot(p, "bluebox", "토큰"))
      ),
      draw(H1, { a: T, s: { cls: "cmp", tag: "로그인" } }),
    ];

    const H2 = "boolean 만 받는 구조 · 위조 콜백";
    const off: N = { cls: "off", tag: "입력 없음" };
    const s2 = [
      ...mv(FA, 4).map(p =>
        draw(H2, { a: T, p: off }, dot(p, "act", "true"), false, true)
      ),
      draw(H2, { a: { ...T, cls: "cmp" }, p: off }, "", false, true),
      ...mv(AS, 4).map(p =>
        draw(
          H2,
          { a: { ...T, cls: "cmp" }, p: off },
          dot(p, "bluebox", "토큰"),
          false,
          true
        )
      ),
      draw(
        H2,
        { a: T, p: off, s: { cls: "cmp", tag: "지문 없이 로그인", hot: true } },
        "",
        false,
        true
      ),
    ];

    const H3 = "키에 묶은 구조";
    const open: N = { cls: "cmp", sub: "열림" };
    const sig = (p: Pt) =>
      dot(p, "act") + text(352, p[1] + 4, "서명", "sm b", "start");
    const s3 = [
      ...mv(SA, 4).map(p => draw(H3, {}, dot(p, "bluebox", "challenge"), true)),
      ...mv(AK, 3).map(p =>
        draw(H3, { a: { cls: "cmp" } }, dot(p, "bluebox"), true)
      ),
      ...mv(PK, 5).map(p =>
        draw(H3, {}, dot(p, "act") + text(240, 184, "생체 인증", "sm b"), true)
      ),
      draw(H3, { k: open }, "", true),
      ...mv(KA, 3).map(p => draw(H3, { k: open }, sig(p), true)),
      ...mv(AS, 5).map(p =>
        draw(H3, { k: open, a: { cls: "cmp" } }, dot(p, "act", "서명"), true)
      ),
      draw(H3, { k: open, s: { cls: "cmp", tag: "검증 통과" } }, "", true),
    ];

    const H4 = "키에 묶은 구조 · 위조 콜백";
    const s4 = [
      ...mv(FA, 5).map(p =>
        draw(H4, { p: off }, dot(p, "act", "true"), true, true)
      ),
      ...mv(AK, 3).map(p =>
        draw(H4, { a: { cls: "cmp" }, p: off }, dot(p, "act"), true, true)
      ),
      draw(
        H4,
        { a: { cls: "cmp" }, p: off },
        text(358, 152, "×", "b hot"),
        true,
        true
      ),
      ...mv(KA, 3).map(p =>
        draw(
          H4,
          { a: { cls: "cmp" }, p: off },
          dot(p, "act") + text(358, 152, "×", "b hot"),
          true,
          true
        )
      ),
      ...mv([AS[0], [514, 90]], 5).map(p =>
        draw(
          H4,
          { a: { cls: "cmp" }, p: off },
          dot(p, "box", "서명 없는 요청"),
          true,
          true
        )
      ),
      ...mv([[514, 90], AS[0]], 3).map(p =>
        draw(
          H4,
          { a: { cls: "cmp" }, p: off },
          dot(p, "box", "서명 없는 요청") + text(500, 108, "×", "b hot"),
          true,
          true
        )
      ),
      draw(
        H4,
        { p: off, s: { cls: "off", tag: "서명 없음", hot: true } },
        "",
        true,
        true
      ),
    ];

    return [
      sc(
        "프롬프트가 true 를 돌려주면 앱이 저장해 둔 토큰을 서버로 보냅니다.",
        s1
      ),
      sc("위조한 true 도 같은 경로를 지나 토큰이 서버로 갑니다.", s2),
      sc(
        "서버가 보낸 challenge 에 키가 서명하려면 생체 인증으로 키가 열려야 합니다.",
        s3
      ),
      sc(
        "위조 콜백으로는 키가 잠겨 있어 서명이 나오지 않고 서버가 통과시키지 않습니다.",
        s4
      ),
    ];
  },
};
