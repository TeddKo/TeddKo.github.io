import { line, path, text, tween, type NetViz, type Scene } from "./svg.ts";
import { chip, dot, head, mix, mk, nb, type P } from "./cloudKit.ts";

export const LEVELS = {
  aws: ["Organizations", "OU", "계정"],
  azure: ["Entra 테넌트", "루트 관리 그룹", "관리 그룹", "구독", "리소스 그룹"],
  gcp: ["조직", "폴더", "프로젝트"],
};
/** Azure 관리 그룹이 중첩될 수 있는 최대 깊이. */
export const MG_DEPTH = 6;

const down = (a: P, b: P) => line(a[0], a[1] + 17, b[0], b[1] - 17);

const A_ORG: P = [340, 52];
const A_OU: P[] = [
  [210, 118],
  [470, 118],
];
const A_ACC: P[] = [
  [150, 184],
  [270, 184],
  [410, 184],
  [530, 184],
];

const awsFrame = (d: P[], ouLit: boolean, accLit: boolean) =>
  head("AWS") +
  A_OU.map(o => down(A_ORG, o)).join("") +
  A_ACC.map((a, i) => down(A_OU[i >> 1], a)).join("") +
  d.map(p => dot(p)).join("") +
  text(268, 56, "SCP", "b hot", "end") +
  nb(A_ORG[0], A_ORG[1], 120, 34, LEVELS.aws[0]) +
  A_OU.map(o =>
    nb(o[0], o[1], 90, 34, LEVELS.aws[1], ouLit ? "cmp" : "box")
  ).join("") +
  A_ACC.map(a =>
    nb(a[0], a[1], 100, 34, LEVELS.aws[2], accLit ? "cmp" : "box")
  ).join("") +
  text(340, 228, "권한 · 보안 · 비용 · 워크로드", "sm mut");

const Z_T: P = [340, 50];
const Z_R: P = [340, 104];
const Z_S: P[] = [
  [180, 158],
  [340, 158],
  [500, 158],
];
const Z_G: P[] = Z_S.map(s => [s[0], 208]);

const azureFrame = (
  d: P[],
  rootLit: boolean,
  subLit: boolean,
  rgLit: boolean,
  dir: P | null = null
) =>
  head("Azure") +
  line(340, 67, 340, 87) +
  Z_S.map(s => line(340, 121, s[0], 141)).join("") +
  Z_S.map(s => line(s[0], 175, s[0], 195)).join("") +
  d.map(p => dot(p)).join("") +
  nb(Z_T[0], Z_T[1], 140, 34, LEVELS.azure[0]) +
  nb(Z_R[0], Z_R[1], 140, 34, LEVELS.azure[1], rootLit ? "cmp" : "box") +
  text(258, 108, "ID = 테넌트 ID", "sm mut", "end") +
  Z_S.map(s =>
    nb(s[0], s[1], 110, 34, LEVELS.azure[3], subLit ? "cmp" : "box")
  ).join("") +
  Z_G.map(g =>
    nb(g[0], g[1], 110, 26, LEVELS.azure[4], rgLit ? "cmp" : "box", "sm b")
  ).join("") +
  (dir ? chip(dir, "사용자 디렉터리") : "");

const DIR_A: P = [470, 50];
const DIR_B: P = [470, 104];

const dx = (i: number) => 60 + 90 * i;
const dy = (i: number) => 45 + 28 * i;

const depthFrame = (k: number) => {
  let g = head("Azure 관리 그룹 중첩");
  for (let i = 0; i < k; i++)
    g += path(`M ${dx(i)} ${dy(i) + 13} V ${dy(i + 1)} H ${dx(i + 1) - 50}`);
  for (let i = 0; i <= k; i++)
    g += nb(
      dx(i),
      dy(i),
      100,
      26,
      i ? LEVELS.azure[2] : LEVELS.azure[1],
      i === k ? "cmp" : "box",
      i === k ? "b hot" : "b"
    );
  return (
    g +
    text(24, 176, "중첩 깊이", "sm mut", "start") +
    text(24, 198, k + " / " + MG_DEPTH, "h hot", "start")
  );
};

const G_ORG: P = [340, 50];
const G_FOLD: P = [340, 112];
const G_PRJ: P[] = [
  [240, 178],
  [440, 178],
];

