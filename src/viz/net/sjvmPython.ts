import { arrow, lerp, line, rect, type NetViz, type Scene } from "./svg.ts";
import { at, bx, cores, dot, lab, scn, seg } from "./sjvmKit.ts";

function wsgi(t: number): string {
  const r1 = seg(t, 0.02, 0.3);
  const r1o = seg(t, 0.5, 0.7);
  const r2 = seg(t, 0.5, 0.7);
  const r2o = seg(t, 0.85, 1);
  const busy1 = r1 >= 1 && r1o < 1;
  const busy2 = r2 >= 1 && r2o < 1;
  let g =
    bx(
      260,
      40,
      140,
      86,
      busy1 || busy2 ? "cmp" : "box",
      "동기 함수",
      "워커 1개"
    ) +
    lab(30, 40, "요청", "h", "start") +
    lab(560, 40, "응답", "h", "start");
  const x1 = r1o > 0 ? lerp(330, 620, r1o) : lerp(70, 330, r1);
  g += dot(x1, 100, "1", r1o > 0 ? "bluebox" : "act", 11);
  const x2 = r2o > 0 ? lerp(330, 620, r2o) : r2 > 0 ? lerp(30, 330, r2) : 30;
  g += dot(x2, 100, "2", r2o > 0 ? "bluebox" : t < 0.5 ? "off" : "act", 11);
  return (
    g + (t > 0.1 && t < 0.5 ? lab(30, 132, "대기", "sm b hot", "start") : "")
  );
}

function asgi(t: number): string {
  let g =
    bx(20, 70, 110, 52, "box", "WebSocket") +
    bx(270, 70, 100, 52, "cmp", "서버") +
    bx(520, 70, 140, 52, "box", "비동기 앱") +
    line(130, 96, 270, 96, "wire hot") +
    arrow(372, 84, 518, 84, "wire blue") +
    arrow(518, 110, 372, 110, "wire hot") +
    lab(445, 76, "receive", "sm mono blue") +
    lab(445, 128, "send", "sm mono hot") +
    lab(200, 88, "연결 유지", "sm b hot");
  for (let r = 0; r < 2; r++) {
    const o = r * 0.5;
    const inP = seg(t, o, o + 0.25);
    const outP = seg(t, o + 0.28, o + 0.5);
    if (inP > 0 && inP < 1) {
      const [x, y] = at(
        [
          [130, 96],
          [262, 96],
          [285, 84],
          [520, 84],
        ],
        inP
      );
      g += dot(x, y, "", "bluebox", 6);
    }
    if (outP > 0 && outP < 1) {
      const [x, y] = at(
        [
          [520, 110],
          [285, 110],
          [262, 96],
          [130, 96],
        ],
        outP
      );
      g += dot(x, y, "", "act", 6);
    }
  }
  return g;
}

const TY = [40, 90, 140];
function gil(t: number): string {
  const trans = (a: number) => seg(t, a, a + 0.1);
  const y = (i: number) => TY[i] + 20;
  const ty =
    t < 0.5 ? lerp(y(0), y(1), trans(0.28)) : lerp(y(1), y(2), trans(0.62));
  const hold = Math.round((ty - y(0)) / 50);
  let g = lab(20, 24, "CPython 프로세스 1개", "h", "start");
  TY.forEach((yy, i) => {
    g += bx(
      20,
      yy,
      120,
      40,
      i === hold && Math.abs(ty - y(i)) < 2 ? "cmp" : "off",
      "스레드 " + (i + 1)
    );
  });
  g += dot(160, ty, "GIL", "act", 14);
  g += line(176, ty, 394, 80, "wire hot dash");
  g += cores(400, 66, 4, 1);
  return g;
}

function procs(t: number): string {
  let g = "";
  const lit = [0, 1, 2].filter(
    k => seg(t, k * 0.25 + 0.2, k * 0.25 + 0.4) >= 1
  ).length;
  for (let k = 0; k < 3; k++) {
    const y = 20 + k * 62;
    const up = seg(t, k * 0.25, k * 0.25 + 0.15);
    if (up > 0) {
      g +=
        rect(20, y, 260, 50, "panel", 6) +
        lab(30, y + 16, "프로세스 " + (k + 1), "sm mut", "start");
      g += bx(30, y + 22, 90, 24, "cmp", "스레드");
      g += dot(150, y + 34, "GIL", "act", 12);
      const p = seg(t, k * 0.25 + 0.15, k * 0.25 + 0.4);
      const [x, yy] = at(
        [
          [172, y + 34],
          [400 + k * 60 + 25, 70 + 15],
        ],
        p
      );
      if (p > 0 && p < 1) g += dot(x, yy, "", "act", 5);
    }
  }
  return g + cores(400, 70, 4, lit);
}

function free(t: number): string {
  const gone = seg(t, 0.05, 0.3);
  const par = t >= 0.35;
  let g = lab(20, 22, "free-threaded 빌드", "h", "start");
  [34, 70, 106].forEach((yy, i) => {
    g += bx(
      20,
      yy,
      120,
      30,
      i === 0 || par ? "cmp" : "off",
      "스레드 " + (i + 1)
    );
  });
  if (gone < 1)
    g += dot(
      lerp(160, 260, gone),
      49 - 30 * gone,
      "GIL",
      gone > 0.5 ? "off" : "act",
      14
    );
  g += cores(400, 50, 4, par ? 3 : 1);
  const on = seg(t, 0.55, 0.95);
  g +=
    bx(40, 160, 180, 44, "box", "Phase I") +
    bx(250, 160, 180, 44, "cmp", "Phase II", "3.14") +
    bx(460, 160, 180, 44, "off", "Phase III");
  g += dot(lerp(130, 340, on), 148, "", "act", 6);
  return g;
}

export const viz: NetViz = {
  title: "Python 서버의 WSGI 와 ASGI, 그리고 GIL 이 풀리는 순서",
  label:
    "WSGI 가 요청을 하나씩 처리하고 ASGI 가 연결을 열어 둔 채 메시지를 주고받는 모습, GIL 토큰을 쥔 스레드만 실행되는 모습, 프로세스를 늘려 병렬성을 얻는 모습, free-threaded 빌드의 지원 단계",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    return [
      scn("요청 1 이 응답으로 나갈 때까지 요청 2 는 기다립니다.", 14, wsgi, 85),
      scn(
        "ASGI 는 연결을 연 채 receive 와 send 로 메시지를 주고받습니다.",
        16,
        asgi
      ),
      scn("GIL 을 쥔 스레드 하나만 바이트코드를 실행합니다.", 14, gil, 85),
      scn(
        "프로세스가 하나 늘 때마다 켜지는 코어도 하나씩 늡니다.",
        14,
        procs,
        85
      ),
      scn(
        "free-threaded 빌드는 GIL 없이 돌고 3.14 는 Phase II 입니다.",
        14,
        free
      ),
    ];
  },
};
