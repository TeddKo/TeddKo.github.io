import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";
import { P, chip, dot, head, sc } from "./jenkinsKit.ts";

/** post 블록의 조건. cleanup 은 다른 조건이 모두 평가된 뒤 마지막에 실행된다. */
export const POST = [
  "always",
  "failure",
  "success",
  "unstable",
  "fixed",
  "cleanup",
] as const;
export const STAGES = ["Unit test", "Assemble"] as const;

const SX = [40, 270];
const stageC = (i: number): [number, number] => [SX[i] + 100, 118];
const RUN = [0, 2, 5];
const rowY = (i: number) => 44 + i * 26;

type St = {
  h: string;
  tok: [number, number] | null;
  stage: number;
  post: number;
};

function pipeline(s: St): string {
  let g = head(s.h);
  g +=
    rect(20, 30, 480, 180, "panel", 8) +
    text(32, 46, "stages", "sm mut", "start");
  g += rect(500, 30, 160, 180, "panel", 8) + text(580, 46, "post", "sm mut");
  if (s.tok) g += rect(s.tok[0] - 6, s.tok[1] - 6, 12, 12, "act", 6);
  STAGES.forEach((n, i) => {
    g += rect(SX[i], 56, 200, 130, "panel", 6);
    g += text(SX[i] + 100, 76, "stage: " + n, "b");
    const cls = s.stage > i ? "bluebox" : s.stage === i ? "act" : "off";
    g += rect(SX[i] + 30, 100, 140, 36, cls, 4);
    g += text(SX[i] + 100, 123, "steps", cls === "off" ? "sm mut" : "sm inv");
  });
  POST.forEach((p, i) => {
    const lit = s.post >= 0 && RUN.includes(i) && i <= s.post;
    g += rect(520, rowY(i) + 6, 120, 22, lit ? "act" : "box", 4);
    g += text(580, rowY(i) + 21, p, lit ? "sm mono inv" : "sm mono");
  });
  return g;
}

function agents(docker: number, pod: number, dots: [number, number][]): string {
  let g = head("agent");
  g +=
    rect(250, 30, 410, 80, "panel", 8) +
    text(262, 48, "docker", "sm mono", "start");
  g +=
    rect(250, 130, 410, 90, "panel", 8) +
    text(262, 148, "kubernetes", "sm mono", "start");
  dots.forEach(([x, y]) => (g += rect(x - 6, y - 6, 12, 12, "act", 6)));
  g += chip(60, 118, "stage", 50, "box");
  g += rect(430, 52, 190, 46, docker ? "act" : "off", 6);
  g += text(525, 80, "새 컨테이너", docker ? "sm inv" : "sm mut");
  g += rect(430, 150, 190, 60, "panel", 6);
  g += text(525, 166, "pod", "sm mut");
  ["jnlp", "builder"].forEach((c, i) => {
    g += rect(440 + i * 90, 172, 80, 30, pod > i ? "act" : "off", 4);
    g += text(480 + i * 90, 191, c, pod > i ? "sm mono inv" : "sm mono mut");
  });
  return g;
}

function creds(dots: [number, number][], leak: boolean, safe: boolean): string {
  let g = head("credentials");
  g +=
    arrow(130, 115, 189, 115, "wire") +
    arrow(310, 115, 369, 62, "wire") +
    arrow(310, 115, 369, 172, "wire");
  g += arrow(560, 62, 589, 62, "wire") + arrow(560, 172, 589, 172, "wire");
  dots.forEach(([x, y]) => (g += rect(x - 6, y - 6, 12, 12, "act", 6)));
  g += rect(20, 95, 110, 40, "box", 6) + text(75, 119, "credentials", "sm b");
  g +=
    rect(190, 95, 120, 40, "box", 6) +
    text(250, 119, "STORE_PASS", "sm mono b");
  g +=
    rect(370, 44, 190, 36, "box", 6) +
    text(465, 66, 'sh "… ${STORE_PASS}"', "sm mono");
  g +=
    rect(370, 154, 190, 36, "box", 6) +
    text(465, 176, "sh '… $STORE_PASS'", "sm mono");
  g +=
    rect(590, 44, 74, 36, "box", 6) +
    text(627, 66, leak ? "로그 위험" : "build 로그", leak ? "sm hot b" : "sm");
  g +=
    rect(590, 154, 74, 36, safe ? "cmp" : "box", 6) +
    text(627, 176, "쉘 변수", "sm");
  return g;
}

export const viz: NetViz = {
  title: "Jenkinsfile 한 번이 stage 와 post 를 지나는 길",
  label:
    "build 가 stage 와 post 조건을 지나고 agent 와 credentials 로 갈라지는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const run = P(
      [
        [26, 118],
        [stageC(0)[0], 118],
        [stageC(1)[0], 118],
      ],
      14
    );
    const s1 = run.map(([x, y], k) => {
      const stage = x < SX[0] + 30 ? -1 : x < SX[1] + 30 ? 0 : 1;
      return pipeline({
        h: "pipeline { … }",
        tok: [x, y],
        stage: k === 13 ? 2 : stage,
        post: -1,
      });
    });
    const out = P(
      [
        [stageC(1)[0], 118],
        [490, 118],
        [550, rowY(0) + 17],
      ],
      5
    );
    const s2: string[] = out.map(([x, y]) =>
      pipeline({ h: "post", tok: [x, y], stage: 2, post: -1 })
    );
    const col = P(
      [
        [550, rowY(0) + 17],
        [550, rowY(5) + 17],
      ],
      12
    );
    col.forEach(([x, y]) => {
      const i = Math.min(5, Math.max(0, Math.round((y - 17 - 44) / 26)));
      s2.push(pipeline({ h: "post", tok: [x, y], stage: 2, post: i }));
    });
    const to1 = P(
      [
        [90, 118],
        [525, 118],
        [525, 75],
      ],
      8
    );
    const to3 = P(
      [
        [90, 118],
        [570, 118],
        [570, 187],
      ],
      9
    );
    const s3 = to1.map(([x, y], k) =>
      agents(k === 7 ? 1 : 0, 0, k === 7 ? [] : [[x, y]])
    );
    to3.forEach(([x, y], k) =>
      s3.push(agents(1, k === 8 ? 2 : 1, k === 8 ? [] : [[x, y]]))
    );
    const a = P(
      [
        [75, 115],
        [250, 115],
      ],
      5
    );
    const s4 = a.map(([x, y]) => creds([[x, y]], false, false));
    const up = P(
      [
        [250, 115],
        [340, 100],
        [465, 62],
        [590, 62],
      ],
      8
    );
    const dn = P(
      [
        [250, 115],
        [340, 130],
        [465, 172],
        [590, 172],
      ],
      8
    );
    up.forEach((u, k) => s4.push(creds([u, dn[k]], k === 7, k === 7)));
    return [
      sc("build 가 stage 의 steps 를 차례로 지나갑니다.", s1),
      sc("끝나면 post 조건을 평가하고 cleanup 이 마지막에 실행됩니다.", s2),
      sc("같은 stage 가 docker 컨테이너나 kubernetes pod 안에서 돕니다.", s3),
      sc(
        "큰따옴표 보간은 secret 이 로그에 남을 위험이 있고, 작은따옴표는 쉘 변수로 넘깁니다.",
        s4
      ),
    ];
  },
};
