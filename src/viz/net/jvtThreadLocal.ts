import { line, rect, text, type NetViz } from "./svg.ts";
import { chip, mv as lerp2, scene, seg, type Pt } from "./jvtKit.ts";

const ROW = (k: number) => 62 + k * 40;
const SLOT = (ox: number, i: number): Pt => [ox + 30 + i * 36, 190];
const mv = (a: Pt, b: Pt, p: number, s = 0, e = 1) => lerp2(a, b, seg(p, s, e));

function frame(
  ox: number,
  head: string,
  right: boolean,
  o: {
    p: number;
    first: number;
    made: number;
    shared: boolean;
    label: string;
    still?: boolean;
    drop?: boolean;
  }
): string {
  const { first, made, shared, label, still, drop } = o;
  const p = still ? 1 : o.p;
  let g =
    rect(ox, 8, 320, 234, "panel", 8) +
    text(ox + 160, 28, head, "h") +
    text(ox + 160, 228, label, "sm mut");
  if (right && !shared)
    g += text(ox + 24, 214, "생성된 포매터", "sm mut", "start");
  for (let k = 0; k < 2; k++) {
    const y = ROW(k);
    const id = first + k;
    if (!right) {
      const live = made > k;
      const hit = first > 1 && p > 0.45 && p < 0.8;
      const born = first === 1 ? p > 0.5 : true;
      g += text(ox + 100, y - 14, "T" + (k + 1), "sm mut");
      g += rect(ox + 80, y - 11, 40, 22, "box", 5);
      if (live && born) {
        g += line(ox + 120, y, ox + 160, y, hit ? "wire hot" : "wire ink");
        g +=
          rect(ox + 160, y - 11, 56, 22, hit ? "act" : "bluebox", 5) +
          text(ox + 188, y + 4, "포매터", "sm b inv");
      }
      if (p < 0.9 && !still) {
        const [x] = mv([ox + 30, y], [ox + 62, y], p, 0, 0.4);
        g += chip(x, y, "t" + id);
      }
    } else if (!shared && !drop) {
      const y2 = y;
      const [vx] = mv([ox + 30, y2], [ox + 90, y2], p, 0, 0.4);
      if (p < 0.9) g += chip(vx, y2, "V" + id, "run");
      if (p > 0.45) {
        const to = SLOT(ox, made - 2 + k);
        const [x, y3] = mv([ox + 125, y2], to, p, 0.45, 0.9);
        g += rect(x - 14, y3 - 11, 28, 22, "bluebox", 4);
      }
    }
  }
  if (right) {
    const n = shared ? 0 : drop ? made : made - (p > 0.45 ? 2 : 0);
    for (let i = 0; i < n && !shared; i++) {
      const [x, y] = SLOT(ox, i);
      const fall = drop ? 8 * seg(p, 0.3, 1) : 0;
      g += rect(
        x - 14,
        y - 11 + fall,
        28,
        22,
        drop && p > 0.3 ? "off" : "bluebox",
        4
      );
    }
    if (shared) {
      g +=
        rect(ox + 190, 90, 120, 30, "act", 6) +
        text(ox + 250, 109, "DateTimeFormatter", "sm b inv");
      for (let k = 0; k < 3; k++) {
        const y = ROW(k);
        const hit = p > 0.5;
        const [x] = mv([ox + 30, y], [ox + 90, y], p, 0, 0.4);
        g += chip(x, y, "V" + (k + 1), "run");
        g += line(ox + 110, y, ox + 190, 105, hit ? "wire hot" : "wire faint");
      }
    }
  }
  return g;
}

export const viz: NetViz = {
  title: "ThreadLocal 에 포매터를 캐시하던 코드 (예시)",
  label:
    "스레드 풀에서는 스레드마다 캐시한 포매터를 재사용하지만 태스크마다 새 가상 스레드가 생기면 포매터도 매번 새로 생기고 공유 DateTimeFormatter 로 바꾸면 하나로 끝나는 과정",
  W: 680,
  H: 250,
  scenes() {
    const L = 10;
    const R = 350;
    const mk = (
      a: number,
      ln: number,
      rn: number,
      lab: [string, string],
      cap: string,
      shared = false,
      drop = false
    ) =>
      scene(
        p =>
          frame(L, "스레드 풀 + ThreadLocal", false, {
            p,
            first: a,
            made: Math.min(2, ln),
            shared: false,
            label: lab[0],
            still: shared,
          }) +
          frame(
            R,
            shared ? "가상 스레드 + 공유 포매터" : "가상 스레드 · 태스크당 1개",
            true,
            { p, first: a, made: rn, shared, label: lab[1], drop }
          ),
        cap
      );
    return [
      mk(
        1,
        2,
        2,
        ["생성 2", "생성 2"],
        "첫 두 태스크는 양쪽 모두 포매터를 새로 만듭니다."
      ),
      mk(
        3,
        2,
        4,
        ["생성 2", "생성 4"],
        "풀의 스레드는 캐시한 포매터를 재사용하지만 가상 스레드는 태스크마다 새로 만듭니다."
      ),
      mk(
        5,
        2,
        6,
        ["생성 2", "생성 6"],
        "태스크가 늘수록 가상 스레드 쪽 생성 수만 늘어납니다."
      ),
      mk(
        7,
        2,
        6,
        ["생성 2", "생성 6 · 버려짐"],
        "가상 스레드가 끝나면 ThreadLocal 에 담긴 포매터도 함께 버려집니다.",
        false,
        true
      ),
      mk(
        1,
        2,
        1,
        ["생성 2", "생성 1"],
        "불변이고 공유 가능한 포매터 하나를 모든 가상 스레드가 씁니다.",
        true
      ),
    ];
  },
};
