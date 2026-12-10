import { circle, line, rect, text, type NetViz } from "./svg.ts";
import { at, chip, sc, seg } from "./kcpsKit.ts";

const X0 = 190;
const XB = 250;
const CH = 150;
const XEND = 560;
export const TICKS = [230, 310, 390, 470, 550];
export const CANCEL_X = 300;
/** 취소 신호가 도착한 뒤 처음 만나는 중단 지점. */
export const stopsAt = (cancelX: number) =>
  TICKS.find(x => x >= cancelX) ?? null;

const row = (y: number, label: string) =>
  text(20, y + 4, label, "b", "start") +
  rect(X0, y - 14, XEND - X0, 28, "soft", 6);
const bar = (y: number, x1: number, cls: string) =>
  x1 > X0 + 1 ? rect(X0, y - 12, x1 - X0, 24, cls, 5) : "";
const xmark = (x: number, y: number) =>
  line(x - 6, y - 6, x + 6, y + 6, "wire hot") +
  line(x - 6, y + 6, x + 6, y - 6, "wire hot");

/** 점 목록을 따라 t(0~1) 만큼 간 위치. */
const along = (pts: [number, number][], t: number): [number, number] => {
  const d = pts
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let r = t * d.reduce((a, b) => a + b, 0);
  for (let i = 0; i < d.length; i++) {
    if (r <= d[i]) return at(pts[i], pts[i + 1], d[i] ? r / d[i] : 1);
    r -= d[i];
  }
  return pts[pts.length - 1];
};

const YP = 50;
const YA = 110;
const YB = 170;
const CALLER = rect(580, 30, 82, 40, "box", 6) + text(621, 55, "호출자", "b");

const tree = () =>
  row(YP, "coroutineScope") + row(YA, "자식 A") + row(YB, "자식 B");

export const viz: NetViz = {
  title: "구조적 동시성: 자식 하나의 실패가 퍼지는 길",
  label:
    "자식 B 의 예외가 부모로 올라가 형제 A 를 취소하고 호출자에게 전파되는 과정과, 취소가 중단 지점에서만 받아들여지는 과정",
  W: 680,
  H: 230,
  scenes() {
    const x1 = (t: number) => X0 + (XB - X0) * t;
    return [
      sc(
        12,
        t => {
          const g = tree();
          const e = x1(seg(t, 0, 0.8));
          return (
            g +
            CALLER +
            bar(YP, e, "bluebox") +
            bar(YA, e, "bluebox") +
            bar(YB, e, "bluebox") +
            text(XEND - 8, YA + 4, "delay(1000)", "mono sm mut", "end") +
            text(XEND - 8, YB + 4, "delay(50)", "mono sm mut", "end") +
            (t > 0.85 ? chip(XB, YB, "예외", "act") : "")
          );
        },
        "부모 아래에서 자식 A, B 가 함께 돌다가 delay(50) 이 짧은 B 가 먼저 예외를 던집니다."
      ),
      sc(
        12,
        t => {
          const up = seg(t, 0, 0.5);
          const down = seg(t, 0.5, 0.85);
          let g =
            tree() +
            CALLER +
            bar(YP, XB, up >= 1 ? "off" : "bluebox") +
            bar(YA, XB, down >= 1 ? "off" : "bluebox") +
            bar(YB, XB, "off") +
            xmark(XB, YB);
          g += text(XEND - 60, YA + 4, "never", "mono sm mut");
          if (up < 1)
            g += chip(
              ...along(
                [
                  [XB, YB],
                  [CH, YB],
                  [CH, YP],
                  [XB, YP],
                ],
                up
              ),
              "예외",
              "act"
            );
          if (up >= 1 && down < 1)
            g += chip(...at([XB, YP + 24], [XB, YA - 24], down), "취소", "act");
          if (down >= 1) g += xmark(XB, YA);
          return g;
        },
        "B 의 예외가 부모로 올라가고, 부모는 아직 도는 A 에 취소를 내려보냅니다."
      ),
      sc(
        10,
        t => {
          const a = seg(t, 0, 1);
          return (
            tree() +
            bar(YP, XB, "off") +
            bar(YA, XB, "off") +
            bar(YB, XB, "off") +
            xmark(XB, YB) +
            xmark(XB, YA) +
            text(XEND - 60, YA + 4, "never", "mono sm mut") +
            rect(580, 30, 82, 40, a >= 1 ? "cmp" : "box", 6) +
            text(621, 55, "호출자", "b") +
            chip(...at([XB + 90, YP], [560, YP], a), "예외", "act")
          );
        },
        "예외는 coroutineScope 밖의 호출자에게 전파됩니다."
      ),
      sc(
        14,
        t => {
          const x = X0 + (XEND - X0) * seg(t, 0, 1);
          const stop = stopsAt(CANCEL_X)!;
          const sig = t > 0.35;
          const cut = Math.min(x, stop);
          let g =
            text(20, YA + 4, "중단 지점 있음", "b", "start") +
            rect(X0, YA - 14, XEND - X0, 28, "soft", 6) +
            text(20, YB + 4, "중단 지점 없음", "b", "start") +
            rect(X0, YB - 14, XEND - X0, 28, "soft", 6) +
            bar(YA, cut, x >= stop ? "off" : "bluebox") +
            bar(YB, x, "bluebox");
          for (const tx of TICKS)
            g += circle(tx, YA, 4, x >= tx ? "box" : "panel");
          if (sig)
            g +=
              line(CANCEL_X, 56, CANCEL_X, 190, "wire hot dash") +
              chip(CANCEL_X, 44, "취소 신호", "act");
          if (x >= stop)
            g +=
              xmark(stop, YA) +
              text(
                stop + 12,
                YA - 22,
                "CancellationException",
                "mono sm hot",
                "start"
              );
          if (x >= XEND) g += text(XEND + 8, YB + 4, "끝", "b");
          return g;
        },
        "취소는 협력적이라 다음 중단 지점에서 받아들여지고, 중단 지점이 없는 계산은 끝까지 갑니다."
      ),
    ];
  },
};
