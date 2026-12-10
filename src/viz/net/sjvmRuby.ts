import { arrow, lerp, rect, type NetViz, type Scene } from "./svg.ts";
import { at, bx, chip, cores, dot, lab, scn, seg } from "./sjvmKit.ts";

function gvl(t: number): string {
  const n = 4;
  const slot = t * n;
  const k = Math.min(n - 1, Math.floor(slot));
  const mv = k < n - 1 ? seg(slot - k, 0.5, 1) : 0;
  const cc = (i: number) => 34 + i * 100 + 45;
  const holder = mv >= 0.5 ? k + 1 : k;
  let g =
    rect(20, 28, 420, 96, "panel", 8) +
    lab(32, 46, "Puma 프로세스 1개", "h", "start");
  for (let i = 0; i < n; i++)
    g += chip(
      34 + i * 100,
      90,
      90,
      i === holder ? "act" : "off",
      "스레드 " + (i + 1)
    );
  g += dot(
    lerp(cc(k), cc(Math.min(k + 1, n - 1)), mv),
    70,
    "GVL",
    "bluebox",
    11
  );
  return g + cores(130, 170, 4, 1);
}

function threads(t: number): string {
  const n = 2 + Math.floor(seg(t, 0, 0.7) * 3.999);
  const w = (t * 1.5) % 1;
  const u = (n - 1) * (1 - Math.abs(1 - 2 * w));
  const k = Math.round(u);
  let g =
    rect(20, 28, 600, 96, "panel", 8) +
    lab(32, 46, "Puma 프로세스 1개", "h", "start");
  for (let i = 0; i < n; i++)
    g += chip(
      34 + i * 114,
      90,
      100,
      i === k ? "act" : "off",
      "스레드 " + (i + 1)
    );
  g += dot(34 + u * 114 + 50, 70, "GVL", "bluebox", 11);
  return g + cores(130, 170, 4, 1) + lab(500, 190, "스레드 " + n + "개", "b");
}

function procs(t: number): string {
  let g = "";
  const lit = [0, 1, 2, 3].filter(
    k => seg(t, k * 0.2, k * 0.2 + 0.2) >= 1
  ).length;
  for (let k = 0; k < 4; k++) {
    const up = seg(t, k * 0.2, k * 0.2 + 0.2);
    if (up <= 0 && k > 0) continue;
    const y = 10 + k * 36;
    g +=
      rect(20, y, 440, 30, "panel", 6) +
      lab(30, y + 19, "프로세스 " + (k + 1), "sm mut", "start");
    const run = Math.floor((t * 2 + k * 0.3) * 5) % 5;
    for (let i = 0; i < 5; i++)
      g += chip(130 + i * 64, y + 4, 58, i === run ? "act" : "off", "스레드");
  }
  return g + cores(130, 170, 4, Math.max(1, lit));
}

function rails(t: number): string {
  const p = seg(t, 0.05, 0.5);
  const to = (k: number) => seg(t, 0.5 + k * 0.1, 0.7 + k * 0.1);
  let g =
    rect(8, 20, 664, 196, "soft", 10) +
    lab(24, 40, "Kamal 2 배포", "sm b hot", "start") +
    chip(20, 81, 90, "box", "트래픽") +
    bx(150, 82, 110, 68, "box", "Thruster", "정적 파일·압축") +
    bx(310, 82, 90, 68, "box", "Puma") +
    rect(480, 56, 180, 130, "panel", 8) +
    lab(570, 74, "데이터베이스", "h");
  ["Solid Queue", "Solid Cache", "Solid Cable"].forEach((s, i) => {
    g += chip(500, 92 + i * 30, 140, to(i) >= 1 ? "act" : "cmp", s);
  });
  g +=
    arrow(112, 92, 148, 92, "wire") +
    arrow(262, 92, 308, 92, "wire") +
    arrow(402, 92, 478, 92, "wire faint");
  if (p < 1) {
    const [x, y] = at(
      [
        [112, 92],
        [400, 92],
      ],
      p
    );
    g += dot(x, y, "", "act", 6);
  }
  for (let i = 0; i < 3; i++) {
    const q = to(i);
    if (q > 0 && q < 1) {
      const [x, y] = at(
        [
          [400, 92],
          [440, 92],
          [500, 103 + i * 30],
        ],
        q
      );
      g += dot(x, y, "", "act", 5);
    }
  }
  return g;
}

export const viz: NetViz = {
  title:
    "Rails 서버는 Puma 의 여러 프로세스 × 프로세스당 여러 스레드로 GVL 을 우회한다",
  label:
    "GVL 을 쥔 스레드 하나만 Ruby 코드를 실행하는 모습, 스레드를 늘려도 코어는 하나만 쓰고 프로세스를 늘려야 코어를 다 쓰는 모습, Rails 8 의 Thruster, Puma, Solid 큐·캐시·Cable 배포 구성",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    return [
      scn("GVL 을 쥔 스레드 하나만 Ruby 코드를 실행합니다.", 14, gvl),
      scn("스레드가 늘어도 켜진 코어는 하나입니다.", 14, threads),
      scn("프로세스가 늘 때마다 켜진 코어가 하나씩 늡니다.", 14, procs),
      scn(
        "트래픽은 Thruster 와 Puma 를 거치고 큐·캐시·Cable 은 DB 가 맡습니다.",
        16,
        rails
      ),
    ];
  },
};
