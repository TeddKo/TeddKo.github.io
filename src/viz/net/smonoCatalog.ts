import { lerp, rect, text, tween, type NetViz, type Scene } from "./svg.ts";
import { along, box, chip, clamp01, type Pt } from "./smonoKit.ts";

const SECTIONS = ["[versions]", "[libraries]", "[bundles]", "[plugins]"];
const N = 8;
const sc = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 120,
  caption,
});

const sections = tween(
  N,
  t =>
    box(250, 14, 180, 40, "libs.versions.toml", "box", "", "mono b") +
    SECTIONS.map((s, i) => {
      const x = 20 + i * 165;
      const [cx, cy] = along(
        [
          [340, 56],
          [x + 75, 130],
        ] as Pt[],
        t
      );
      return (
        box(x, 130, 150, 44, s, t >= 1 ? "cmp" : "box", "", "mono b") +
        (t < 1 ? chip(cx, cy, "항목", "bluebox") : "")
      );
    }).join("")
);

const ref = tween(N, t => {
  const ask = along(
    [
      [360, 96],
      [236, 96],
    ] as Pt[],
    clamp01(t / 0.5)
  );
  const val = along(
    [
      [236, 96],
      [360, 96],
      [515, 150],
    ] as Pt[],
    clamp01((t - 0.5) / 0.5)
  );
  return (
    box(
      20,
      70,
      190,
      52,
      "[versions]",
      t >= 0.5 ? "cmp" : "box",
      'kotlin = "2.2.21"',
      "mono b"
    ) +
    box(
      370,
      70,
      290,
      52,
      "[libraries]",
      t >= 1 ? "cmp" : "box",
      "kotlin-gradle-plugin",
      "mono b"
    ) +
    (t <= 0.5
      ? chip(ask[0], ask[1], "version.ref", "act")
      : chip(val[0], val[1], "2.2.21", "bluebox"))
  );
});

const alias = tween(N, t => {
  const [x, y] = along(
    [
      [160, 96],
      [520, 96],
    ] as Pt[],
    t
  );
  const label = t < 0.5 ? "spring-boot-starter-web" : "spring.boot.starter.web";
  return (
    box(10, 70, 200, 52, "[libraries]", "box", "별칭", "mono b") +
    box(470, 70, 200, 52, "libs.", "cmp", "접근자", "mono b") +
    (t < 1
      ? chip(x, y + 40, label, "bluebox")
      : chip(570, 150, "libs.spring.boot.starter.web", "act"))
  );
});

const bom = tween(N, t => {
  const [x, y] = along(
    [
      [500, 96],
      [210, 96],
    ] as Pt[],
    t
  );
  return (
    box(
      20,
      70,
      200,
      52,
      "spring-boot-starter-web",
      "box",
      t >= 1 ? "" : "버전 없음",
      "mono b"
    ) +
    box(
      460,
      70,
      200,
      52,
      "Boot BOM",
      "cmp",
      "io.spring.dependency-management"
    ) +
    (t < 1 ? chip(x, y - 20, "3.5.11", "act") : chip(120, 150, "3.5.11", "act"))
  );
});

const shared = tween(N, t => {
  const names = ["order-api", "admin-api", "domain-core"];
  return (
    box(250, 14, 180, 40, "libs.versions.toml", "cmp", "", "mono b") +
    names
      .map((m, i) => {
        const [x, y] = along(
          [
            [340, 56],
            [120 + i * 220, 140],
          ] as Pt[],
          t
        );
        return (
          box(20 + i * 220, 150, 200, 44, m, t >= 1 ? "cmp" : "box") +
          (t < 1 ? chip(x, y, "libs", "bluebox") : "")
        );
      })
      .join("")
  );
});

export const viz: NetViz = {
  title: "버전 카탈로그 한 파일로 모든 모듈의 의존성 버전을 맞춘다",
  label:
    "libs.versions.toml 의 네 섹션, version.ref 참조, 별칭이 접근자가 되는 변환, Boot BOM 이 맞추는 스타터 버전, 모든 모듈이 같은 카탈로그를 쓰는 과정",
  W: 680,
  H: 210,
  scenes(): Scene[] {
    return [
      sc(
        sections,
        "libs.versions.toml 은 [versions], [libraries], [bundles], [plugins] 네 섹션으로 나뉩니다."
      ),
      sc(
        ref,
        "[libraries] 의 항목은 version.ref 로 [versions] 의 값을 가리킵니다."
      ),
      sc(
        alias,
        "별칭의 대시가 점으로 바뀌어 spring-boot-starter-web 은 접근자 libs.spring.boot.starter.web 이 됩니다."
      ),
      sc(
        bom,
        "버전을 적지 않은 스타터는 io.spring.dependency-management 플러그인이 Boot 의 BOM 으로 버전을 맞춥니다."
      ),
      sc(
        shared,
        "카탈로그는 빌드의 모든 프로젝트에 보이므로 앱과 라이브러리가 같은 버전을 씁니다."
      ),
    ];
  },
};
