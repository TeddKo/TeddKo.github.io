import { arrow, lerp, line, rect, type NetViz, type Scene } from "./svg.ts";
import { at, bx, chip, dot, lab, scn, seg } from "./sjvmKit.ts";

function strip(t: number): string {
  const p = seg(t, 0.1, 0.7);
  const cut = p > 0.5;
  let g =
    lab(20, 56, "app.ts", "b", "start") +
    lab(20, 172, "실행", "b", "start") +
    rect(100, 92, 560, 30, "cmp", 6) +
    lab(650, 112, "타입 제거", "b hot", "end");
  const y = lerp(44, 150, p);
  if (cut) g += rect(250, 150, 70, 22, "soft", 4);
  g += chip(120, y, 70, "box", "let n");
  g += chip(330, y, 50, "box", "= 1");
  if (!cut) g += chip(250, y, 70, "cmp", ": number");
  else if (p < 0.65) g += chip(250, 90 - 14, 70, "off", ": number");
  return g;
}

function unsupported(t: number): string {
  const go = seg(t, 0.1, 0.45);
  const back = seg(t, 0.5, 0.85);
  const x = lerp(lerp(120, 262, go), 150, back);
  const ys = [40, 90, 140];
  let g = bx(400, 28, 130, 150, "cmp", "타입 제거");
  ["enum", "namespace"].forEach((s, i) => {
    g += chip(x, ys[i] + 14, 100, back > 0 ? "off" : "box", s);
  });
  g += chip(
    lerp(120, 262, go),
    ys[2] + 14,
    100,
    go >= 1 ? "off" : "box",
    "tsconfig.json"
  );
  if (back > 0)
    g +=
      lab(545, 60, "지원 안 함", "sm b hot", "start") +
      lab(545, 110, "지원 안 함", "sm b hot", "start");
  if (go >= 1) g += lab(545, 160, "무시", "sm b hot", "start");
  return g;
}

function tsc(t: number): string {
  const a = seg(t, 0.05, 0.4);
  const b = seg(t, 0.4, 0.8);
  let g =
    chip(20, 99, 80, "cmp", "app.ts") +
    bx(300, 36, 150, 44, b > 0.5 ? "cmp" : "box", "Node.js 실행") +
    (a >= 1
      ? bx(300, 130, 150, 44, "act", "tsc 검사").replace(
          'class="b"',
          'class="b inv"'
        )
      : bx(300, 130, 150, 44, "box", "tsc 검사")) +
    arrow(102, 105, 296, 62, "wire") +
    arrow(102, 115, 296, 150, "wire");
  if (a < 1) {
    const [x, y] = at(
      [
        [102, 115],
        [296, 150],
      ],
      a
    );
    g += dot(x, y, "", "act", 6);
  }
  const [bx2, by2] = at(
    [
      [102, 105],
      [296, 62],
      [452, 62],
    ],
    b
  );
  if (b > 0) g += dot(bx2, by2, "", "bluebox", 6);
  if (a >= 1) g += lab(470, 156, "타입 오류 보고", "sm b hot", "start");
  if (b >= 1) g += lab(470, 66, "그대로 실행", "sm b", "start");
  return g;
}

function annot(t: number): string {
  const px = lerp(40, 640, t);
  const defAt = 125;
  const clsAt = 380;
  const useAt = 520;
  let g =
    lab(20, 30, "이전", "b", "start") + lab(20, 130, "3.14", "b", "start");
  g +=
    line(40, 96, 640, 96, "wire faint") + line(40, 196, 640, 196, "wire faint");
  g += chip(60, 42, 130, "box", "def f(u: User)");
  g += chip(330, 42, 100, "off", "class User");
  g += chip(60, 142, 130, "box", "def f(u: User)");
  g += chip(330, 142, 100, px >= clsAt ? "cmp" : "off", "class User");
  g += chip(490, 142, 150, px >= useAt ? "cmp" : "off", "get_type_hints(f)");
  if (px >= defAt)
    g +=
      dot(Math.min(px, 200), 76, "", "box", 6) +
      lab(215, 80, "NameError", "sm b hot", "start");
  else g += dot(px, 76, "", "act", 6);
  g += dot(
    Math.min(Math.max(px, defAt), useAt),
    176,
    "",
    px >= useAt ? "bluebox" : "act",
    6
  );
  if (px >= useAt) g += lab(500, 206, "평가됨", "sm b", "start");
  else if (px >= defAt) g += lab(215, 206, "평가 보류", "sm mut", "start");
  g += line(px, 30, px, 210, "wire hot dash");
  return g;
}

export const viz: NetViz = {
  title: "TypeScript 타입 제거와 Python 어노테이션 평가 시점",
  label:
    "Node.js 가 TypeScript 타입 문법만 지우고 실행하는 모습, enum 과 namespace 를 지원하지 않고 tsconfig.json 을 무시하는 모습, tsc 가 따로 검사하는 모습, Python 3.14 가 어노테이션을 필요할 때 평가하는 모습",
  W: 680,
  H: 236,
  scenes(): Scene[] {
    return [
      scn(
        "Node.js 는 타입 문법만 공백으로 바꾸고 그대로 실행합니다.",
        14,
        strip
      ),
      scn(
        "enum 과 런타임 코드가 있는 namespace 는 지원하지 않습니다.",
        14,
        unsupported
      ),
      scn("타입 검사는 tsc 가 따로 맡습니다.", 14, tsc),
      scn(
        "이전에는 def 시점에 NameError 로 멈추고, 3.14 는 get_type_hints() 를 부를 때 평가해 뒤에 오는 class 를 읽습니다.",
        16,
        annot
      ),
    ];
  },
};
