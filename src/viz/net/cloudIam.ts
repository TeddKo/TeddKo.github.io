import {
  arrow,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, dot, head, mix, mk, nb, type P } from "./cloudKit.ts";

export const SCOPES = ["관리 그룹", "구독", "리소스 그룹", "리소스"];

const U: P = [90, 130];
const BUCKET: P = [590, 130];
const GATE_X = 340;

const gate = (open: boolean) =>
  open
    ? rect(GATE_X - 5, 88, 10, 30, "off", 2) +
      rect(GATE_X - 5, 142, 10, 30, "off", 2)
    : rect(GATE_X - 5, 88, 10, 84, "act", 2);

const awsFrame = (
  req: P | null,
  state: "none" | "deny" | "allow",
  policy: P | null,
  bucketOn = false
) =>
  head("AWS") +
  (req ? dot(req, "bluebox") : "") +
  gate(state === "allow") +
  nb(U[0], U[1], 100, 40, "사용자", policy && policy[1] >= 98 ? "cmp" : "box") +
  nb(BUCKET[0], BUCKET[1], 100, 40, "S3 버킷", bucketOn ? "cmp" : "box") +
  (policy ? chip(policy, "JSON 정책") : "") +
  (state === "deny" ? text(GATE_X, 76, "거부", "b hot") : "") +
  (state === "allow" ? text(GATE_X, 76, "허용", "b blue") : "");

const aws = (): string[] => {
  const s: P = [U[0] + 50, U[1]];
  const hit: P = [GATE_X - 14, U[1]];
  const polFrom: P = [U[0], 50];
  const polTo: P = [U[0], 98];
  return [
    ...tween(2, t => awsFrame(mix(s, hit, t), "none", null)),
    ...tween(3, t =>
      awsFrame(
        mix(hit, [hit[0] - 160, hit[1]], t),
        t === 1 ? "deny" : "none",
        null
      )
    ),
    ...tween(2, t => awsFrame(null, "deny", mix(polFrom, polTo, t))),
    ...tween(4, t =>
      awsFrame(
        t === 1 ? null : mix(s, [BUCKET[0] - 50, BUCKET[1]], t),
        "allow",
        polTo,
        t === 1
      )
    ),
  ];
};

const A_USER: P = [135, 125];
const B_ROLE: P = [545, 95];
const B_RES: P = [545, 165];

const roleFrame = (req: P | null, roleOn: boolean, resOn: boolean) =>
  head("AssumeRole") +
  rect(20, 40, 230, 170, "panel", 8) +
  text(135, 60, "계정 A", "sm mut") +
  rect(430, 40, 230, 170, "panel", 8) +
  text(545, 60, "계정 B", "sm mut") +
  line(A_USER[0] + 50, A_USER[1], B_ROLE[0] - 50, B_ROLE[1], "wire dash") +
  arrow(B_ROLE[0], B_ROLE[1] + 18, B_RES[0], B_RES[1] - 20, "wire") +
  (req ? dot(req, "bluebox") : "") +
  nb(A_USER[0], A_USER[1], 100, 40, "사용자") +
  nb(
    B_ROLE[0],
    B_ROLE[1],
    100,
    36,
    "역할",
    roleOn ? "cmp" : "box",
    roleOn ? "b hot" : "b"
  ) +
  nb(B_RES[0], B_RES[1], 100, 40, "S3 버킷", resOn ? "cmp" : "box") +
  text(B_ROLE[0] + 58, B_ROLE[1] + 4, "권한 묶음", "sm mut", "start");

const role = (): string[] => [
  ...tween(4, t =>
    roleFrame(
      t === 1
        ? null
        : mix([A_USER[0] + 50, A_USER[1]], [B_ROLE[0] - 50, B_ROLE[1]], t),
      t === 1,
      false
    )
  ),
  ...tween(3, t =>
    roleFrame(
      t === 1
        ? null
        : mix([B_ROLE[0], B_ROLE[1] + 18], [B_RES[0], B_RES[1] - 20], t),
      true,
      t === 1
    )
  ),
];

const AZ_TOP = [120, 340, 560];
const AZ_NAMES = ["보안 주체", "역할 정의", "스코프"];
const CENTER: P = [340, 180];

const assignFrame = (d: P[], on: boolean) =>
  head("Azure") +
  AZ_TOP.map(x => line(x, 82, 340, 160, "wire faint")).join("") +
  d.map(p => dot(p)).join("") +
  AZ_TOP.map((x, i) => nb(x, 62, 150, 36, AZ_NAMES[i])).join("") +
  nb(
    CENTER[0],
    CENTER[1],
    150,
    40,
    "역할 할당",
    on ? "cmp" : "box",
    on ? "b hot" : "b"
  );

