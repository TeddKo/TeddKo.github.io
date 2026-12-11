import {
  circle,
  line,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];
type Box = [number, number, number, number];
type N = { cls?: string; sub?: string; tag?: string; hot?: boolean };
const mv = (pts: Pt[], n: number) => moveAlong(pts, n, (x, y) => [x, y] as Pt);
const dot = (p: Pt, cls = "act", label = "") =>
  circle(p[0], p[1], 6, cls) +
  (label ? text(p[0], p[1] - 11, label, "sm b") : "");
const node = ([x, y, w, h]: Box, label: string, n: N = {}) => {
  let g =
    rect(x, y, w, h, n.cls ?? "box", 6) +
    text(x + w / 2, y + 20, label, "b" + (n.cls === "cmp" ? " hot" : ""));
  if (n.sub) g += text(x + w / 2, y + 40, n.sub, "sm mut");
  return (
    g +
    (n.tag
      ? text(x + w / 2, y + h + 16, n.tag, n.hot ? "sm hot b" : "sm mut")
      : "")
  );
};
const sc = (caption: string, steps: string[]): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 110,
  caption,
});

const AND: Box = [30, 40, 120, 60];
const IOS: Box = [30, 150, 120, 60];
const APP: Box = [30, 100, 120, 60];
const SRV: Box = [500, 40, 150, 170];

const CH: Pt[] = [
  [492, 118],
  [160, 118],
];
const SG: Pt[] = [
  [160, 142],
  [492, 142],
];
const TK: Pt[] = [
  [492, 118],
  [160, 118],
];
const FING: Pt[] = [
  [90, 240],
  [90, 168],
];
const REG1: Pt[] = [
  [158, 70],
  [492, 96],
];
const REG2: Pt[] = [
  [158, 180],
  [492, 158],
];

const slot = (y: number, cls: string, label: string) =>
  rect(516, y, 118, 40, cls, 6) +
  text(575, y + 24, label, cls === "cmp" ? "sm hot b" : "sm mut");
const timer = (f: number, off: boolean) =>
  text(
    575,
    152,
    off ? "폐기됨" : "challenge 만료",
    off ? "sm hot b" : "sm mut"
  ) +
  rect(516, 160, 118, 12, off ? "off" : "panel", 4) +
  (off || f <= 0 ? "" : rect(516, 160, Math.max(118 * f, 1), 12, "act", 4));

const reg = (head: string, a: number, i: number, over = "") =>
  text(16, 24, head, "h", "start") +
  node(AND, "Android 앱") +
  node(IOS, "iOS 앱") +
  node(SRV, "서버") +
  slot(78, a >= 1 ? "cmp" : "panel", a >= 1 ? "P-256 공개키" : "") +
  slot(140, i >= 1 ? "cmp" : "panel", i >= 1 ? "P-256 공개키" : "") +
  over;

type St = { app?: N; slot?: string; f?: number; off?: boolean; srv?: N };
const flow = (head: string, st: St, over = "") =>
  text(16, 24, head, "h", "start") +
  line(160, 118, 492, 118, "wire faint") +
  line(160, 142, 492, 142, "wire faint") +
  node(APP, "앱", st.app) +
  node(SRV, "서버", st.srv) +
  slot(78, st.slot ? "cmp" : "panel", st.slot ?? "P-256 공개키") +
  timer(st.f ?? 1, st.off ?? false) +
  over;

export const viz: NetViz = {
  title: "서버가 challenge 와 서명으로 확인하는 과정",
  label:
    "Android 와 iOS 공개키가 형식이 달라 서버에서 플랫폼별로 파싱되어 등록되고, 서버가 만료되는 일회용 challenge 를 보내 서명을 받고 검증한 뒤 세션이나 토큰을 발급하며, 쓴 challenge 는 폐기되는 과정",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const H1 = "공개키 등록";
    const p1 = mv(REG1, 7);
    const p2 = mv(REG2, 7);
    const s1 = [
      ...p1.map((p, i) =>
        reg(
          H1,
          0,
          0,
          dot(p, "bluebox") +
            dot(p2[i], "bluebox") +
            text(250, 66, "X.509", "sm b") +
            text(250, 196, "X9.63", "sm b")
        )
      ),
      reg(H1, 1, 0),
      reg(H1, 1, 1),
      reg(H1, 1, 1),
    ];

    const H2 = "challenge 발급";
    const s2 = [
      ...mv(CH, 7).map((p, i) =>
        flow(
          H2,
          { f: 1 - ((i + 1) / 7) * 0.3 },
          dot(p, "bluebox") + text(326, 106, "challenge", "sm b")
        )
      ),
      flow(H2, { app: { cls: "cmp" }, f: 0.7 }),
    ];

    const H3 = "서명 보내기";
    const s3 = [
      ...mv(FING, 4).map(p =>
        flow(
          H3,
          { f: 0.7 },
          dot(p, "act") + text(125, 214, "생체 인증", "sm b")
        )
      ),
      flow(H3, { app: { cls: "cmp", sub: "키 열림" }, f: 0.7 }),
      ...mv(SG, 7).map((p, i) =>
        flow(
          H3,
          { app: { cls: "cmp", sub: "키 열림" }, f: 0.7 - ((i + 1) / 7) * 0.2 },
          dot(p, "act") + text(326, 166, "서명", "sm b")
        )
      ),
    ];

    const H4 = "서명 검증과 세션 · 토큰 발급";
    const s4 = [
      flow(H4, { slot: "검증 통과", f: 0.5 }),
      ...mv(TK, 7).map(p =>
        flow(
          H4,
          { slot: "검증 통과", f: 0.5 },
          dot(p, "bluebox") + text(326, 106, "세션 · 토큰", "sm b")
        )
      ),
      flow(H4, {
        slot: "검증 통과",
        off: true,
        app: { cls: "cmp", tag: "로그인" },
      }),
    ];

    const H5 = "같은 challenge 로 다시 보내면";
    const x5 = text(478, 135, "×", "b hot");
    const s5 = [
      ...mv(SG, 7).map(p =>
        flow(
          H5,
          { off: true },
          dot(p, "act") + text(326, 166, "같은 challenge", "sm b")
        )
      ),
      flow(H5, { off: true }, x5),
      ...mv([SG[1], SG[0]], 5).map(p =>
        flow(H5, { off: true }, dot(p, "act") + x5)
      ),
      flow(H5, { off: true }),
    ];

    return [
      sc(
        "두 플랫폼의 공개키는 표현이 달라 서버가 각각 파싱해 같은 P-256 공개키로 등록합니다.",
        s1
      ),
      sc("서버가 만료 시간이 있는 일회용 challenge 를 앱으로 보냅니다.", s2),
      sc(
        "생체 인증으로 키가 열리면 앱이 challenge 에 서명해 서버로 보냅니다.",
        s3
      ),
      sc(
        "서버가 등록된 공개키로 서명을 검증하고 통과하면 세션이나 토큰을 보냅니다.",
        s4
      ),
      sc("한 번 쓴 challenge 는 폐기되어 다시 쓸 수 없습니다.", s5),
    ];
  },
};
