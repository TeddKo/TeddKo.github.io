import { lerp, line, rect, text, type NetViz, type Scene } from "./svg.ts";
import { P, chip, head, sc } from "./jenkinsKit.ts";

/** 연-월 을 타임라인 x 좌표로 바꾼다. 2024-01 이 130, 2029-12 가 약 620. */
export const X = (y: number, m: number) =>
  130 + (((y - 2024) * 12 + (m - 1)) * 490) / 72;

export const JAVA = [
  {
    name: "Java 17",
    note: "마지막 LTS 2.541.3 (2026-03)",
    from: null,
    end: [2026, 3],
    endNote: "이후 미지원",
  },
  {
    name: "Java 21",
    note: "첫 LTS 2.479.1 (2024-10)",
    from: [2024, 10],
    end: [2027, 9],
    endNote: "지원 종료 예정 2027-09",
  },
  {
    name: "Java 25",
    note: "첫 LTS 2.541.1 (2026-01)",
    from: [2026, 1],
    end: [2029, 9],
    endNote: "지원 종료 예정 2029-09",
  },
] as const;
export const BASELINE = 580;
export const PATCHES = [
  { v: "2.580.1", date: "2026-09-30", at: [2026, 9] },
  { v: "2.580.2", date: "2026-10-28", at: [2026, 10] },
] as const;
export const LTS_WEEKS = 12;

const WX = (i: number) => 50 + i * 34;

function pick(n: number, baseline: boolean): string {
  let g = head("weekly → LTS");
  g +=
    rect(20, 30, 640, 60, "panel", 8) +
    text(32, 46, "weekly", "sm b mono", "start");
  g +=
    rect(20, 110, 640, 64, "panel", 8) +
    text(32, 126, "LTS", "sm b mono", "start");
  for (let i = 0; i < 14; i++)
    g += rect(
      WX(i),
      56,
      26,
      20,
      (baseline && i === LTS_WEEKS - 1) ||
        (!baseline && n === i + 1 && i < LTS_WEEKS) ||
        (n > i + 1 && !baseline)
        ? "cmp"
        : "box",
      3
    );
  g += text(640, 124, n + " / " + LTS_WEEKS + " 주", "sm mono b", "end");
  return g;
}

function lts(base: [number, number], patch: number[], dates: number): string {
  let g = pick(LTS_WEEKS, true);
  PATCHES.forEach((p, i) => {
    if (patch[i] >= 0) g += chip(base[0] + 70 + i * 70, 144, p.v, 60);
    if (dates > i) g += text(base[0] + 70 + i * 70, 168, p.date, "sm mono mut");
  });
  g += chip(base[0], base[1], "2." + BASELINE, 46);
  return g;
}

function span(sweep: number): string {
  const L = X(2024, 1);
  let g = head("지원 구간");
  [2024, 2025, 2026, 2027, 2028, 2029].forEach(y => {
    g += text(X(y, 1), 218, String(y), "sm mono mut");
    g += line(X(y, 1), 36, X(y, 1), 204, "wire faint");
  });
  JAVA.forEach((j, i) => {
    const a = j.from ? X(j.from[0], j.from[1]) : L;
    const b = X(j.end[0], j.end[1]);
    const w = Math.max(0, Math.min(sweep, b) - a);
    const y = 50 + i * 52;
    g += rect(a, y, b - a, 24, "off", 4);
    if (w > 0) g += rect(a, y, w, 24, "act", 4);
    g += text(a + 6, y + 16, j.name, "sm b inv", "start");
    if (sweep >= a) g += text(a + 6, y + 40, j.note, "sm mut", "start");
    if (sweep >= b) g += text(b, y + 40, j.endNote, "sm hot");
  });
  g += rect(sweep - 1, 36, 2, 168, "act", 0);
  return g;
}

