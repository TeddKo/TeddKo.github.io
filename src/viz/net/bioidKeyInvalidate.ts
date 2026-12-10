import {
  arrow,
  circle,
  line,
  moveAlong,
  rect,
  text,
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
  stepMs: 100,
  caption,
});

const KEY: Box = [110, 50, 140, 60];
const APP: Box = [320, 50, 110, 60];
const SRV: Box = [530, 50, 120, 60];
const SET: Box = [110, 170, 140, 56];
const PW: Box = [300, 170, 150, 56];

const AK: Pt[] = [
  [312, 80],
  [258, 80],
];
const KA: Pt[] = [
  [258, 80],
  [312, 80],
];
const AS: Pt[] = [
  [438, 80],
  [522, 80],
];
const NEWFP: Pt[] = [
  [20, 198],
  [102, 198],
];
const GONE1: Pt[] = [
  [191, 210],
  [20, 210],
];
const GONE2: Pt[] = [
  [180, 210],
  [20, 210],
];
const APW: Pt[] = [
  [375, 138],
  [375, 162],
];

type St = {
  k?: N;
  s?: N;
  app?: N;
  pw?: N;
  fp?: number;
  oldKey?: "on" | "off" | "none";
  link?: boolean;
};
const circles = (n: number, hotLast: boolean) =>
  Array.from({ length: n }, (_, i) =>
    circle(
      SET[0] + SET[2] / 2 + (i - (n - 1) / 2) * 22,
      SET[1] + 40,
      7,
      hotLast && i === n - 1 ? "act" : "box"
    )
  ).join("");
const chip = (cls: string, label: string) =>
  rect(SRV[0] + 30, SRV[1] + 34, 60, 16, cls, 4) +
  text(SRV[0] + 60, SRV[1] + 46, label, cls === "off" ? "sm mut" : "sm inv");

const draw = (head: string, st: St, over = "") =>
  text(16, 24, head, "h", "start") +
  line(258, 80, 312, 80, "wire faint") +
  line(438, 80, 522, 80, "wire faint") +
  line(375, 134, 375, 170, "wire faint") +
  node(APP, "앱", st.app) +
  node(KEY, "개인키", { sub: "보안 하드웨어", ...st.k }) +
  node(SRV, "서버", st.s) +
  node(SET, "등록된 지문") +
  circles(st.fp ?? 1, (st.fp ?? 1) > 1) +
  node(PW, "비밀번호 로그인", st.pw) +
  (st.oldKey === "on"
    ? chip("bluebox", "공개키")
    : st.oldKey === "off"
      ? chip("off", "공개키")
      : "") +
  (st.link ? arrow(180, 170, 180, 116, "wire hot") : "") +
  over;

export const viz: NetViz = {
  title: "등록된 생체 정보가 바뀌면 키가 어떻게 되는지",
  label:
    "공개키 등록, 새 지문 등록과 생체 정보 전체 삭제로 개인키가 영구 무효화되는 모습, 무효화 뒤 비밀번호 재로그인과 공개키 교체",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const H1 = "키 쌍 생성과 공개키 등록";
    const open: N = { cls: "cmp", sub: "보안 하드웨어" };
    const s1 = [
      ...mv(AK, 4).map(p =>
        draw(H1, {}, dot(p, "bluebox") + text(285, 68, "키 생성", "sm b"))
      ),
      draw(H1, { k: open }),
      ...mv(KA, 3).map(p =>
        draw(
          H1,
          { k: open },
          dot(p, "bluebox") + text(285, 68, "공개키", "sm b")
        )
      ),
      ...mv(AS, 4).map(p =>
        draw(
          H1,
          { k: open, app: { cls: "cmp" } },
          dot(p, "bluebox") + text(480, 68, "공개키", "sm b")
        )
      ),
      draw(H1, {
        k: open,
        s: { cls: "cmp", tag: "공개키 등록" },
        oldKey: "on",
      }),
    ];

    const H2 = "새 지문이 등록되면";
    const base: St = { oldKey: "on", s: {} };
    const dead2: N = { cls: "off", sub: "영구 무효화" };
    const s2 = [
      ...mv(NEWFP, 5).map(p =>
        draw(
          H2,
          { ...base, k: open },
          dot(p, "act") + text(60, 186, "새 지문", "sm b")
        )
      ),
      draw(H2, { ...base, k: open, fp: 2 }),
      draw(H2, { ...base, k: open, fp: 2, link: true }),
      draw(H2, { ...base, k: dead2, fp: 2, link: true }),
      draw(H2, { ...base, k: dead2, fp: 2, link: true }),
    ];

    const H3 = "생체 정보가 모두 삭제되면";
    const s3 = [
      draw(H3, { ...base, k: open, fp: 2 }),
      ...mv(GONE1, 4).map(p =>
        draw(
          H3,
          { ...base, k: open, fp: 1 },
          dot(p, "act") + text(60, 198, "삭제", "sm b")
        )
      ),
      ...mv(GONE2, 4).map(p =>
        draw(
          H3,
          { ...base, k: open, fp: 0 },
          dot(p, "act") + text(60, 198, "삭제", "sm b")
        )
      ),
      draw(H3, { ...base, k: open, fp: 0, link: true }),
      draw(H3, { ...base, k: dead2, fp: 0, link: true }),
    ];

    const H4 = "무효화된 키로 서명을 시도하면";
    const dead: N = { cls: "off", sub: "무효화" };
    const b4: St = { k: dead, fp: 2, oldKey: "on" };
    const x = text(285, 66, "×", "b hot");
    const fresh: St = {
      fp: 2,
      k: { cls: "cmp", sub: "새 키 쌍" },
      oldKey: "off",
      pw: { cls: "cmp" },
    };
    const s4 = [
      ...mv(AK, 3).map(p => draw(H4, b4, dot(p, "act"))),
      ...mv(KA, 3).map(p =>
        draw(
          H4,
          { ...b4, app: { cls: "cmp", tag: "무효화 예외", hot: true } },
          dot(p, "act") + x
        )
      ),
      ...mv(APW, 3).map(p =>
        draw(H4, { ...b4, app: { cls: "cmp" } }, dot(p, "act"))
      ),
      draw(H4, { ...b4, oldKey: "off", pw: { cls: "cmp" } }),
      draw(H4, fresh),
      ...mv(KA, 3).map(p =>
        draw(H4, fresh, dot(p, "bluebox") + text(285, 68, "공개키", "sm b"))
      ),
      ...mv(AS, 4).map(p =>
        draw(
          H4,
          { ...fresh, app: { cls: "cmp" } },
          dot(p, "bluebox") + text(480, 68, "공개키", "sm b")
        )
      ),
      draw(H4, {
        ...fresh,
        oldKey: "on",
        s: { cls: "cmp", tag: "공개키 교체" },
      }),
    ];

    return [
      sc("앱이 보안 하드웨어의 키 쌍에서 공개키를 받아 서버에 등록합니다.", s1),
      sc("생체 인증만 허용한 키는 새 지문이 등록되면 영구 무효화됩니다.", s2),
      sc("기존 생체 정보가 모두 삭제돼도 키는 영구 무효화됩니다.", s3),
      sc(
        "예외가 나면 비밀번호로 다시 로그인하고 새 키 쌍의 공개키로 교체합니다.",
        s4
      ),
    ];
  },
};
