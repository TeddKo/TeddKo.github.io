import { line, rect, text, type NetViz } from "./svg.ts";
import { at, box, dot, lerp, sc, seg } from "./dockerKit.ts";

const XS = [40, 250, 460];

function compare(t: number): string {
  let g = text(175, 18, "VM 3개", "h") + text(505, 18, "컨테이너 3개", "h");
  g += box(20, 196, 310, 26, "하이퍼바이저", "cmp");
  g += box(350, 196, 310, 26, "Docker Engine", "box");
  g += box(350, 150, 310, 40, "호스트 커널 (공유)", "cmp");
  g += box(20, 230, 640, 28, "하드웨어", "off");
  [0, 1, 2].forEach(i => {
    const p = seg(t, i * 0.2, i * 0.2 + 0.5);
    if (p <= 0) return;
    const dy = (p - 1) * 50;
    g += box(30 + i * 100, 116 + dy, 90, 74, "게스트 OS", "box");
    g += box(30 + i * 100, 76 + dy, 90, 34, "앱", "bluebox");
    g += box(360 + i * 100, 110 + dy, 90, 34, "앱", "bluebox");
  });
  return g;
}

function vuln(t: number): string {
  const k = seg(t, 0, 0.4);
  let g = "";
  if (k < 1)
    g +=
      dot(340, lerp(240, 198, k)) +
      text(352, 244, "취약점 1건", "sm b hot", "start");
  XS.forEach((x, i) => {
    const s = seg(t, 0.4, 0.85);
    if (s > 0 && s < 1) g += dot(lerp(340, x + 90, s), lerp(150, 112, s));
  });
  XS.forEach((x, i) => {
    const hit = t >= 0.85;
    g += box(
      x,
      40,
      180,
      70,
      "컨테이너 " + (i + 1),
      hit ? "act" : "box",
      hit ? "inv b" : "b"
    );
  });
  g += box(
    40,
    150,
    600,
    44,
    "호스트 커널",
    k >= 1 ? "act" : "cmp",
    k >= 1 ? "inv b" : "b"
  );
  return g;
}

function mac(t: number): string {
  const [cx, cy] = at(
    [
      [50, 212],
      [68, 212],
      [50, 212],
      [50, 153],
      [240, 153],
    ],
    t
  );
  const hit = t > 0.08 && t < 0.3;
  let g =
    rect(110, 24, 550, 164, "soft", 6) +
    text(124, 44, "리눅스 VM", "sm mut", "start");
  g += box(120, 128, 530, 50, "리눅스 커널", "cmp");
  g += box(
    110,
    194,
    550,
    36,
    "macOS / Windows",
    hit ? "act" : "box",
    hit ? "inv b" : "b"
  );
  if (t >= 0.75)
    XS.forEach(
      (_, i) =>
        (g += box(124 + i * 176, 56, 160, 56, "컨테이너 " + (i + 1), "box"))
    );
  return g + box(cx - 40, cy - 13, 80, 26, "리눅스 이미지", "bluebox", "sm b");
}

function ns(t: number): string {
  let g =
    rect(20, 16, 320, 150, "soft", 6) +
    text(34, 36, "호스트의 프로세스", "h", "start");
  g +=
    rect(380, 16, 280, 150, "soft", 6) +
    text(394, 36, "컨테이너 안 ps", "h", "start");
  const rows = ["systemd", "dockerd", "앱", "다른 컨테이너의 앱"];
  const p = seg(t, 0, 0.55);
  rows.forEach((_, i) => {
    const y = 48 + i * 28 + 11;
    if (p > 0 && i === 2) g += dot(lerp(334, 404, p), lerp(y, 82, p));
    else if (p > 0) g += dot(lerp(334, 368, p), y, p >= 1 ? "off" : "act");
  });
  rows.forEach(
    (r, i) =>
      (g += box(34, 48 + i * 28, 292, 22, r, i === 2 ? "cmp" : "box", "sm b"))
  );
  if (p >= 1) g += box(396, 66, 248, 32, "PID 1  앱", "cmp", "mono b hot");
  g += text(360, 182, "PID namespace", "sm b hot");
  [0, 1].forEach(j => {
    const x = j ? 360 : 20;
    const w = j ? 300 : 320;
    const u = seg(t, 0.55 + j * 0.1, 0.9 + j * 0.1);
    g +=
      rect(x, 192, w, 86, "soft", 6) +
      text(x + 14, 212, "network namespace " + (j + 1), "sm mut", "start");
    if (u > 0 && u < 1) g += dot(lerp(x + 120, x + 190, u), 246);
    g += box(x + 16, 224, 90, 40, "eth0", "box", "mono b");
    g += box(
      x + 196,
      224,
      100,
      40,
      ":8080",
      u >= 1 ? "cmp" : "box",
      u >= 1 ? "mono b hot" : "mono b"
    );
  });
  return g;
}

