import {
  arrow,
  circle,
  lerp,
  line,
  moveAlong,
  rect,
  text,
  type NetViz,
  type Scene,
} from "./svg.ts";

type Pt = [number, number];

const EX = (i: number) => 30 + i * 72;
const EX2 = (i: number) => 60 + i * 120;
const bx = (x: number, y: number, w: number, h: number, c: string, s: string) =>
  (c === "cmp" ? rect(x, y, w, h, "box", 6) : "") +
  rect(x, y, w, h, c, 6) +
  text(x + w / 2, y + h / 2 + 4, s, "b");
const ev = (x: number, i: number, c: string) =>
  bx(x, 24, 56, 34, c, "e" + (i + 1));
const pts = (p: Pt[]) => moveAlong(p, 60, (x, y): Pt => [x, y]);
const at = (a: Pt[], t: number): Pt =>
  a[Math.max(0, Math.min(59, Math.round(t * 60) - 1))];
const prog = (f: number, k: number, gap: number, len: number) =>
  (f - gap * k) / len;

function bar(k: number, label: string): string {
  return (
    text(30, 140, "현재 상태", "sm b", "start") +
    text(590, 140, label, "sm b hot", "end") +
    rect(30, 150, 560, 14, "panel", 4) +
    (k > 0 ? rect(30, 150, (560 * k) / 8, 14, "bluebox", 4) : "")
  );
}

const full = (x: number, snap: boolean, done: number, n = 8) => {
  let g = line(30, 96, 590, 96, "wire faint");
  for (let i = 0; i < n; i++)
    g += ev(EX(i), i, snap && i < 5 ? "panel" : i < done ? "cmp" : "box");
  if (snap)
    g += bx(EX(4) - 8, 108, 72, 22, "cmp", "스냅샷").replace(
      'class="b"',
      'class="sm b"'
    );
  return g + (x > 0 ? circle(x, 96, 7, "act") : "");
};
const cnt = (x: number) =>
  [0, 1, 2, 3, 4, 5, 6, 7].filter(i => 58 + 72 * i <= x).length;

const sc = (steps: string[], caption: string, stepMs = 80): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs,
  caption,
});

