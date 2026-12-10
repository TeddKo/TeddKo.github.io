import { arrow, line, rect, text, type NetViz } from "./svg.ts";
import { at, box, dot, lerp, sc, seg } from "./dockerKit.ts";

function mismatch(t: number): string {
  const [x, y] = at(
    [
      [160, 88],
      [490, 88],
      [440, 88],
    ],
    t
  );
  const bad = t >= 0.6;
  let g =
    line(160, 88, 500, 88, "wire faint") +
    dot(x, y, "bluebox", 7) +
    text(x, y - 14, "arm64", "sm mono b blue");
  g +=
    box(20, 60, 140, 56, "M 시리즈 Mac", "box") +
    text(90, 136, "옵션 없이 빌드", "sm mut");
  g += box(
    500,
    60,
    160,
    56,
    "amd64 서버",
    bad ? "act" : "box",
    bad ? "inv b" : "b"
  );
  if (bad)
    g += box(500, 150, 160, 36, "exec format error", "act", "inv b mono");
  return g;
}

function buildx(t: number): string {
  const a = seg(t, 0.1, 0.3);
  const b = seg(t, 0.2, 0.4);
  const d = seg(t, 0.45, 1);
  let g = "";
  if (d > 0) {
    g +=
      dot(lerp(392, 496, d), lerp(72, 52, d), "bluebox") +
      dot(lerp(392, 496, d), lerp(96, 126, d), "bluebox");
  }
  g +=
    box(20, 50, 130, 56, "M 시리즈 Mac", "box") +
    arrow(152, 78, 208, 78, "wire hot");
  g +=
    rect(210, 20, 182, 116, "cmp", 6) + text(301, 40, "manifest list", "b hot");
  if (a > 0) g += box(222, 64, 76, 40, "amd64", "box", "mono b");
  if (b > 0) g += box(304, 64, 76, 40, "arm64", "box", "mono b");
  g +=
    box(500, 30, 160, 44, "amd64 서버", d >= 1 ? "cmp" : "box") +
    box(500, 104, 160, 44, "arm64 서버", d >= 1 ? "cmp" : "box");
  return g;
}

function race(t: number): string {
  const q = 0.4 * seg(t, 0, 1);
  const n = seg(t, 0, 0.6);
  let g = "";
  const lane = (y: number, label: string, p: number) => {
    g +=
      text(20, y + 24, label, "b", "start") + rect(210, y, 430, 34, "panel", 6);
    if (p > 0.01)
      g +=
        rect(210, y, 430 * p, 34, p >= 1 ? "cmp" : "bluebox", 6) +
        dot(210 + 430 * p, y + 17, "act", 6);
  };
  lane(50, "QEMU 에뮬레이션", q);
  lane(120, "네이티브 노드 여러 개", n);
  return g + text(340, 186, "같은 이미지 빌드", "sm mut");
}

function cross(t: number): string {
  const a = seg(t, 0, 0.3);
  const b = seg(t, 0.2, 0.45);
  const o = seg(t, 0.5, 1);
  let g = "";
  if (a > 0 && a < 1) g += dot(lerp(212, 298, a), 80, "bluebox");
  if (b > 0 && b < 1)
    g +=
      dot(360, lerp(34, 52, b), "bluebox") +
      dot(374, lerp(34, 52, b), "bluebox");
  if (o > 0) {
    g +=
      dot(lerp(422, 516, o), lerp(80, 44, o), "bluebox") +
      dot(lerp(422, 516, o), lerp(90, 106, o), "bluebox");
  }
  g +=
    box(20, 50, 190, 60, "빌드 스테이지", "cmp", "b hot") +
    text(115, 130, "--platform=$BUILDPLATFORM", "mono sm hot");
  g += text(367, 26, "TARGETOS · TARGETARCH", "mono sm b");
  g += box(300, 52, 120, 56, "컴파일러", "box");
  g += box(
    520,
    24,
    140,
    40,
    "amd64 결과",
    o >= 1 ? "cmp" : "soft",
    o >= 1 ? "b hot" : "b mut"
  );
  g += box(
    520,
    86,
    140,
    40,
    "arm64 결과",
    o >= 1 ? "cmp" : "soft",
    o >= 1 ? "b hot" : "b mut"
  );
  return g;
}

function jvm(t: number): string {
  const u = seg(t, 0, 0.8);
  let g =
    dot(lerp(212, 326, u), lerp(108, 66, u), "bluebox", 7) +
    dot(lerp(212, 326, u), lerp(108, 150, u), "bluebox", 7);
  g +=
    box(20, 80, 190, 56, "app.jar", "cmp", "mono b hot") +
    text(115, 156, "아키텍처 무관", "sm mut");
  g += box(
    330,
    40,
    330,
    52,
    "JRE (amd64) + app.jar",
    u >= 1 ? "cmp" : "box",
    "mono b"
  );
  g += box(
    330,
    124,
    330,
    52,
    "JRE (arm64) + app.jar",
    u >= 1 ? "cmp" : "box",
    "mono b"
  );
  return g;
}

function store(t: number): string {
  const u = seg(t, 0, 0.5);
  const v = seg(t, 0.5, 1);
  let g = "";
  g +=
    box(20, 34, 190, 44, "Engine 29.0 이상", "cmp", "b hot") +
    box(420, 34, 240, 44, "containerd 이미지 저장소", u >= 1 ? "cmp" : "box");
  g +=
    box(20, 118, 190, 44, "그보다 오래된 환경", "box") +
    box(250, 118, 170, 44, "docker-container 빌더", "box", "sm b");
  g += box(480, 118, 180, 44, "레지스트리", v >= 1 ? "cmp" : "box");
  g += text(315, 24, "manifest list", "sm mono b blue");
  g += dot(lerp(214, 408, u), 56, "bluebox");
  g += dot(lerp(214, 240, Math.min(1, u * 2)), 140, "bluebox");
  if (v > 0)
    g +=
      dot(lerp(428, 472, v), 140, "bluebox") +
      text(450, 112, "--push", "sm mono b hot");
  return g;
}

export const viz: NetViz = {
  title: "Apple silicon 에서 빌드하면 arm64 이미지가 나온다",
  label:
    "M 시리즈 Mac 의 arm64 이미지가 amd64 서버에서 exec format error 가 나는 과정과 buildx 의 QEMU, 네이티브 노드, 크로스 컴파일 전략, JVM 앱과 이미지 저장소",
  W: 680,
  H: 210,
  scenes: () => [
    sc(
      "옵션 없이 빌드한 arm64 이미지는 amd64 서버에서 exec format error 가 납니다.",
      mismatch,
      8
    ),
    sc(
      "buildx 는 amd64 와 arm64 이미지를 manifest list 하나로 묶어 두 서버가 같은 태그를 받습니다.",
      buildx,
      8
    ),
    sc(
      "QEMU 에뮬레이션은 네이티브 노드를 쓸 때보다 느릴 수 있습니다.",
      race,
      8
    ),
    sc(
      "크로스 컴파일은 빌드 스테이지를 빌더 아키텍처에 고정하고 TARGETOS, TARGETARCH 를 컴파일러에 넘깁니다.",
      cross,
      8
    ),
    sc(
      "같은 app.jar 를 amd64 JRE 와 arm64 JRE 이미지에 각각 담습니다.",
      jvm,
      7
    ),
    sc(
      "Engine 29.0 이상은 containerd 이미지 저장소에 담고 더 오래된 환경은 --push 로 레지스트리에 올립니다.",
      store,
      8
    ),
  ],
};