function order(
  jenkins: [number, number],
  jdk: [number, number] | null,
  java: string,
  state: "idle" | "fail" | "ok"
): string {
  let g = head("업그레이드 순서");
  g += rect(
    210,
    40,
    260,
    150,
    state === "fail" ? "off" : state === "ok" ? "cmp" : "box",
    8
  );
  g += text(340, 62, "controller", "b");
  g += text(
    340,
    150,
    state === "fail" ? "실행 안 됨" : state === "ok" ? "실행 중" : "",
    "sm hot b"
  );
  g += rect(500, 70, 150, 90, "panel", 8) + text(575, 90, "agent", "sm mut");
  g += chip(575, 125, "agent 의 JDK", 100, "box");
  g += chip(340, 110, java, 70, "box");
  if (jdk) g += chip(jdk[0], jdk[1], "JDK 21", 56);
  g += chip(jenkins[0], jenkins[1], "Jenkins", 66);
  return g;
}

export const viz: NetViz = {
  title: "weekly 에서 LTS 가 나오고 Java 지원이 바뀌는 시간",
  label:
    "weekly 12 주마다 LTS baseline 을 고르고 Java 17 21 25 지원 구간과 업그레이드 순서를 보이는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const run = P(
      [
        [WX(0) + 13, 40],
        [WX(LTS_WEEKS - 1) + 13, 40],
      ],
      12
    );
    const s1 = run.map(([x, y], k) => pick(k + 1, false) + chip(x, y, "", 22));
    const drop = P(
      [
        [WX(LTS_WEEKS - 1) + 13, 66],
        [WX(LTS_WEEKS - 1) + 13, 144],
      ],
      5
    );
    const bx = WX(LTS_WEEKS - 1) + 13;
    const s2 = drop.map(([x, y]) => lts([x, y], [-1, -1], 0));
    const p1 = P(
      [
        [bx + 70, 98],
        [bx + 70, 144],
      ],
      4
    );
    const p2 = P(
      [
        [bx + 140, 98],
        [bx + 140, 144],
      ],
      4
    );
    p1.forEach(([x, y]) =>
      s2.push(
        lts([bx, 144], [-1, -1], 0) + chip(x, y, "2." + BASELINE + ".1", 60)
      )
    );
    s2.push(lts([bx, 144], [0, -1], 1));
    p2.forEach(([x, y]) =>
      s2.push(
        lts([bx, 144], [0, -1], 1) + chip(x, y, "2." + BASELINE + ".2", 60)
      )
    );
    s2.push(lts([bx, 144], [0, 0], 2));
    const sw = Array.from({ length: 12 }, (_, k) =>
      lerp(X(2024, 1), X(2029, 12), (k + 1) / 12)
    );
    const s3 = sw.map(span);
    const out: [number, number] = [90, 150];
    const jd: [number, number] = [90, 80];
    const top: [number, number] = [340, 82];
    const a1 = P([out, top], 5);
    const a2 = P([top, out], 5);
    const b1 = P([jd, [340, 128]], 5);
    const b2 = P([out, top], 5);
    const s4 = [order(out, jd, "Java 17", "idle")];
    a1.forEach(j => s4.push(order(j, jd, "Java 17", "idle")));
    s4.push(order(top, jd, "Java 17", "fail"));
    a2.forEach(j => s4.push(order(j, jd, "Java 17", "fail")));
    b1.forEach(j => s4.push(order(out, j, "Java 17", "idle")));
    b2.forEach((j, k) =>
      s4.push(order(j, null, "Java 21", k === 4 ? "ok" : "idle"))
    );
    return [
      sc("weekly 12 주마다 하나를 LTS baseline 으로 고릅니다.", s1),
      sc("baseline 위에 패치 릴리즈가 쌓입니다.", s2),
      sc("Java 17, 21, 25 지원 구간이 시간축 위에서 끝납니다.", s3),
      sc("Jenkins 를 먼저 올리면 안 뜨고 JDK 를 먼저 올려야 합니다.", s4),
    ];
  },
};