const gcpFrame = (ox: number, tied: boolean) =>
  head("Google Cloud") +
  down(G_ORG, G_FOLD) +
  G_PRJ.map(p => down(G_FOLD, p)).join("") +
  (tied ? line(240, 195, ox, 218, "wire dash") : "") +
  dot([ox, 218], "bluebox", 7) +
  text(ox + 12, 222, "소유자", "sm mut", "start") +
  nb(G_ORG[0], G_ORG[1], 120, 34, LEVELS.gcp[0]) +
  nb(G_FOLD[0], G_FOLD[1], 150, 34, LEVELS.gcp[1] + " (선택)", "soft") +
  nb(G_PRJ[0][0], G_PRJ[0][1], 130, 34, LEVELS.gcp[2], "cmp") +
  nb(G_PRJ[1][0], G_PRJ[1][1], 130, 34, LEVELS.gcp[2]);

const NAMES = ["AWS", "Azure", "Google Cloud"];
const ROW_Y = [62, 130, 198];
const cx = (j: number) => 168 + j * 114;

const compareFrame = (t: number) => {
  let g = head("계층을 끝까지 내려가면");
  const rows = [LEVELS.aws, LEVELS.azure, LEVELS.gcp];
  rows.forEach((lv, r) => {
    const y = ROW_Y[r];
    const last = cx(lv.length - 1);
    const x = cx(0) + (last - cx(0)) * t;
    g += text(16, y + 4, NAMES[r], "b", "start");
    g += line(cx(0), y + 26, last, y + 26, "wire faint");
    g += dot([x, y + 26]);
    lv.forEach((n, j) => {
      if (j) g += line(cx(j) - 64, y, cx(j) - 50, y);
      g += nb(cx(j), y, 100, 32, n, cx(j) <= x + 0.5 ? "cmp" : "box");
    });
  });
  return g;
};

export const viz: NetViz = {
  title: "AWS, Azure, Google Cloud 가 리소스를 묶는 계층",
  label:
    "AWS 는 Organizations 아래 OU 와 계정, Azure 는 Entra 테넌트 아래 관리 그룹과 구독과 리소스 그룹, Google Cloud 는 조직 아래 폴더와 프로젝트로 리소스를 묶는 계층",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    return [
      mk(
        "AWS 는 Organizations 에서 건 SCP 가 OU 를 거쳐 계정까지 내려갑니다.",
        [
          ...tween(3, t =>
            awsFrame(
              t === 1 ? [] : A_OU.map(o => mix(A_ORG, o, t)),
              t === 1,
              false
            )
          ),
          ...tween(3, t =>
            awsFrame(
              t === 1 ? [] : A_ACC.map((a, i) => mix(A_OU[i >> 1], a, t)),
              true,
              t === 1
            )
          ),
        ]
      ),
      mk("모든 구독이 같은 Entra 테넌트의 디렉터리를 신뢰합니다.", [
        ...tween(2, t =>
          azureFrame(
            t === 1 ? [] : [mix(Z_T, Z_R, t)],
            t === 1,
            false,
            false,
            mix(DIR_A, DIR_B, t)
          )
        ),
        ...tween(3, t =>
          azureFrame(
            t === 1 ? [] : Z_S.map(s => mix(Z_R, s, t)),
            true,
            t === 1,
            false,
            DIR_B
          )
        ),
        ...tween(2, t =>
          azureFrame(
            t === 1 ? [] : Z_G.map((g, i) => mix(Z_S[i], g, t)),
            true,
            true,
            t === 1,
            DIR_B
          )
        ),
      ]),
      mk(
        "관리 그룹은 루트 아래로 최대 " + MG_DEPTH + "단계까지 중첩됩니다.",
        Array.from({ length: MG_DEPTH + 1 }, (_, k) => depthFrame(k)),
        200
      ),
      mk(
        "GCP 는 프로젝트 소유자가 떠나도 프로젝트가 조직 아래에 남습니다.",
        tween(6, t => gcpFrame(240 - 200 * t, t < 0.6)),
        160
      ),
      mk(
        "맨 아래 격리 단위는 계정, 리소스 그룹, 프로젝트입니다.",
        tween(7, compareFrame),
        150
      ),
    ];
  },
};