const assign = (): string[] => [
  ...tween(4, t =>
    assignFrame(
      t === 1 ? [] : AZ_TOP.map(x => mix([x, 82], [340, 160], t)),
      t === 1
    )
  ),
  assignFrame([], true),
];

const SX = [120, 280, 440, 600];

const scopeFrame = (lit: number, dotP: P | null, bar: number, deny: number) =>
  head("Azure 역할 할당") +
  SX.slice(0, 3)
    .map((x, i) => arrow(x + 65, 80, SX[i + 1] - 65, 80, "wire"))
    .join("") +
  (dotP ? dot(dotP) : "") +
  SX.map((x, i) =>
    nb(
      x,
      80,
      130,
      40,
      SCOPES[i],
      i === 1 ? "act" : i > 1 && i <= lit ? "cmp" : "box",
      i === 1 ? "b inv" : "b"
    )
  ).join("") +
  rect(540, 150, 120, 18, "panel", 3) +
  (bar > 0 ? rect(540, 150, Math.min(bar, 60), 18, "act", 3) : "") +
  (bar > 60 ? rect(600, 150, bar - 60, 18, "bluebox", 3) : "") +
  text(600, 186, "합산", "sm mut") +
  (deny > 0
    ? rect(540, 150, 120, 18, "off", 3) +
      chip([600, lerpY(deny)], "deny assignment", "off", "sm b") +
      (deny >= 1 ? text(600, 210, "차단", "b hot") : "")
    : "");

const lerpY = (t: number) => 110 + (150 - 110) * t;

const scope = (): string[] => [
  ...tween(3, t =>
    scopeFrame(
      t < 0.5 ? 1 : t < 1 ? 2 : 3,
      t === 1 ? null : mix([SX[1], 80], [SX[3], 80], t),
      0,
      0
    )
  ),
  ...[60, 120].map(b => scopeFrame(3, null, b, 0)),
  ...tween(2, t => scopeFrame(3, null, 120, t)),
];

const G_ORG: P = [340, 48];
const G_PRJ: P[] = [
  [200, 112],
  [480, 112],
];
const G_RES: P[] = [
  [200, 176],
  [480, 176],
];

const gcpFrame = (d: P[], prjOn: boolean, resOn: boolean, bar: number) =>
  head("GCP") +
  G_PRJ.map(p => line(340, 65, p[0], p[1] - 17)).join("") +
  G_PRJ.map((p, i) =>
    line(p[0], p[1] + 17, G_RES[i][0], G_RES[i][1] - 17)
  ).join("") +
  d.map(p => dot(p)).join("") +
  nb(G_ORG[0], G_ORG[1], 160, 34, "조직 · Network Admin", "cmp", "sm b hot") +
  G_PRJ.map(p =>
    nb(p[0], p[1], 110, 34, "프로젝트", prjOn ? "cmp" : "box")
  ).join("") +
  G_RES.map(p => nb(p[0], p[1], 110, 34, "리소스", resOn ? "cmp" : "box")).join(
    ""
  ) +
  rect(560, 168, 90, 16, "panel", 3) +
  (bar > 0 ? rect(560, 168, 45, 16, "bluebox", 3) : "") +
  (bar > 1 ? rect(605, 168, 45, 16, "act", 3) : "") +
  text(605, 204, "직접 + 상속", "sm mut");

const gcp = (): string[] => [
  ...tween(3, t =>
    gcpFrame(t === 1 ? [] : G_PRJ.map(p => mix(G_ORG, p, t)), t === 1, false, 0)
  ),
  ...tween(3, t =>
    gcpFrame(
      t === 1 ? [] : G_RES.map((r, i) => mix(G_PRJ[i], r, t)),
      true,
      t === 1,
      0
    )
  ),
  gcpFrame([], true, true, 1),
  gcpFrame([], true, true, 2),
];

export const viz: NetViz = {
  title: "AWS, Azure, GCP 의 IAM 표현 방식",
  label:
    "AWS 는 JSON 정책과 AssumeRole, Azure 는 보안 주체와 역할 정의와 스코프로 이루어진 역할 할당, GCP 는 리소스 계층을 따라 내려오는 정책으로 권한을 정하는 방식",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    return [
      mk(
        "정책이 없으면 요청이 되돌아오고, JSON 정책을 붙이면 통과합니다.",
        aws(),
        130
      ),
      mk(
        "다른 계정의 사용자가 역할을 맡아 그 권한으로 접근합니다.",
        role(),
        140
      ),
      mk(
        "보안 주체, 역할 정의, 스코프가 모여 역할 할당이 됩니다.",
        assign(),
        160
      ),
      mk(
        "할당은 아래 층으로 내려가 합산되고 deny assignment 가 막습니다.",
        scope(),
        160
      ),
      mk(
        "조직에서 준 정책이 아래로 내려가 직접 붙은 정책과 합쳐집니다.",
        gcp(),
        130
      ),
    ];
  },
};
