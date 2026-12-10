import {
  circle,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

const chip = (x: number, y: number, w: number, s: string, cls = "box") =>
  rect(x - w / 2, y - 11, w, 22, cls, 6) +
  text(x, y + 4, s, cls === "act" ? "sm b inv" : "sm b");

const clamp = (v: number) => Math.max(0, Math.min(1, v));

function place(f: number, dot: [number, number]): string {
  const near = (x: number) => Math.abs(dot[0] - x) < 60 && dot[1] < 150;
  return (
    text(16, 28, "id 를 어디에 둘 것인가", "h", "start") +
    rect(60, 50, 230, 56, near(175) ? "cmp" : "box", 6) +
    text(175, 72, "요소", "sm mut") +
    text(175, 94, "<id>1001</id>", "mono b") +
    rect(390, 50, 230, 56, near(505) ? "cmp" : "box", 6) +
    text(505, 72, "속성", "sm mut") +
    text(505, 94, 'id="1001"', "mono b") +
    (f === 9 ? text(340, 232, "문법은 정하지 않음", "b hot") : "") +
    chip(dot[0], dot[1], 70, "id 1001", "act")
  );
}

const NODES: [string, number, boolean][] = [
  ["주문은 ", 70, false],
  ["<b>1001</b>", 100, true],
  ["번이 ", 50, false],
  ["<i>결제 완료</i>", 130, true],
  [" 상태입니다.", 100, false],
];

function mixed(k: number): string {
  let g =
    text(16, 28, "<p> 안의 노드", "h", "start") +
    rect(40, 150, 290, 76, "panel", 8) +
    text(52, 168, "텍스트 노드", "sm mut", "start") +
    rect(360, 150, 280, 76, "cmp", 8) +
    text(372, 168, "요소 노드", "sm b hot", "start");
  let mx = 70;
  let tx = 52;
  let ex = 372;
  NODES.forEach(([s, w, el], i) => {
    const p = clamp((k - 1.6 * i) / 2);
    const bx = el ? ex : tx;
    const cx = lerp(mx + w / 2, bx + w / 2, p);
    const cy = lerp(76, 202, p);
    g +=
      rect(cx - w / 2, cy - 20, w, 40, el ? "cmp" : "box", 4) +
      text(cx, cy + 5, s, "mono sm");
    mx += w + 6;
    if (el) ex += w + 8;
    else tx += w + 8;
  });
  const u = Math.min(4, k / 2);
  const centers = NODES.map(
    ([, w], i) =>
      70 + NODES.slice(0, i).reduce((t, n) => t + n[1] + 6, 0) + w / 2
  );
  const i0 = Math.min(3, Math.floor(u));
  const cur = lerp(centers[i0], centers[i0 + 1], u - i0);
  return g + circle(cur, 40, 6, "act");
}

function typed(k: number): string {
  const x = lerp(70, 515, k / 9);
  const lab1 = x < 215 ? "2" : x < 360 ? "텍스트" : "숫자";
  const lab2 = x < 215 ? "2" : "숫자";
  return (
    text(16, 28, "숫자 2 는 타입이 있는가", "h", "start") +
    text(16, 109, "XML", "sm b mut", "start") +
    text(16, 209, "JSON", "sm b mut", "start") +
    rect(170, 55, 90, 70, "box", 6) +
    text(215, 77, "XML 파서", "b") +
    rect(320, 55, 80, 70, x >= 360 ? "cmp" : "box", 6) +
    text(360, 77, "XSD", "b") +
    rect(170, 155, 90, 70, "box", 6) +
    text(215, 177, "JSON 파서", "b") +
    chip(x, 105, 64, lab1, x < 215 ? "box" : x < 360 ? "off" : "act") +
    chip(x, 205, 64, lab2, x < 215 ? "box" : "act")
  );
}

const KINDS: [string, string, string][] = [
  ["{…}", "Map·data class", "cmp"],
  ["[…]", "List", "cmp"],
  ['"Kim Teddy"', "String", "box"],
  ["42", "Long", "box"],
  ["true", "Boolean", "box"],
  ["null", "null", "box"],
];

function kinds(k: number): string {
  let g = text(16, 28, "예제 JSON 의 값이 들어갈 칸", "h", "start");
  KINDS.forEach(([v, label, cls], i) => {
    const x = 58 + i * 108;
    const p = clamp((k - 1.2 * i) / 3);
    const landed = p >= 1;
    g +=
      rect(x - 50, 130, 100, 70, landed ? "cmp" : "box", 6) +
      text(x, 148, label, "sm b") +
      chip(x, lerp(62, 180, p), 92, v, landed ? "act" : cls);
  });
  return g;
}

const scene = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 100,
  caption,
});

const f9 = (fn: (k: number) => string) => tween(9, t => fn(Math.round(t * 9)));

export const viz: NetViz = {
  title: "XML 은 문서 모델, JSON 은 객체 모델",
  label:
    "XML 에서 id 를 요소와 속성 중 어디에 둘지 문법이 정하지 않는 점, 혼합 콘텐츠의 텍스트 노드와 요소 노드, 타입 없는 텍스트, JSON 의 객체와 배열이 Map, List, String, Long, Boolean, null 칸에 들어가는 모습",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const path: [number, number][] = [
      [340, 170],
      [175, 125],
      [340, 170],
      [505, 125],
      [340, 170],
    ];
    let n = 0;
    const placeSteps = moveAlong(path, 9, (x, y) => place(++n, [x, y]));
    return [
      scene(
        placeSteps,
        "같은 id 를 요소로도 속성으로도 쓸 수 있고, 어느 쪽이 맞는지는 문법이 정하지 않습니다."
      ),
      scene(
        f9(mixed),
        "텍스트 사이에 태그가 섞이면 노드가 텍스트와 요소로 갈라집니다."
      ),
      scene(
        f9(typed),
        "2 는 XML 에서 텍스트로 지나다 XSD 를 만나야 숫자가 되고, JSON 에서는 곧바로 숫자입니다."
      ),
      scene(
        tween(18, t => kinds(t * 12)),
        "예제 JSON 의 여섯 가지 값이 각자 Kotlin 쪽 칸으로 들어갑니다."
      ),
    ];
  },
};