export const viz: NetViz = {
  title: "스냅샷과 재생의 주의점",
  label:
    "이벤트 재생을 스냅샷으로 줄이고 재생 때 외부 메시지 재전송과 시간 규칙과 옛 형식 이벤트를 다루는 과정",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    const S1 = [
      ...Array.from(
        { length: 8 },
        (_, i) => full(-20, false, 0, i + 1) + bar(0, "재생 0")
      ),
      ...Array.from({ length: 9 }, (_, i) => {
        const x = lerp(30, 562, (i + 1) / 9);
        const k = cnt(x);
        return full(x, false, k) + bar(k, "재생 " + k);
      }),
    ];
    const S2: string[] = [];
    for (let i = 1; i <= 3; i++)
      S2.push(full(-20, true, 0) + bar((5 * i) / 3, "재생 0"));
    for (let i = 1; i <= 5; i++) {
      const x = lerp(382, 562, i / 5);
      const k = cnt(x);
      S2.push(full(x, true, k) + bar(k, "재생 " + (k - 5)));
    }
    const S3: string[] = [];
    const S4: string[] = [];
    const lane = (
      hx: number,
      hw: number,
      ex: number,
      ew: number,
      n: number,
      gate: string | null,
      tok: string,
      hot: boolean
    ) => {
      let g = "";
      for (let i = 0; i < 3; i++)
        g += ev(EX(i), i, "cmp") + line(EX(i) + 28, 58, hx, 124, "wire faint");
      g += arrow(hx + hw, 130, ex - 2, 130);
      g +=
        tok +
        bx(hx, 110, hw, 40, "box", "이벤트 처리기").replace(
          'class="b"',
          'class="sm b"'
        );
      if (gate) g += gate;
      g +=
        bx(ex, 110, ew, 40, hot ? "cmp" : "box", "외부 시스템").replace(
          'class="b"',
          'class="sm b"'
        ) + text(ex + ew / 2, 102, "수신 " + n, "sm b hot");
      return g;
    };
    const P3 = (k: number): Pt[] => [
      [EX(k) + 28, 58],
      [250, 124],
      [362, 130],
      [538, 130],
    ];
    for (let f = 1; f <= 11; f++) {
      let tok = "";
      let done = 0;
      [0, 1, 2].forEach(k => {
        const u = prog(f, k, 2, 7);
        if (u >= 1) done++;
        else if (u > 0) tok += circle(...at(pts(P3(k)), u), 6, "act");
      });
      S3.push(lane(250, 110, 540, 110, 3 + done, null, tok, done > 0));
    }
    const P4 = (k: number): Pt[] => [
      [EX(k) + 28, 58],
      [220, 124],
      [378, 130],
    ];
    for (let f = 1; f <= 11; f++) {
      let tok = "";
      let hit = false;
      [0, 1, 2].forEach(k => {
        const u = prog(f, k, 1, 6);
        if (u > 0 && u < 1) tok += circle(...at(pts(P4(k)), u), 6, "act");
        else if (u >= 1 && u < 1.5) {
          hit = true;
          tok += circle(lerp(378, 330, (u - 1) / 0.5), 130, 6, "off");
        }
      });
      const gate =
        bx(380, 110, 100, 40, hit ? "cmp" : "box", "게이트웨이").replace(
          'class="b"',
          'class="sm b"'
        ) + text(430, 102, "재생 모드", "sm hot");
      S4.push(
        lane(220, 100, 550, 100, 3, gate, tok, false).replace(
          arrow(320, 130, 548, 130),
          arrow(320, 130, 378, 130) + arrow(480, 130, 548, 130)
        )
      );
    }
    const S5: string[] = [];
    for (let f = 1; f <= 11; f++) {
      let g =
        line(268, 16, 268, 190, "wire hot dash") +
        text(268, 208, "규칙 변경일", "sm hot");
      let tok = "";
      let hl = [false, false];
      for (let k = 0; k < 4; k++) {
        const u = prog(f, k, 2, 5);
        const to: Pt = [k < 2 ? 145 : 391, 150];
        if (u > 0 && u < 1)
          tok += circle(
            lerp(EX2(k) + 28, to[0], u),
            lerp(58, 150, u),
            6,
            "act"
          );
        if (u >= 1) hl[k < 2 ? 0 : 1] = true;
      }
      g += tok;
      for (let k = 0; k < 4; k++) g += ev(EX2(k), k, "box");
      g +=
        bx(60, 150, 170, 40, hl[0] ? "cmp" : "box", "이전 규칙") +
        bx(306, 150, 170, 40, hl[1] ? "cmp" : "box", "새 규칙");
      S5.push(g);
    }
    const S6: string[] = [];
    for (let f = 1; f <= 12; f++) {
      let tok = "";
      let done = 0;
      [0, 1, 2].forEach(k => {
        const u = prog(f, k, 2, 8);
        if (u >= 1) done++;
        if (u <= 0 || u >= 1) return;
        const x = lerp(112, 540, u);
        const c = x < 335 ? "off" : "bluebox";
        tok +=
          rect(x - 18, 108, 36, 20, c, 4) +
          text(x, 122, x < 335 ? "v1" : "v2", "sm b " + (x < 335 ? "" : "inv"));
      });
      S6.push(
        arrow(116, 118, 258, 118) +
          arrow(412, 118, 538, 118) +
          tok +
          bx(16, 90, 100, 56, "box", "저장된 이벤트").replace(
            'class="b"',
            'class="sm b"'
          ) +
          bx(260, 90, 150, 56, "cmp", "업캐스팅") +
          bx(540, 90, 110, 56, done ? "cmp" : "box", "새 코드")
      );
    }
    return [
      sc(S1, "이벤트가 하나씩 쌓이고, 처음부터 재생하면 전부 다시 거칩니다."),
      sc(S2, "e5 스냅샷에서 시작해 e6~e8 세 개만 재생합니다."),
      sc(S3, "재생하면 같은 메시지가 외부로 다시 나갑니다."),
      sc(S4, "게이트웨이가 재생 모드의 호출을 막습니다."),
      sc(S5, "규칙 변경일을 기준으로 전략을 고릅니다."),
      sc(S6, "옛 형식 이벤트는 업캐스팅으로 새 형식이 됩니다."),
    ];
  },
};
