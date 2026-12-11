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

export const USABLE_AFTER_NEW_FINGERPRINT = {
  ".biometryCurrentSet": false,
  ".biometryAny": true,
};

const NF: Box = [30, 100, 110, 56];
const SETN: Box = [230, 100, 140, 56];
const KEYN: Box = [470, 100, 150, 56];
const NFP: Pt[] = [
  [148, 128],
  [222, 128],
];
const TRY: Pt[] = [
  [378, 128],
  [458, 128],
];
const BACK: Pt[] = [
  [458, 128],
  [400, 128],
];
const OK: N = { cls: "cmp", sub: "사용 가능" };
const NO: N = { cls: "off", sub: "사용 불가" };

const row = (head: string, n: number, key: N, mark: boolean, over = "") =>
  text(16, 24, head, "h mono", "start") +
  line(148, 128, 222, 128, "wire faint") +
  line(378, 128, 462, 128, "wire faint") +
  node(NF, "새 지문") +
  node(SETN, "등록 집합") +
  Array.from({ length: n }, (_, i) =>
    circle(
      SETN[0] + SETN[2] / 2 + (i - (n - 1) / 2) * 22,
      SETN[1] + 40,
      7,
      n > 1 && i === n - 1 ? "act" : "box"
    )
  ).join("") +
  node(KEYN, "개인키", key) +
  (mark ? arrow(378, 128, 452, 128, "wire hot") : "") +
  over;

const BIO: Box = [30, 50, 130, 52];
const PASS: Box = [30, 150, 130, 52];
const KEYP: Box = [470, 100, 150, 56];
const WB: Pt[] = [
  [168, 76],
  [462, 116],
];
const WP: Pt[] = [
  [168, 176],
  [462, 140],
];
const presence = (head: string, key: N, over = "") =>
  text(16, 24, head, "h mono", "start") +
  line(WB[0][0], WB[0][1], WB[1][0], WB[1][1], "wire faint") +
  line(WP[0][0], WP[0][1], WP[1][0], WP[1][1], "wire faint") +
  node(BIO, "생체 인증") +
  node(PASS, "패스코드") +
  node(KEYP, "개인키", { cls: "off", sub: "잠김", ...key }) +
  over;

const LAB: Box = [30, 0, 120, 50];
const LPS: Box = [530, 0, 120, 50];
const lane = (y: number, name: string, bio: N, pass: N) =>
  text(30, y - 10, name, "sm b mono", "start") +
  line(158, y + 25, 522, y + 25, "wire faint") +
  node([LAB[0], y, LAB[2], LAB[3]], "생체 인증", bio) +
  node([LPS[0], y, LPS[2], LPS[3]], "패스코드", pass);
const policy = (pass2: N, over = "") =>
  text(16, 24, "LAContext 정책", "h", "start") +
  lane(
    70,
    ".deviceOwnerAuthenticationWithBiometrics",
    { sub: "실패" },
    { cls: "off" }
  ) +
  lane(165, ".deviceOwnerAuthentication", { sub: "실패" }, pass2) +
  over;

export const viz: NetViz = {
  title: "iOS 키 접근 제어 플래그와 LAContext 정책",
  label:
    "새 지문 등록 뒤 biometryCurrentSet 키는 사용 불가이고 biometryAny 키는 통과하는 모습, userPresence 키가 생체 인증과 패스코드로 열리는 모습, deviceOwnerAuthenticationWithBiometrics 정책은 패스코드로 내려가지 않고 deviceOwnerAuthentication 정책은 내려가는 모습",
  W: 680,
  H: 262,
  scenes(): Scene[] {
    const cs = USABLE_AFTER_NEW_FINGERPRINT[".biometryCurrentSet"] ? OK : NO;
    const H1 = ".biometryCurrentSet";
    const s1 = [
      ...mv(NFP, 4).map(p => row(H1, 1, OK, false, dot(p))),
      row(H1, 2, OK, false),
      row(H1, 2, OK, true),
      row(H1, 2, cs, true),
      ...mv(TRY, 3).map(p =>
        row(
          H1,
          2,
          cs,
          false,
          dot(p, "bluebox") + text(420, 112, "생체 인증", "sm b")
        )
      ),
      ...mv(BACK, 3).map(p =>
        row(
          H1,
          2,
          cs,
          false,
          dot(p, "bluebox") +
            text(420, 112, "생체 인증", "sm b") +
            text(440, 150, "×", "b hot")
        )
      ),
      row(H1, 2, cs, false, text(440, 150, "×", "b hot")),
    ];

    const ca = USABLE_AFTER_NEW_FINGERPRINT[".biometryAny"] ? OK : NO;
    const H2 = ".biometryAny";
    const s2 = [
      ...mv(NFP, 4).map(p => row(H2, 1, OK, false, dot(p))),
      row(H2, 2, OK, false),
      row(H2, 2, ca, false),
      ...mv(TRY, 4).map(p =>
        row(
          H2,
          2,
          ca,
          false,
          dot(p, "bluebox") + text(420, 112, "생체 인증", "sm b")
        )
      ),
      row(H2, 2, { cls: "cmp", sub: "열림" }, false),
      row(H2, 2, { cls: "cmp", sub: "열림" }, false),
    ];

    const H3 = ".userPresence";
    const opened: N = { cls: "cmp", sub: "열림" };
    const s3 = [
      ...mv(WB, 5).map(p => presence(H3, {}, dot(p, "bluebox"))),
      presence(H3, opened),
      presence(H3, {}),
      ...mv(WP, 5).map(p => presence(H3, {}, dot(p, "act"))),
      presence(H3, opened),
    ];

    const route = (y: number): Pt[] => [
      [158, y + 25],
      [522, y + 25],
    ];
    const lower = mv(route(165), 9);
    const x4 = text(345, 88, "×", "b hot");
    const s4 = [
      ...mv(
        [
          [158, 95],
          [340, 95],
        ],
        6
      ).map((p, i) => policy({}, dot(p, "bluebox") + dot(lower[i], "bluebox"))),
      ...mv(
        [
          [340, 95],
          [158, 95],
        ],
        3
      ).map((p, i) =>
        policy({}, dot(p, "bluebox") + x4 + dot(lower[6 + i], "bluebox"))
      ),
      policy({ cls: "cmp" }, x4),
    ];

    return [
      sc(
        "새 지문이 등록되면 biometryCurrentSet 키는 생체 인증을 받아도 쓸 수 없습니다.",
        s1
      ),
      sc(
        "biometryAny 키는 등록 내용이 바뀌어도 생체 인증이 되면 열립니다.",
        s2
      ),
      sc("userPresence 키는 생체 인증과 패스코드 어느 쪽으로도 열립니다.", s3),
      sc(
        "위쪽 정책은 생체 인증이 실패해도 패스코드로 내려가지 않고, 아래쪽 정책은 내려갑니다.",
        s4
      ),
    ];
  },
};
