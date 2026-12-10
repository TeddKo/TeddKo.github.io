import { arrow, tween, type NetViz, type Scene } from "./svg.ts";
import { along, box, chip, clamp01, type Pt } from "./smonoKit.ts";

export const RULES: [string, string][] = [
  ["*", "@example-org/platform"],
  ["/apps/order-api/", "@example-org/order-team"],
  ["/libs/domain-core/", "@example-org/order-team @example-org/platform"],
  ["/build-logic/", "@example-org/platform"],
];

/** 마지막으로 일치한 패턴이 우선한다. */
export const owners = (path: string): string => {
  let hit = "";
  for (const [pat, o] of RULES)
    if (pat === "*" || ("/" + path).startsWith(pat)) hit = o;
  return hit;
};

const N = 10;
const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 120,
  caption,
});

const BX = [20, 250, 480];
const find = tween(8, t => {
  const [x, y] = along(
    [
      [30, 150],
      [BX[0] + 90, 150],
    ] as Pt[],
    clamp01(t / 0.7)
  );
  const done = t >= 0.7;
  return (
    [".github/CODEOWNERS", "저장소 루트", "docs/"]
      .map((l, i) =>
        box(
          BX[i],
          50,
          180,
          64,
          l,
          i === 0 ? (done ? "cmp" : "box") : done ? "off" : "box",
          done ? (i === 0 ? "사용" : "무시") : "",
          i === 0 ? "mono b" : "b"
        )
      )
      .join("") +
    arrow(202, 82, 248, 82, "wire faint") +
    arrow(432, 82, 478, 82, "wire faint") +
    chip(x, y, "탐색", "act")
  );
});

const FILE = "libs/domain-core/Order.kt";
const match = tween(N, t => {
  const row = Math.min(3, Math.floor(t * 4 - 0.001));
  const rowsSvg = RULES.map(([p, o], i) => {
    const seen = i <= row;
    const m =
      owners(FILE.slice(0)) !== "" && (p === "*" || ("/" + FILE).startsWith(p));
    const cls =
      t >= 1 ? (i === 2 ? "cmp" : "box") : seen && m ? "bluebox" : "box";
    return box(
      10,
      50 + i * 44,
      400,
      36,
      p,
      cls === "bluebox" ? "cmp" : cls,
      "",
      "mono b"
    );
  }).join("");
  const [x, y] = along(
    [
      [420, 50 + 18],
      [420, 50 + 3 * 44 + 18],
    ] as Pt[],
    Math.min(1, t)
  );
  return (
    rowsSvg +
    (t < 1
      ? chip(x + 60, y, "Order.kt", "act")
      : chip(535, 50 + 2 * 44 + 18, "order-team", "bluebox") +
        chip(618, 50 + 2 * 44 + 18, "platform", "bluebox"))
  );
});

const pr = tween(N, t => {
  const a = along(
    [
      [130, 80],
      [430, 100],
    ] as Pt[],
    clamp01(t / 0.4)
  );
  const b = along(
    [
      [130, 160],
      [300, 160],
    ] as Pt[],
    clamp01(t / 0.4)
  );
  const c = along(
    [
      [300, 160],
      [430, 125],
    ] as Pt[],
    clamp01((t - 0.6) / 0.4)
  );
  return (
    box(20, 50, 100, 60, "PR", "box") +
    box(20, 130, 100, 60, "초안 PR", t >= 0.6 ? "box" : "off") +
    box(
      440,
      60,
      220,
      100,
      "코드 소유자",
      t >= 0.4 ? "cmp" : "box",
      t >= 1 ? "알림 도착" : t >= 0.4 ? "리뷰 요청" : ""
    ) +
    (t <= 0.4 ? chip(a[0], a[1], "요청", "bluebox") : "") +
    (t < 0.6
      ? chip(b[0], b[1], "초안", "off")
      : t < 1
        ? chip(c[0], c[1], "준비 완료", "act")
        : "")
  );
});

const gate = tween(N, t => {
  const [x, y] = along(
    [
      [430, 130],
      [210, 130],
    ] as Pt[],
    clamp01((t - 0.3) / 0.7)
  );
  return (
    box(
      20,
      100,
      180,
      60,
      "PR",
      t >= 1 ? "cmp" : "off",
      t >= 1 ? "승인됨" : "병합 막힘"
    ) +
    box(440, 100, 220, 60, "코드 소유자", "box") +
    (t >= 0.15 ? chip(340, 40, "Require review from Code Owners", "act") : "") +
    (t >= 0.3 && t < 1 ? chip(x, y, "승인", "bluebox") : "")
  );
});

export const viz: NetViz = {
  title: "CODEOWNERS 는 경로별 소유자에게 리뷰를 요청한다",
  label:
    "CODEOWNERS 파일을 처음 발견한 위치에서 읽고, 마지막 일치 패턴이 소유자를 정하며, 소유 코드 PR 에 리뷰 요청이 가고, 승인으로 병합 요구가 충족되는 과정",
  W: 680,
  H: 220,
  scenes(): Scene[] {
    return [
      sc(
        find,
        ".github/, 저장소 루트, docs/ 중 한 곳에 두며 GitHub 는 이 순서로 처음 발견한 파일을 씁니다."
      ),
      sc(
        match,
        "패턴이 겹치면 마지막으로 일치한 패턴이 우선하므로 넓은 규칙을 위에, 좁은 규칙을 아래에 둡니다."
      ),
      sc(
        pr,
        "소유 코드를 수정하는 PR 은 자동 리뷰 요청을 보내고, 초안 PR 은 준비 완료로 바꿀 때 알림을 보냅니다."
      ),
      sc(gate, "나열된 소유자 중 한 명이 승인하면 병합 요구가 충족됩니다."),
    ];
  },
};
