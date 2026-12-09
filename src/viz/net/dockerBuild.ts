import { line, rect, text, type NetViz } from "./svg.ts";
import { box, dot, lerp, sc, seg } from "./dockerKit.ts";

export const GOOD = [
  "FROM eclipse-temurin:21-jdk",
  "COPY build.gradle.kts ...",
  "RUN ./gradlew dependencies",
  "COPY src ./src",
  "RUN ./gradlew bootJar",
];
export const BAD = [
  "FROM eclipse-temurin:21-jdk",
  "COPY . .",
  "RUN ./gradlew dependencies",
  "RUN ./gradlew bootJar",
];
/** 단계 changed 가 무효가 되면 그 아래 단계는 전부 다시 실행된다. */
export const rebuilt = (steps: string[], changed: number) =>
  steps.map((_, i) => i >= changed);

function col(
  x: number,
  head: string,
  list: string[],
  changed: number,
  t: number
): string {
  const re = rebuilt(list, changed);
  const r = t * list.length;
  const y = (i: number) => 40 + i * 40;
  let g = text(x + 160, 22, head, "h");
  const cur = Math.min(r - 0.5, list.length - 1);
  if (cur >= 0) g += dot(x - 10, y(Math.max(0, cur)) + 16, "act", 5);
  list.forEach((s, i) => {
    const hit = i === changed;
    g += box(
      x,
      y(i),
      215,
      32,
      s,
      hit ? "cmp" : "box",
      hit ? "mono sm b hot" : "mono sm b"
    );
    if (r >= i + 0.5)
      g += box(
        x + 220,
        y(i),
        84,
        32,
        re[i] ? "다시 실행" : "캐시 사용",
        re[i] ? "act" : "off",
        re[i] ? "inv b sm" : "mut sm"
      );
  });
  return g;
}

const both = (a: number, b: number) => (t: number) =>
  col(20, "COPY . . 먼저", BAD, a, t) + col(355, "의존성 먼저", GOOD, b, t);

function ctx(t: number): string {
  const items: [string, boolean][] = [
    ["src/", true],
    ["build.gradle.kts", true],
    [".git", false],
    ["build/", false],
    [".gradle/", false],
    [".idea", false],
  ];
  let g =
    rect(20, 24, 200, 196, "soft", 6) +
    text(34, 44, "빌드 컨텍스트", "h", "start");
  g +=
    line(310, 40, 310, 214, "wire dash") +
    text(310, 238, ".dockerignore", "mono sm b hot");
  let sent = 0;
  items.forEach(([_, keep], i) => {
    const u = seg(t, i * 0.1, i * 0.1 + 0.5);
    if (keep && u >= 1) sent++;
    if (u > 0)
      g += dot(
        lerp(214, keep ? 412 : 300, u),
        52 + i * 28 + 12,
        keep ? "act" : u >= 1 ? "off" : "act"
      );
  });
  items.forEach(
    ([l, keep], i) =>
      (g += box(
        34,
        52 + i * 28,
        172,
        24,
        l,
        keep ? "box" : "off",
        keep ? "mono sm b" : "mono sm mut"
      ))
  );
  g +=
    rect(420, 70, 240, 110, "cmp", 6) +
    text(540, 112, "docker build", "mono b hot") +
    text(540, 140, "전송 " + sent + "개", "b");
  return g;
}

function mount(t: number): string {
  const back = t >= 0.7;
  let g = "";
  g += line(220, 130, 460, 130, "wire faint");
  g += box(
    20,
    100,
    200,
    60,
    "RUN bootJar",
    back ? "cmp" : "act",
    back ? "mono b hot" : "mono b inv"
  );
  g += box(460, 100, 200, 60, "Gradle 홈 캐시", "cmp", "b hot");
  [0, 1, 2].forEach(k => {
    const u = seg(t, 0.1 + k * 0.2, 0.1 + k * 0.2 + 0.4);
    if (u > 0 && u < 1) g += dot(lerp(460, 226, u), 130, "bluebox", 7);
  });
  g += text(340, 92, "받은 라이브러리", "sm b blue");
  g += text(120, 84, back ? "라이브러리 도착" : "레이어 무효", "sm b hot");
  g += text(560, 84, "레이어 바깥", "sm mut");
  g += box(240, 200, 200, 34, "받은 라이브러리 재사용", "off", "sm mut");
  g += line(120, 164, 300, 198, "wire dash");
  return g;
}

