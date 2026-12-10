import { lerp, rect, text, tween, type NetViz, type Scene } from "./svg.ts";

/** 원문 예제 payload 를 UTF-8 로 직접 센 바이트 수. */
export const BYTES = {
  indented: { xmlEl: 809, xmlAttr: 432, json: 476 },
  minified: { xmlEl: 548, xmlAttr: 379, json: 309 },
  gzip: { xmlEl: 250, xmlAttr: 227, json: 188 },
};
export const ratio = (a: number, b: number) => Math.round((a / b) * 100) / 100;

type Vals = { xmlEl: number; xmlAttr: number; json: number };
const arr = (v: Vals) => [v.xmlEl, v.xmlAttr, v.json];
const mix = (a: number[], b: number[], t: number) =>
  a.map((x, i) => lerp(x, b[i], t));

const NAMES = ["XML (요소만)", "XML (속성 활용)", "JSON"];
const MAXW = 400;
const px = (n: number) => Math.round((n / BYTES.indented.xmlEl) * MAXW);
const N = 8;

/** from 이 있으면 줄어든 만큼의 꼬리 조각이 아래로 떨어진다. */
function bars(
  head: string,
  cur: number[],
  from?: number[],
  t = 1,
  tags: string[] = []
) {
  let g = text(16, 28, head, "h", "start");
  cur.forEach((n, i) => {
    const y = 56 + i * 52;
    const w = px(n);
    g += text(16, y + 24, NAMES[i], "b", "start");
    if (from && t < 1)
      g += `<rect x="${150 + w}" y="${y + t * 44}" width="${px(from[i]) - w}" height="36" rx="4" class="off" opacity="${1 - t}" />`;
    g += rect(150, y, Math.max(w, 1), 36, i === 2 ? "cmp" : "box", 4);
    if (t >= 1)
      g += text(150 + w + 10, y + 24, Math.round(n) + " B", "mono b", "start");
    if (tags[i])
      g += text(150 + w + 72, y + 24, tags[i], "mono b hot", "start");
  });
  return g;
}

const STATES = [BYTES.indented, BYTES.minified, BYTES.gzip].map(arr);
const STATE_CLS = ["box", "bluebox", "cmp"];
const STATE_NAMES = ["들여쓰기 포함", "공백 제거", "공백 제거 후 gzip"];

function grid(t: number) {
  let g = text(16, 28, "세 가지 상태를 겹쳐 보기", "h", "start");
  NAMES.forEach((name, i) => {
    const y0 = 50 + i * 62;
    g += text(16, y0 + 30, name, "b", "start");
    STATES.forEach((s, j) => {
      const n = lerp(0, s[i], t);
      const y = y0 + j * 20;
      g +=
        rect(150, y, Math.max(px(n), 1), 16, STATE_CLS[j], 3) +
        text(158 + px(n), y + 12, Math.round(n) + " B", "mono sm", "start");
    });
  });
  STATE_NAMES.forEach((n, j) => {
    g +=
      rect(150 + j * 170, 242, 16, 10, STATE_CLS[j], 3) +
      text(172 + j * 170, 252, n, "sm mut", "start");
  });
  return g;
}

const scene = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 140,
  caption,
});

export const viz: NetViz = {
  title: "같은 주문 payload 의 크기: 들여쓰기, 공백 제거, gzip",
  label:
    "같은 주문 데이터를 요소만 쓴 XML, 속성을 쓴 XML, JSON 으로 쓰고 들여쓰기 포함, 공백 제거, 공백 제거 후 gzip 의 바이트 수가 막대로 자라고 줄어드는 모습",
  W: 680,
  H: 264,
  scenes(): Scene[] {
    const { indented: a, minified: b, gzip: c } = BYTES;
    const [A, B, C, Z] = [arr(a), arr(b), arr(c), [0, 0, 0]];
    const tags = [
      "×" + ratio(b.xmlEl, b.json),
      "×" + ratio(b.xmlAttr, b.json),
      "×1",
    ];
    return [
      scene(
        tween(N, t => bars("들여쓰기 포함", mix(Z, A, t), undefined, t)),
        "줄바꿈과 들여쓰기까지 UTF-8 로 세면 속성 XML(432 B)이 JSON(476 B)보다 작습니다."
      ),
      scene(
        tween(N, t =>
          bars("공백 제거", mix(A, B, t), A, t, t === 1 ? tags : [])
        ),
        "공백을 걷어 내면 요소만 쓴 XML 은 JSON 의 " +
          ratio(b.xmlEl, b.json) +
          "배(548 / 309), 속성 XML 은 " +
          ratio(b.xmlAttr, b.json) +
          "배(379 / 309)입니다."
      ),
      scene(
        tween(N, t => bars("공백 제거 후 gzip", mix(B, C, t), B, t)),
        "공백을 걷어 낸 뒤 gzip 을 걸면 요소 XML 은 250 B, JSON 은 188 B 로 줄어듭니다."
      ),
      scene(
        tween(N, grid),
        "공백을 걷어 낸 뒤에는 JSON 이 가장 작고, XML 과의 바이트 차이는 gzip 에서 가장 좁습니다."
      ),
    ];
  },
};
