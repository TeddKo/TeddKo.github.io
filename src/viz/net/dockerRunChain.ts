import { arrow, line, rect, text, type NetViz } from "./svg.ts";
import { box, dot, lerp, sc, seg } from "./dockerKit.ts";

const NAMES = [
  "docker CLI",
  "dockerd",
  "containerd",
  "runc",
  "컨테이너 프로세스",
];
const CX = (i: number) => 75 + i * 135;
const RAIL = 118;

/** 점이 레일 위를 from 에서 to 노드까지 가는 동안 지나온 노드가 켜진다. */
function chain(from: number, to: number, notes: [number, string][]) {
  return (t: number): string => {
    const x = lerp(CX(from), CX(to), t);
    let g = line(CX(0), RAIL, CX(4), RAIL, "wire faint") + dot(x, RAIL);
    NAMES.forEach((n, i) => {
      const lit = i <= from || (i <= to && x >= CX(i) - 1);
      const last = i === 4 && lit && i === to;
      g += line(CX(i), 96, CX(i), RAIL, "wire faint");
      g += box(
        CX(i) - 55,
        40,
        110,
        56,
        n,
        last ? "act" : lit ? "cmp" : "box",
        last ? "inv b" : lit ? "b hot" : "b"
      );
    });
    notes.forEach(([i, s]) => {
      if (x >= CX(i) - 1) g += text(CX(i), 150, s, "sm b hot");
    });
    return g;
  };
}

const CONF = ["실행할 프로세스", "마운트", "namespace", "cgroup"];
function bundle(t: number): string {
  let g =
    rect(20, 24, 170, 176, "soft", 6) +
    text(34, 44, "OCI 번들 설정", "h", "start");
  CONF.forEach((_, i) => {
    const u = seg(t, i * 0.12, i * 0.12 + 0.35);
    if (u > 0 && u < 1)
      g += dot(lerp(176, 276, u), lerp(70 + i * 34 + 13, 108, u));
  });
  CONF.forEach(
    (c, i) => (g += box(34, 70 + i * 34, 142, 26, c, "box", "sm b"))
  );
  const v = seg(t, 0.65, 1);
  if (v > 0 && v < 1) g += dot(lerp(400, 520, v), 108, "act");
  g += box(270, 80, 130, 56, "runc", "cmp", "b hot");
  g += box(
    520,
    80,
    140,
    56,
    "컨테이너 프로세스",
    v >= 1 ? "act" : "box",
    v >= 1 ? "inv b" : "b"
  );
  return g;
}

function registry(t: number): string {
  let g = "";
  const T = ["Docker", "Podman", "쿠버네티스"];
  const push = seg(t, 0, 0.3);
  g += arrow(132, 100, 228, 100, "wire faint");
  T.forEach((_, i) => {
    g += arrow(372, 100, 458, 44 + i * 56, "wire faint");
  });
  g += box(20, 76, 110, 48, "내 PC", "box");
  g += box(230, 70, 140, 60, "레지스트리", "cmp", "b hot");
  T.forEach((n, i) => {
    const u = seg(t, 0.4 + i * 0.12, 0.4 + i * 0.12 + 0.35);
    g += box(460, 24 + i * 56, 200, 40, n, u >= 1 ? "cmp" : "box");
    if (u > 0 && u < 1)
      g += dot(lerp(372, 452, u), lerp(100, 44 + i * 56, u), "bluebox", 6);
  });
  if (push > 0 && push < 1) g += dot(lerp(132, 224, push), 100, "act", 6);
  if (push > 0) g += text(180, 86, "push", "sm mono b hot");
  if (t >= 0.4) g += text(415, 18, "pull", "sm mono b blue");
  return g + text(330, 214, "같은 OCI 이미지", "sm b blue");
}

export const viz: NetViz = {
  title: "docker run 한 줄은 dockerd, containerd, runc 를 거쳐 프로세스가 된다",
  label:
    "docker CLI 요청이 dockerd, containerd, runc 를 거쳐 컨테이너 프로세스가 되고, OCI 표준 덕에 같은 이미지를 Docker, Podman, 쿠버네티스가 돌리는 과정",
  W: 680,
  H: 260,
  scenes: () => [
    sc(
      "docker CLI 의 요청이 dockerd 를 거쳐 containerd 에 맡겨집니다.",
      chain(0, 2, [[2, "수명 관리"]]),
      9,
      120
    ),
    sc(
      "containerd 가 runc 에 넘기면 runc 가 컨테이너 프로세스를 만듭니다.",
      chain(2, 4, [[3, "OCI 런타임"]]),
      9,
      120
    ),
    sc(
      "runc 는 OCI 번들의 프로세스, 마운트, namespace, cgroup 설정을 읽어 프로세스를 만듭니다.",
      bundle,
      9,
      120
    ),
    sc(
      "push 한 OCI 이미지를 레지스트리에서 pull 해 Docker, Podman, 쿠버네티스가 그대로 돌립니다.",
      registry,
      10,
      120
    ),
  ],
};