function apt(t: number): string {
  const a = seg(t, 0, 0.45);
  const b = seg(t, 0.5, 0.95);
  let g =
    text(20, 30, "따로 두면", "h", "start") +
    text(20, 150, "한 줄로 묶으면", "h", "start");
  if (a > 0 && a < 1) g += dot(lerp(252, 398, a), 61, "act");
  if (b > 0 && b < 1) g += dot(lerp(262, 398, b), 187, "bluebox");
  g += box(20, 44, 230, 34, "RUN apt-get update", "off", "mono sm mut");
  g += text(135, 94, "캐시 사용", "sm mut");
  g += box(
    400,
    44,
    250,
    34,
    "RUN apt-get install",
    a >= 1 ? "act" : "box",
    a >= 1 ? "mono sm inv b" : "mono sm b"
  );
  if (a >= 1) g += text(525, 94, "오래된 목록", "sm b hot");
  g += rect(14, 160, 650, 54, "soft", 6);
  g += box(24, 170, 238, 34, "apt-get update", "cmp", "mono sm b hot");
  g += box(
    400,
    170,
    252,
    34,
    "apt-get install",
    b >= 1 ? "cmp" : "box",
    b >= 1 ? "mono sm b hot" : "mono sm b"
  );
  if (b >= 1) g += text(525, 232, "새 목록", "sm b hot");
  return g;
}

function multi(t: number): string {
  const p1 = seg(t, 0, 0.3);
  const p2 = seg(t, 0.35, 0.7);
  const done = p2 >= 1;
  let g =
    rect(20, 24, 290, 204, "soft", 6) +
    text(34, 44, "빌드 스테이지", "h", "start");
  g +=
    rect(370, 24, 290, 204, done ? "cmp" : "soft", 6) +
    text(384, 44, "실행 스테이지", "h", "start");
  ["JDK", "Gradle", "소스"].forEach((l, i) => {
    if (p1 > 0 && p1 < 1)
      g += dot(lerp(154, 232, p1), lerp(71 + i * 38, 122, p1));
    g += box(
      34,
      56 + i * 38,
      120,
      30,
      l,
      done ? "off" : "box",
      done ? "b mut" : "b"
    );
  });
  if (p1 >= 1 && p2 < 1)
    g += box(
      lerp(170, 384, p2),
      lerp(100, 120, p2),
      124,
      44,
      "app.jar",
      "cmp",
      "mono b hot"
    );
  g += box(384, 70, 262, 40, "JRE 이미지", "box");
  if (done) g += box(384, 122, 262, 40, "app.jar", "cmp", "mono b hot");
  if (p2 > 0) g += text(340, 190, "COPY --from=build", "sm mono hot");
  if (done) g += text(515, 250, "최종 이미지", "b hot");
  return g;
}

export const viz: NetViz = {
  title: "자주 바뀌는 것을 아래에 두면 레이어 캐시가 살아남는다",
  label:
    "Dockerfile 명령 순서에 따라 레이어 캐시가 무효가 되는 범위, .dockerignore, 빌드 캐시 마운트, apt-get update 와 install 묶기, 멀티 스테이지 빌드 과정",
  W: 680,
  H: 290,
  scenes: () => [
    sc(
      "소스만 고치면 COPY . . 쪽은 의존성 다운로드까지 다시 하고 의존성을 먼저 복사한 쪽은 캐시에서 끝납니다.",
      both(1, 3),
      8
    ),
    sc(
      "의존성 선언 파일을 고치면 어느 쪽이든 그 아래 명령이 전부 다시 실행됩니다.",
      both(1, 1),
      8
    ),
    sc(
      ".dockerignore 로 제외한 파일은 빌드 컨텍스트로 전송되지 않습니다.",
      ctx,
      8
    ),
    sc(
      "캐시 마운트는 Gradle 홈을 레이어 바깥에 두어 레이어가 무효가 돼도 라이브러리를 재사용합니다.",
      mount,
      7
    ),
    sc(
      "문서의 경고대로 update 를 따로 두면 캐시된 오래된 목록으로 install 하고 한 줄로 묶으면 새 목록을 씁니다.",
      apt,
      8
    ),
    sc(
      "빌드 스테이지의 jar 만 실행 스테이지로 복사되어 최종 이미지에는 jar 와 JRE 만 남습니다.",
      multi,
      9
    ),
  ],
};
