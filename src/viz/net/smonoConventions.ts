import {
  arrow,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, box, chip, clamp01, stag, type Pt } from "./smonoKit.ts";

const MODS = [
  "order-api",
  "admin-api",
  "batch-worker",
  "domain-core",
  "common-web",
  "test-support",
];
const SETTINGS = ["JDK", "JUnit", "Kotlin"];
const MX = (i: number) => 10 + i * 111;
const MC = (i: number) => MX(i) + 50;
const MY = 100;
const SLOT = (j: number) => MY + 24 + j * 20;

const repeat = tween(9, t =>
  MODS.map((m, i) => {
    const chips = SETTINGS.map((s, j) => {
      const p = stag(t, i * 3 + (2 - j), 18, 0.04);
      return p > 0 ? chip(MC(i), lerp(MY - 40, SLOT(j), p), s) : "";
    }).join("");
    return (
      rect(MX(i), MY, 100, 96, "box", 6) + text(MC(i), MY + 88, m, "b") + chips
    );
  }).join("")
);

const FILE = "kotlin-conventions.gradle.kts";
const ID = 'id("kotlin-conventions")';
const merge = tween(10, t => {
  const a = clamp01(t / 0.5);
  const b = clamp01((t - 0.5) / 0.5);
  const moved = SETTINGS.map((s, j) => {
    const [x, y] = along(
      [
        [130, 158 + j * 20],
        [540, 158 + j * 20],
      ] as Pt[],
      stag(a, j, 3, 0.15)
    );
    return chip(x, y, s);
  }).join("");
  const [cx, cy] = along(
    [
      [540, 100],
      [540, 78],
      [130, 78],
      [130, 172],
    ] as Pt[],
    b
  );
  return (
    rect(30, 120, 200, 96, b >= 1 ? "cmp" : "box", 6) +
    text(130, 140, "하위 프로젝트", "b") +
    rect(420, 120, 240, 96, a >= 1 ? "cmp" : "box", 6) +
    text(540, 140, FILE, "b mono") +
    moved +
    (b > 0 ? chip(cx, cy, b < 0.45 ? FILE : ID, "act") : "")
  );
});

const lane = 128;
const chain = tween(8, t => {
  const a = clamp01(t / 0.4);
  const b = clamp01((t - 0.55) / 0.45);
  const [x, y] =
    b > 0
      ? along(
          [
            [345, lane],
            [560, lane],
          ] as Pt[],
          b
        )
      : along(
          [
            [115, 104],
            [115, lane],
            [345, lane],
          ] as Pt[],
          a
        );
  return (
    box(20, 40, 190, 60, "kotlin-conventions", "cmp") +
    box(250, 40, 190, 60, "spring-app-conventions", t >= 0.4 ? "cmp" : "box") +
    box(480, 40, 160, 60, "order-api", t >= 1 ? "cmp" : "box") +
    arrow(212, 70, 248, 70, "wire") +
    arrow(442, 70, 478, 70, "wire") +
    chip(
      x,
      y,
      t < 0.4 ? "kotlin" : "kotlin + Spring",
      t < 0.4 ? "bluebox" : "act"
    )
  );
});

const wave = tween(7, t => {
  const hit = Math.max(0, (t - 0.4) / 0.6) * 6;
  const sq = Array.from({ length: 6 }, (_, i) =>
    rect(150 + i * 70, 160, 56, 34, i < hit ? "act" : "box", 6)
  ).join("");
  const p = along(
    [
      [105, 104],
      [178, 160],
    ] as Pt[],
    Math.min(1, t / 0.4)
  );
  return (
    box(20, 50, 170, 54, "buildSrc", "box") +
    text(10, 182, "태스크", "sm mut", "start") +
    sq +
    (t < 0.4 ? chip(p[0], p[1], "코드 변경", "act") : "")
  );
});

const cat = tween(8, t => {
  const p = along(
    [
      [212, 72],
      [535, 72],
      [535, 128],
    ] as Pt[],
    t
  );
  return (
    box(10, 50, 200, 44, "gradle/libs.versions.toml", "box", "", "mono b") +
    box(
      400,
      130,
      270,
      60,
      "build-logic/settings.gradle.kts",
      t >= 1 ? "cmp" : "box",
      "",
      "mono b"
    ) +
    (t < 1
      ? chip(p[0], p[1], "카탈로그", "bluebox")
      : chip(535, 100, "libs.kotlin.gradle.plugin", "act"))
  );
});

export const viz: NetViz = {
  title:
    "build-logic 의 convention plugin 으로 모듈마다 반복되는 설정을 한 곳에 둔다",
  label:
    "모듈마다 복사되던 설정이 convention plugin 하나로 모이고, 하위 프로젝트는 plugin ID 로 가져다 쓰며, build-logic 이 루트의 버전 카탈로그를 가져오는 과정",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    const sc = (steps: string[], caption: string): Scene => ({
      svg: steps[steps.length - 1],
      steps,
      stepMs: 120,
      caption,
    });
    return [
      sc(
        repeat,
        "모듈이 여섯 개만 돼도 JDK 버전, 테스트 플랫폼, Kotlin 플러그인 같은 설정이 모든 build.gradle.kts 에 반복됩니다."
      ),
      sc(
        merge,
        '빌드 스크립트 파일 이름이 곧 플러그인 ID 가 되고 하위 프로젝트는 plugins { id("...") } 로 가져다 씁니다.'
      ),
      sc(
        chain,
        "spring-app-conventions 는 kotlin-conventions 를 쓰고 Spring 플러그인을 더해 order-api 가 한 줄로 가져다 씁니다."
      ),
      sc(
        wave,
        "buildSrc 의 코드를 바꾸면 구성 단계가 무효화되어 모든 태스크가 다시 실행될 수 있습니다."
      ),
      sc(
        cat,
        "build-logic 은 별개의 빌드라서 자신의 settings.gradle.kts 에서 루트 카탈로그를 따로 가져와야 합니다."
      ),
    ];
  },
};