function cgroup(t: number): string {
  let g = text(
    20,
    34,
    "docker run --memory=512m --cpus=1.5",
    "mono b",
    "start"
  );
  const bars: [string, number, number, string][] = [
    ["메모리", 86, 432, "한도 512m"],
    ["CPU", 170, 354, "한도 1.5 코어"],
  ];
  bars.forEach(([l, y, lim, lab]) => {
    const w = (lim - 120) * seg(t, 0, 0.8);
    g += text(20, y + 25, l, "b", "start") + rect(120, y, 520, 40, "panel", 6);
    if (w > 0.5)
      g +=
        rect(120, y, w, 40, t >= 0.8 ? "act" : "bluebox", 6) +
        dot(120 + w, y + 20, "box", 5);
    g +=
      line(lim, y - 10, lim, y + 50, "wire hot") +
      text(lim, y - 14, lab, "sm b hot");
  });
  return g;
}

function oom(t: number): string {
  const f = seg(t, 0, 0.4);
  const k = seg(t, 0.4, 0.8);
  let g =
    text(20, 56, "호스트 메모리", "b", "start") +
    rect(140, 36, 520, 30, "panel", 6);
  g += rect(140, 36, 520 * f, 30, f >= 1 ? "act" : "bluebox", 6);
  const dead = k >= 1;
  g += box(20, 130, 120, 50, "dockerd", "cmp", "b hot");
  const cs: [string, number][] = [
    ["컨테이너 A", 0.3],
    ["컨테이너 B", 0.5],
    ["컨테이너 C", 0.9],
  ];
  cs.forEach(([n, u], i) => {
    const x = 160 + i * 170;
    const w = i === 2 ? 160 : 150;
    const kill = i === 2 && dead;
    g += box(x, 130, w, 50, n, kill ? "act" : "cmp", kill ? "inv b" : "b hot");
    g +=
      rect(x, 188, w, 8, "panel", 3) + rect(x, 188, w * u * f, 8, "bluebox", 3);
  });
  if (k > 0 && k < 1) {
    const [x, y] = at(
      [
        [80, 74],
        [80, 108],
        [580, 108],
        [580, 126],
      ],
      k
    );
    g += dot(x, y, "act", 7) + text(x, y - 12, "OOM", "sm b hot");
  }
  g += text(80, 216, "OOM 우선순위 낮춤", "sm b");
  [235, 405, 580].forEach(x => (g += text(x, 216, "낮추지 않음", "sm mut")));
  g += text(
    340,
    244,
    "메모리를 가장 많이 쓴 C 가 종료되는 것은 예시",
    "sm mut"
  );
  if (dead) g += text(580, 264, "OOM 으로 종료", "sm b hot");
  return g;
}

export const viz: NetViz = {
  title:
    "컨테이너는 호스트 커널을 공유하는 프로세스에 namespace 와 cgroup 을 붙인 것",
  label:
    "VM 은 게스트 OS 를 따로 올리고 컨테이너는 호스트 커널을 공유하며, namespace 로 보이는 범위를, cgroup 으로 메모리와 CPU 한도를 정하고 OOM 이 나는 과정",
  W: 680,
  H: 290,
  scenes: () => [
    sc(
      "VM 은 하이퍼바이저가 가상화한 하드웨어 위에 앱마다 게스트 OS 를 올리고 컨테이너는 호스트 커널 하나 위에 앱만 올립니다.",
      compare,
      6
    ),
    sc("커널 취약점 하나가 커널을 공유하는 컨테이너 전부에 걸칩니다.", vuln, 7),
    sc(
      "Mac 이나 Windows 에서는 리눅스 이미지가 리눅스 VM 안의 커널 위에서 돕니다.",
      mac,
      8
    ),
    sc(
      "PID namespace 는 자기 프로세스만 PID 1 로 보여 주고 network namespace 는 컨테이너마다 eth0 와 포트를 따로 줍니다.",
      ns,
      9
    ),
    sc(
      "--memory 와 --cpus 값은 그 컨테이너 cgroup 의 메모리와 CPU 한도가 됩니다.",
      cgroup,
      6
    ),
    sc(
      "호스트 메모리가 차면 OOM 우선순위를 낮추지 않은 컨테이너가 먼저 종료될 수 있습니다.",
      oom,
      10
    ),
  ],
};
