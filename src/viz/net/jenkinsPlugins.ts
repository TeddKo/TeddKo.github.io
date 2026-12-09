import { line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { P, chip, dot, head, sc } from "./jenkinsKit.ts";

/** 플러그인 하나를 올리다 연쇄로 번지는 단계. */
export const CHAIN = [
  "보안 권고",
  "플러그인 업그레이드",
  "코어 최소 버전 상승",
  "Java 업그레이드",
  "관리 안 되는 플러그인",
] as const;

const PL: [string, number, number][] = [
  ["Git", 110, 56],
  ["Docker", 110, 110],
  ["Kubernetes", 110, 164],
  ["알림", 570, 56],
  ["리포트", 570, 110],
];
const NEW: [number, number] = [570, 164];
const CORE: [number, number] = [340, 110];

function web(extra: [string, number, number][], wired: boolean): string {
  let g = head("플러그인 의존");
  g += rect(270, 86, 140, 48, "cmp", 8) + text(340, 115, "Jenkins 코어", "b");
  PL.forEach(([, x, y]) => {
    g += line(
      x < 340 ? x + 40 : x - 40,
      y,
      x < 340 ? 270 : 410,
      110,
      "wire faint"
    );
  });
  if (wired) {
    g += line(NEW[0] - 40, NEW[1], 410, 110, "wire hot");
    extra
      .slice(1)
      .forEach(
        ([, x, y]) => (g += line(NEW[0], NEW[1] + 8, x, y - 8, "wire hot"))
      );
  }
  [...PL, ...extra].forEach(([n, x, y]) => (g += chip(x, y, n, 80, "box")));
  return g;
}

function chain(
  git: boolean,
  tok: [number, number] | null,
  gauge: number,
  java: boolean,
  rep: boolean
): string {
  let g = head("보안 권고에서 시작하는 연쇄");
  g += line(230, 70, 300, 100, "wire faint");
  g += line(230, 170, 300, 122, "wire faint");
  g += line(420, 110, 550, 110, "wire faint");
  g += chip(60, 70, "보안 권고", 70);
  g += chip(190, 70, git ? "Git ↑" : "Git", 80, git ? "act" : "box");
  g += chip(190, 170, "리포트", 80, rep ? "off" : "box");
  if (rep) g += text(190, 194, "관리 안 됨", "sm mut");
  g += text(360, 52, "코어 최소 버전", "sm mut");
  g += rect(300, 58, 120, 14, "off", 3);
  if (gauge > 0) g += rect(300, 58, 120 * gauge, 14, "act", 3);
  g += rect(300, 90, 120, 40, "cmp", 8) + text(360, 115, "Jenkins 코어", "b");
  g += chip(590, 110, java ? "Java ↑" : "Java", 80, java ? "act" : "box");
  if (tok) g += dot(tok[0], tok[1]);
  return g;
}

function reduce(gone: number, out: [number, number] | null): string {
  let g = head("플러그인 수 줄이기");
  g += rect(270, 86, 140, 48, "cmp", 8) + text(340, 115, "Jenkins 코어", "b");
  g += rect(300, 190, 80, 30, "off", 6) + text(340, 184, "제거", "sm mut");
  PL.forEach(([n, x, y], i) => {
    if (i < 4 || (!out && !gone)) {
      g += line(
        x < 340 ? x + 40 : x - 40,
        y,
        x < 340 ? 270 : 410,
        110,
        "wire faint"
      );
      g += chip(x, y, n, 80, "box");
    }
  });
  if (out) g += chip(out[0], out[1], "리포트", 80, "box");
  return g;
}

function staging(chipAt: [number, number], bar: number, prod: boolean): string {
  let g = head("staging 먼저");
  g += rect(180, 60, 160, 110, "box", 8) + text(260, 80, "staging", "b");
  g += rect(200, 120, 120, 14, "panel", 3);
  if (bar > 0) g += rect(200, 120, 120 * bar, 14, "bluebox", 3);
  g +=
    rect(430, 60, 190, 110, prod ? "cmp" : "box", 8) +
    text(525, 80, "운영 controller", "b");
  g += chip(chipAt[0], chipAt[1], "업데이트", 70);
  return g;
}

const ROWS = ["시스템 메시지", "보안 설정", "도구 경로", "credentials"];
function casc(
  dots: ([number, number] | null)[],
  filled: number,
  broken: boolean
): string {
  let g = head("JCasC");
  g +=
    rect(30, 90, 120, 40, "box", 6) +
    text(90, 115, "jenkins.yaml", "sm mono b");
  g += text(235, 100, "CASC_JENKINS_CONFIG", "sm mono mut");
  dots.forEach(d => {
    if (d) g += rect(d[0] - 6, d[1] - 6, 12, 12, "act", 6);
  });
  g +=
    rect(350, 36, 290, 170, broken ? "off" : "panel", 8) +
    text(
      495,
      54,
      broken ? "controller 장애" : "controller",
      broken ? "sm hot b" : "b"
    );
  ROWS.forEach((r, i) => {
    g += rect(370, 66 + i * 34, 250, 26, i < filled ? "act" : "off", 4);
    g += text(495, 84 + i * 34, r, i < filled ? "sm inv" : "sm mut");
  });
  return g;
}

export const viz: NetViz = {
  title: "플러그인이 쌓이는 비용과 설정을 코드로 다시 올리기",
  label:
    "플러그인 의존이 연쇄로 번지는 과정과 JCasC 로 controller 설정을 다시 올리는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const n1 = P([[570, 230], NEW], 4);
    const s1 = n1.map(([x, y]) => web([["새 플러그인", x, y]], false));
    const da = P(
      [
        [420, 232],
        [470, 200],
      ],
      3
    );
    const db = P(
      [
        [540, 232],
        [560, 200],
      ],
      3
    );
    da.forEach((d, k) =>
      s1.push(
        web(
          [
            ["새 플러그인", ...NEW],
            ["의존 A", ...d],
            ["의존 B", ...db[k]],
          ],
          true
        )
      )
    );
    const s2: string[] = [];
    P(
      [
        [100, 70],
        [150, 70],
      ],
      3
    ).forEach(([x, y], k) =>
      s2.push(chain(k === 2, k === 2 ? null : [x, y], 0, false, false))
    );
    P(
      [
        [230, 70],
        [300, 100],
      ],
      3
    ).forEach(([x, y], k) =>
      s2.push(chain(true, k === 2 ? null : [x, y], 0, false, false))
    );
    [1, 2, 3, 4, 5].forEach(k =>
      s2.push(chain(true, null, k / 5, false, k >= 3))
    );
    P(
      [
        [420, 65],
        [500, 65],
        [550, 105],
      ],
      3
    ).forEach(([x, y], k) =>
      s2.push(chain(true, k === 2 ? null : [x, y], 1, k === 2, true))
    );
    const rm = P(
      [
        [570, 110],
        [490, 200],
        [340, 205],
      ],
      6
    );
    const s3 = rm.map(p => reduce(0, p));
    s3.push(reduce(1, null));
    const to1 = P(
      [
        [40, 115],
        [260, 115],
      ],
      5
    );
    const to2 = P(
      [
        [260, 115],
        [525, 115],
      ],
      5
    );
    const s4 = to1.map((p, k) => staging(p, k === 4 ? 0.3 : 0, false));
    [0.6, 1].forEach(b => s4.push(staging([260, 115], b, false)));
    to2.forEach((p, k) => s4.push(staging(p, 1, k === 4)));
    const mv = ROWS.map((_, i) =>
      P(
        [
          [150, 110],
          [350, 110],
          [360, 79 + i * 34],
        ],
        8
      )
    );
    const dd = (f: number) =>
      mv.map((m, i) => (f - i * 2 >= 0 && f - i * 2 < 7 ? m[f - i * 2] : null));
    const s5: string[] = [];
    for (let f = 0; f < 14; f++)
      s5.push(
        casc(
          dd(f),
          Math.max(0, Math.min(4, Math.floor((f - 7) / 2) + 1)),
          false
        )
      );
    s5.push(casc([null, null, null, null], 4, true));
    s5.push(casc([null, null, null, null], 0, true));
    for (let f = 0; f < 14; f++)
      s5.push(
        casc(
          dd(f),
          Math.max(0, Math.min(4, Math.floor((f - 7) / 2) + 1)),
          false
        )
      );
    return [
      sc("새 플러그인 하나가 의존 플러그인을 함께 데려옵니다.", s1),
      sc(
        "권고가 코어와 Java 로 번지는 사이 플러그인 하나는 관리가 끊깁니다.",
        s2
      ),
      sc("플러그인 수를 줄여 의존 사슬을 짧게 합니다.", s3),
      sc("업데이트는 staging 에서 먼저 확인하고 운영에 올립니다.", s4),
      sc("controller 가 망가져도 yaml 파일로 설정이 다시 채워집니다.", s5),
    ];
  },
};
