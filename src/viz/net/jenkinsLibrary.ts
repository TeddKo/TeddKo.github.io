import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";
import { P, chip, head, sc } from "./jenkinsKit.ts";

export const LIB_DIRS = [
  { dir: "vars/", role: "파일 이름이 그대로 전역 step" },
  { dir: "src/", role: "Groovy 클래스" },
  { dir: "resources/", role: "JSON 같은 비 Groovy 파일" },
] as const;
export const BRANCHES = [
  { name: "main", jenkinsfile: true },
  { name: "feature/login", jenkinsfile: true },
  { name: "docs/draft", jenkinsfile: false },
] as const;

const STEPS = ["gradle", "test", "알림"];
const jobY = (i: number) => 44 + i * 58;
const jobChip = (i: number, j: number): [number, number] => [
  150 + j * 66,
  jobY(i) + 23,
];
const libChip = (j: number): [number, number] => [560, 100 + j * 28];

function copies(
  moving: [number, number, number][] | null,
  call: boolean,
  lib: boolean[] = []
): string {
  let g = head(call ? "shared library" : "같은 코드 복사");
  g +=
    rect(470, 50, 180, 140, "panel", 8) + text(560, 70, "shared library", "b");
  for (let i = 0; i < 3; i++) {
    g +=
      rect(30, jobY(i), 330, 46, "panel", 6) +
      text(42, jobY(i) + 27, "job " + "ABC"[i], "sm b", "start");
  }
  if (call) {
    for (let i = 0; i < 3; i++)
      g += chip(250, jobY(i) + 23, "buildAndroid()", 120, "box");
    STEPS.forEach((s, j) => (g += chip(...libChip(j), s, 90)));
  } else if (moving) {
    lib.forEach((on, j) => {
      if (on) g += chip(...libChip(j), STEPS[j], 90);
    });
    moving.forEach(([x, y, j]) => (g += chip(x, y, STEPS[j], 44)));
  }
  return g;
}

function dirs(flying: [number, number] | null, call: boolean): string {
  let g = head("vars/ src/ resources/");
  g += rect(440, 60, 210, 100, "panel", 8) + text(545, 80, "Jenkinsfile", "b");
  if (flying) g += chip(flying[0], flying[1], "buildAndroid", 96);
  LIB_DIRS.forEach((d, i) => {
    g +=
      rect(30, 36 + i * 62, 220, 52, "box", 6) +
      text(42, 58 + i * 62, d.dir, "sm b mono", "start");
  });
  g +=
    chip(190, 76, "buildAndroid", 96, "box") +
    chip(190, 138, "Utils", 70, "box") +
    chip(190, 200, "config.json", 90, "box");
  if (call) g += chip(545, 120, "buildAndroid()", 130, "act");
  return g;
}

function pin(tag: [number, number] | null, done: boolean): string {
  let g = head("@Library");
  g +=
    rect(30, 60, 200, 110, "panel", 8) + text(130, 80, "shared library", "b");
  g += rect(380, 60, 290, 110, "panel", 8) + text(525, 80, "Jenkinsfile", "b");
  if (tag) g += chip(tag[0], tag[1], "@main", 50);
  g += chip(130, 130, "main", 60, "box");
  g += rect(390, 110, 270, 32, done ? "cmp" : "box", 6);
  g += text(525, 131, "@Library('my-shared-library@main') _", "sm mono");
  if (done) g += chip(525, 158, "@main", 50);
  return g;
}

