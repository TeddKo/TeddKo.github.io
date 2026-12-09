import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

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

const frame = (t: string) =>
  rect(16, 12, 648, 216, "panel", 8) + text(32, 32, t, "h", "start");

function lines(): string {
  let g = frame("두 갈래 릴리즈 라인");
  g += text(36, 70, "weekly", "b mono", "start");
  for (let i = 0; i < 14; i++)
    g += rect(110 + i * 38, 56, 30, 20, i === 6 ? "cmp" : "box", 3);
  g += text(
    110,
    96,
    "매주 새 버전: 기능과 수정이 빠르게 들어옴",
    "sm mut",
    "start"
  );
  g += arrow(110 + 6 * 38 + 15, 78, 110 + 6 * 38 + 15, 120, "wire hot");
  g += text(36, 144, "LTS", "b mono", "start");
  g +=
    rect(110 + 6 * 38 - 20, 124, 70, 30, "cmp", 4) +
    text(110 + 6 * 38 + 15, 144, "baseline", "sm b hot");
  ["X.1", "X.2", "X.3"].forEach((p, i) => {
    g +=
      rect(110 + 6 * 38 + 70 + i * 60, 124, 50, 30, "box", 4) +
      text(110 + 6 * 38 + 95 + i * 60, 144, p, "sm mono");
  });
  g += text(
    36,
    184,
    LTS_WEEKS + "주마다 최근 weekly 하나를 baseline 으로 고르고",
    "sm",
    "start"
  );
  g += text(
    36,
    202,
    "그 위에 패치만 쌓음: 중요한 버그와 보안 수정만",
    "sm",
    "start"
  );
  return g;
}

function lts(): string {
  let g = frame("최근 LTS: 2." + BASELINE + " baseline");
  g +=
    rect(60, 80, 130, 44, "cmp", 6) +
    text(125, 107, "2." + BASELINE, "mono b hot");
  PATCHES.forEach((p, i) => {
    const x = 260 + i * 200;
    g += arrow(i === 0 ? 192 : x - 68, 102, x - 2, 102, "wire hot");
    g += rect(x, 80, 130, 44, "box", 6) + text(x + 65, 107, p.v, "mono b");
    g += text(x + 65, 146, p.date, "sm mut");
  });
  return g + text(340, 200, "운영 서버라면 LTS 를 쓰는 게 기본입니다", "b hot");
}

function java(): string {
  let g = frame("Java 지원 (controller 기준)");
  [2024, 2025, 2026, 2027, 2028, 2029].forEach(y => {
    g +=
      text(X(y, 1), 52, String(y), "sm mut") +
      arrow(X(y, 1), 56, X(y, 1), 60, "wire faint");
  });
  JAVA.forEach((j, i) => {
    const y = 66 + i * 52;
    const x0 = j.from ? X(j.from[0], j.from[1]) : 130;
    const x1 = X(j.end[0], j.end[1]);
    g += text(36, y + 18, j.name, "mono b", "start");
    g += rect(x0, y + 4, x1 - x0, 22, "cmp", 4);
    g += text(x0, y + 42, j.note, "sm", "start");
    g += text(x1, y + 1, j.endNote, "sm hot", "end");
  });
  return g;
}

function order(): string {
  let g = frame("업그레이드 순서");
  g +=
    rect(36, 56, 180, 70, "cmp", 6) +
    text(126, 86, "1. JDK 먼저", "b") +
    text(126, 106, "지원하는 Java 로", "sm mut");
  g += arrow(218, 91, 256, 91, "wire hot");
  g +=
    rect(258, 56, 180, 70, "box", 6) +
    text(348, 86, "2. Jenkins 업그레이드", "b sm") +
    text(348, 106, "controller 실행", "sm mut");
  g += rect(36, 146, 608, 66, "off", 6);
  g += text(
    340,
    172,
    "지원하지 않는 Java 로는 controller 가 실행되지 않습니다",
    "b sm"
  );
  g += text(
    340,
    192,
    "안드로이드 빌드용 JDK 는 agent 에서 따로 고르므로 controller 의 Java 와 별개입니다",
    "sm mut"
  );
  return g;
}

export const viz: NetViz = {
  title: "weekly 와 LTS, 그리고 Java 지원 시기",
  label:
    "Jenkins weekly 와 LTS 릴리즈 라인, 2.580 LTS 패치 일정, Java 17 21 25 지원 시기와 업그레이드 순서",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: lines(),
        caption:
          "weekly 는 매주 새 버전이 나옵니다. LTS 는 12주마다 최근 weekly 하나를 baseline 으로 골라 패치(X.1, X.2, X.3)만 쌓고, 중요한 버그와 보안 수정만 받습니다.",
      },
      {
        svg: lts(),
        caption:
          "최근 LTS 는 2.580 baseline 이고 2.580.1 이 2026년 9월 30일, 2.580.2 가 2026년 10월 28일에 나왔습니다.",
      },
      {
        svg: java(),
        caption:
          "Java 21 은 첫 LTS 2.479.1(2024년 10월), 종료 예정 2027년 9월이고 Java 25 는 첫 LTS 2.541.1(2026년 1월), 종료 예정 2029년 9월입니다. Java 17 은 마지막 LTS 2.541.3(2026년 3월)이었습니다.",
      },
      {
        svg: order(),
        caption: "옛 서버를 올릴 때는 Jenkins 보다 JDK 를 먼저 올립니다.",
      },
    ];
  },
};
