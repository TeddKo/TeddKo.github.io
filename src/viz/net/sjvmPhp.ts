import {
  arrow,
  lerp,
  line,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { at, bx, chip, dot, lab, scn, seg } from "./sjvmKit.ts";

const STAGE = ["스크립트 시작", "부트스트랩", "실행", "상태 폐기"];
const SX = [85, 245, 405, 565];

function fpm(t: number): string {
  const r = t < 0.5 ? 0 : 1;
  const p = seg(t, r * 0.5 + 0.02, r * 0.5 + 0.48);
  const x = lerp(SX[0], SX[3], p);
  const on = SX.findIndex(c => Math.abs(x - c) < 48);
  const boots = (p > 0.3 ? 1 : 0) + r;
  let g = line(40, 104, 640, 104, "wire faint dash");
  STAGE.forEach((s, i) => {
    g += bx(20 + i * 160, 40, 130, 44, on === i ? "cmp" : "box", s);
  });
  const mid = p > 0.55 && p < 0.9;
  if (mid) g += chip(335, 132, 140, "cmp", "요청 상태");
  g += dot(x, 104, "R" + (r + 1), "act", 11);
  return g + lab(340, 186, "부트스트랩 " + boots + "회", "b");
}

function scale(t: number): string {
  const ys = [30, 82, 134, 186];
  const qy = [48, 74, 100, 126];
  let g = lab(30, 24, "요청", "h", "start");
  for (let k = 0; k < 4; k++) {
    const arrive =
      k < 3 ? seg(t, 0.05 + k * 0.08, 0.4 + k * 0.08) : seg(t, 0.66, 1);
    if (k < 3 || t >= 0.6)
      g += bx(
        300,
        ys[k] - 4,
        200,
        40,
        arrive >= 1 ? "cmp" : k === 3 ? "off" : "box",
        "FPM 프로세스 " + (k + 1)
      );
    g += dot(
      lerp(40, 280, arrive),
      lerp(qy[k], ys[k] + 16, arrive),
      "R" + (k + 1),
      "act",
      10
    );
  }
  if (t >= 0.6) g += lab(520, 208, "프로세스 추가", "sm b hot", "start");
  return g;
}

const LOOP: [number, number][] = [
  [190, 108],
  [600, 108],
  [636, 108],
  [636, 150],
  [190, 150],
  [190, 108],
];

function worker(t: number): string {
  const boot = seg(t, 0, 0.2);
  let g =
    bx(
      20,
      70,
      130,
      50,
      boot >= 1 ? "cmp" : "box",
      "앱 부팅",
      boot >= 1 ? "메모리에 유지" : ""
    ) +
    rect(170, 30, 480, 140, "panel", 8) +
    lab(410, 52, "워커 스크립트", "h") +
    rect(210, 76, 370, 44, "cmp", 6) +
    text(395, 92, "frankenphp_handle_request()", "mono b") +
    arrow(152, 108, 208, 108, "wire hot") +
    line(590, 108, 636, 108, "wire") +
    line(636, 108, 636, 150, "wire") +
    line(636, 150, 194, 150, "wire hot dash") +
    arrow(190, 148, 190, 112, "wire hot dash") +
    lab(615, 130, "루프", "sm mut", "end");
  if (boot < 1) g += rect(20, 70, 130 * boot, 4, "bluebox", 2);
  for (let k = 0; k < 3; k++) {
    const p = seg(t, 0.16 + k * 0.2, 0.5 + k * 0.2);
    if (p > 0 && p < 1) {
      const [x, y] = at(LOOP, p);
      g += dot(x, y, "R" + (k + 1), "act", 10);
    }
  }
  return g + lab(85, 150, "부트스트랩 " + (boot >= 1 ? 1 : 0) + "회", "b");
}

function leak(t: number): string {
  const a = seg(t, 0.05, 0.4);
  const b = seg(t, 0.5, 0.9);
  const inA = a > 0.2 && a < 0.9;
  const inB = b > 0.2 && b < 0.9;
  const kept = a >= 0.5;
  let g =
    lab(170, 28, "요청마다 초기화", "h") +
    lab(510, 28, "요청을 넘어 남음", "h");
  ["슈퍼글로벌", "요청 본문"].forEach((s, i) => {
    g += chip(90, 50 + i * 34, 160, "box", s);
    if (inA) g += dot(262, 61 + i * 34, "A", "act", 8);
    if (inB) g += dot(262, 61 + i * 34, "B", "bluebox", 8);
  });
  ["정적 변수", "전역 변수", "메모리 캐시"].forEach((s, i) => {
    g += chip(430, 50 + i * 34, 160, b >= 0.5 ? "act" : "cmp", s);
    if (kept) g += dot(604, 61 + i * 34, "A", b >= 0.5 ? "box" : "act", 8);
  });
  if (a > 0 && a < 1) g += dot(lerp(60, 620, a), 190, "A", "act", 11);
  if (b > 0 && b < 1) g += dot(lerp(60, 620, b), 190, "B", "bluebox", 11);
  return g;
}

export const viz: NetViz = {
  title: "PHP 는 요청마다 상태를 버리고, 워커 모드는 부팅한 앱을 메모리에 둔다",
  label:
    "PHP-FPM 이 요청마다 부트스트랩하고 상태를 버리는 과정, 프로세스를 늘려 확장하는 모습, FrankenPHP 워커 모드가 앱을 한 번 부팅해 요청을 루프로 처리하는 모습, 정적 변수에 남은 값이 다음 요청에 보이는 모습",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    return [
      scn("요청마다 처음부터 부트스트랩하고 끝나면 상태를 버립니다.", 16, fpm),
      scn(
        "세 프로세스가 다 차면 네 번째 요청은 새 프로세스로 받습니다.",
        14,
        scale
      ),
      scn(
        "앱 부팅은 한 번, 요청 점은 루프를 돌며 차례로 처리됩니다.",
        16,
        worker
      ),
      scn(
        "정적 변수에 둔 사용자 A 의 값이 사용자 B 의 요청에도 남습니다.",
        16,
        leak
      ),
    ];
  },
};
