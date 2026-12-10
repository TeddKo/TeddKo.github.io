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

const SENSOR: Box = [30, 90, 130, 60];
const PROMPT: Box = [230, 90, 140, 60];
const KEY: Box = [450, 90, 170, 60];
const SP: Pt[] = [
  [168, 120],
  [222, 120],
];
const PKY: Pt[] = [
  [378, 120],
  [442, 120],
];
const BOUNCE: Pt[] = [
  [378, 120],
  [436, 120],
];

const lane = (head: string, sensor: N, prompt: N, key: N, over = "") =>
  text(16, 24, head, "h", "start") +
  line(168, 120, 222, 120, "wire faint") +
  line(378, 120, 442, 120, "wire faint") +
  node(SENSOR, sensor.tag ?? "", { ...sensor, tag: "" }) +
  node(PROMPT, "BiometricPrompt", prompt) +
  node(KEY, "Keystore 앱 인증 키", { cls: "off", sub: "잠김", ...key }) +
  over;

export const SAR = { class3: 7, class2: 20 };
const PX = 15;
const TX = 130;
const track = (y: number, w: number, label: string) =>
  text(30, y + 18, label, "b", "start") + rect(TX, y, 300, 26, "panel", 4);
const sar = (head: string, f: number) => {
  const w3 = PX * SAR.class3 * f;
  const w2 = PX * SAR.class2 * f;
  return (
    text(16, 24, head, "h", "start") +
    track(80, 0, "Class 3") +
    track(140, 0, "Class 2") +
    rect(TX, 80, Math.max(w3, 0.1), 26, "act", 4) +
    rect(TX, 140, Math.max(w2, 0.1), 26, "bluebox", 4) +
    line(TX + PX * SAR.class3, 62, TX + PX * SAR.class3, 180, "wire dash") +
    text(TX + PX * SAR.class3, 56, SAR.class3 + "%", "sm b") +
    text(TX + PX * SAR.class2, 56, SAR.class2 + "%", "sm b") +
    text(
      TX + w3 + 10,
      98,
      f === 1 ? "최대 " + SAR.class3 + "%" : "",
      "b",
      "start"
    ) +
    text(
      TX + w2 + 10,
      158,
      f === 1 ? "최대 " + SAR.class2 + "%" : "",
      "b",
      "start"
    )
  );
};

const IN: Box[] = [
  [30, 42, 140, 52],
  [30, 108, 140, 52],
  [30, 174, 140, 52],
];
const SK: Box = [470, 75, 170, 60];
const LG: Box = [470, 165, 170, 56];
const WF: Pt[][] = [
  [
    [178, 68],
    [462, 98],
  ],
  [
    [178, 134],
    [462, 118],
  ],
  [
    [178, 200],
    [462, 193],
  ],
];

const strong = (head: string, k: N, lg: N, over = "") =>
  text(16, 24, head, "h", "start") +
  WF.map(w => line(w[0][0], w[0][1], w[1][0], w[1][1], "wire faint")).join("") +
  node(IN[0], "얼굴 인식", { sub: "Class 2" }) +
  node(IN[1], "지문", { sub: "Class 3" }) +
  node(IN[2], "PIN", { sub: "폴백" }) +
  node(SK, "STRONG 키", { cls: "off", sub: "잠김", ...k }) +
  node(LG, "로그인", lg) +
  over;

export const viz: NetViz = {
  title: "생체 인증 강도에 따라 키가 열리는지가 갈립니다",
  label:
    "스푸핑 수용률 상한 막대, Class 3 인증은 Keystore 앱 인증 키를 열고 Class 2 는 열지 못하는 모습, STRONG 으로 묶은 키에서 얼굴 Class 2 점은 튕기고 지문 Class 3 점은 키를 열며 PIN 으로 폴백하는 모습",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const H1 = "스푸핑 공격 수용률(SAR) 상한";
    const s1 = [...tween(8, f => sar(H1, f)), sar(H1, 1)];

    const C3: N = { tag: "Class 3", sub: "생체 인증" };
    const H2 = "Class 3 인증";
    const s2 = [
      ...mv(SP, 4).map(p => lane(H2, C3, {}, {}, dot(p))),
      lane(H2, C3, { cls: "cmp" }, {}),
      ...mv(PKY, 4).map(p => lane(H2, C3, { cls: "cmp" }, {}, dot(p))),
      lane(H2, C3, { cls: "cmp" }, { cls: "cmp", sub: "열림" }),
    ];

    const C2: N = { tag: "Class 2", sub: "생체 인증" };
    const H3 = "Class 2 인증";
    const x2 = text(412, 112, "×", "b hot");
    const s3 = [
      ...mv(SP, 4).map(p => lane(H3, C2, {}, {}, dot(p, "bluebox"))),
      lane(H3, C2, { cls: "cmp" }, {}),
      ...mv(BOUNCE, 3).map(p =>
        lane(H3, C2, { cls: "cmp" }, {}, dot(p, "bluebox"))
      ),
      ...mv([BOUNCE[1], BOUNCE[0]], 3).map(p =>
        lane(H3, C2, { cls: "cmp" }, {}, dot(p, "bluebox") + x2)
      ),
      lane(H3, C2, { cls: "cmp" }, { tag: "키 잠긴 채", hot: true }, x2),
    ];

    const H4 = "STRONG 으로 묶은 키 (예시)";
    const x4 = text(446, 90, "×", "b hot");
    const open: N = { cls: "cmp", sub: "열림" };
    const s4 = [
      ...mv(WF[0], 5).map(p => strong(H4, {}, {}, dot(p, "bluebox"))),
      ...mv([WF[0][1], [380, 90]], 3).map(p =>
        strong(H4, {}, {}, dot(p, "bluebox") + x4)
      ),
      ...mv(WF[1], 5).map(p => strong(H4, {}, {}, dot(p, "act"))),
      strong(H4, open, {}),
      ...mv(WF[2], 5).map(p => strong(H4, open, {}, dot(p, "act"))),
      strong(H4, open, { cls: "cmp" }),
    ];
    return [
      sc("Class 3 의 스푸핑 수용률 상한은 7%, Class 2 는 20% 입니다.", s1),
      sc("Class 3 인증은 프롬프트를 지나 Keystore 앱 인증 키를 엽니다.", s2),
      sc("Class 2 인증은 프롬프트까지만 닿고 키는 열리지 않습니다.", s3),
      sc(
        "얼굴 점은 STRONG 키에서 튕기고, 지문 점은 키를 열며, PIN 은 폴백으로 로그인합니다.",
        s4
      ),
    ];
  },
};