function scan(
  at: [number, number] | null,
  jobs: number,
  pr: [number, number] | null,
  prJob: boolean
): string {
  let g = head(pr || prJob ? "PR" : "저장소 스캔");
  g += rect(20, 36, 200, 168, "panel", 8) + text(120, 54, "저장소", "sm mut");
  g += rect(480, 36, 180, 196, "panel", 8);
  if (at) g += rect(at[0] - 6, at[1] - 6, 12, 12, "act", 6);
  if (pr) g += chip(pr[0], pr[1], "PR #42", 52);
  BRANCHES.forEach((b, i) => {
    const y = 78 + i * 46;
    g +=
      rect(36, y - 15, 130, 30, "box", 6) + text(101, y + 4, b.name, "sm mono");
    g += rect(170, y - 8, 40, 16, b.jenkinsfile ? "cmp" : "off", 3);
    g += text(190, y + 4, b.jenkinsfile ? "file" : "없음", "sm mut");
    const on = i < jobs && b.jenkinsfile;
    g += rect(500, y - 15, 140, 30, on ? "cmp" : "off", 6);
    g += text(
      570,
      y + 4,
      on ? "job " + b.name : "job 없음",
      on ? "sm mono b" : "sm mut"
    );
  });
  if (prJob) {
    g +=
      rect(500, 201, 140, 30, "act", 6) +
      text(570, 220, "PR-42 · CHANGE_ID 42", "sm mono inv");
  }
  g +=
    rect(280, 140, 110, 30, "box", 6) + text(335, 159, "Branch Source", "sm");
  return g;
}

export const viz: NetViz = {
  title:
    "복사된 파이프라인 코드를 shared library 로 빼고 branch 마다 job 만들기",
  label:
    "복사된 코드를 shared library 로 모으고 Multibranch 가 branch 와 PR 마다 job 을 만드는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const T = 7;
    const paths = [0, 1, 2].flatMap(i =>
      STEPS.map((_, j) => ({ i, j, p: P([jobChip(i, j), libChip(j)], T) }))
    );
    const s1: string[] = [];
    for (let f = 0; f <= T + 10; f++) {
      const live = paths.map(q => ({ ...q, t: f - 3 * q.i - 2 * q.j }));
      s1.push(
        copies(
          live
            .filter(q => q.t < T)
            .map(q => [...(q.t <= 0 ? jobChip(q.i, q.j) : q.p[q.t - 1]), q.j]),
          false,
          STEPS.map((_, j) => live.some(q => q.j === j && q.t >= T))
        )
      );
    }
    s1.push(copies(null, true));
    const fl = P(
      [
        [190, 76],
        [320, 100],
        [545, 120],
      ],
      8
    );
    const s2 = [
      dirs(null, false),
      ...fl.map(f => dirs(f, false)),
      dirs(null, true),
    ];
    const tg = P(
      [
        [130, 130],
        [330, 150],
        [525, 160],
      ],
      8
    );
    const s3 = [
      pin(null, false),
      ...tg.map((t, k) => pin(t, k === 7)),
      pin(null, true),
    ];
    const s4: string[] = [scan(null, 0, null, false)];
    const pa = P(
      [
        [101, 78],
        [101, 124],
        [101, 170],
      ],
      12
    );
    pa.forEach(([x, y], k) =>
      s4.push(scan([x, y], k >= 3 ? (k >= 7 ? 2 : 1) : 0, null, false))
    );
    s4.push(scan(null, 2, null, false));
    const prm = P(
      [
        [240, 124],
        [430, 124],
        [430, 216],
        [570, 216],
      ],
      10
    );
    const s5 = prm.map(([x, y], k) =>
      scan(null, 2, k === 9 ? null : [x, y], k === 9)
    );
    s5.push(scan(null, 2, null, true));
    return [
      sc(
        "같은 코드를 복사해 둔 job 들이 한 library 의 step 을 부르게 됩니다.",
        s1
      ),
      sc("vars/ 의 buildAndroid 가 Jenkinsfile 에서 한 줄 호출이 됩니다.", s2),
      sc("선언한 @버전의 library 를 가져옵니다.", s3),
      sc(
        "저장소를 스캔해 Jenkinsfile 이 있는 branch 마다 job 이 생깁니다.",
        s4
      ),
      sc("PR 은 Branch Source 를 거쳐 PR 번호가 CHANGE_ID 로 옵니다.", s5),
    ];
  },
};
