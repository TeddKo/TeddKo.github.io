import {
  arrow,
  circle,
  lerp,
  line,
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

const ROWS = [
  ["XSD", "네임스페이스"],
  ["XSLT", "XML-RPC"],
  ["SOAP", "WSDL"],
  ["WS-*"],
];
const REST = [172, 138, 104, 70];

function stackFrame(f: number): string {
  let g =
    text(16, 28, "XML 위에 쌓인 도구", "h", "start") +
    rect(190, 208, 300, 30, "act", 6) +
    text(340, 228, "XML 1.0 · 1998.02", "b inv");
  ROWS.forEach((r, i) => {
    const p = clamp((f - 2 * i) / 3);
    if (p <= 0) return;
    const y = lerp(-34, REST[i], p);
    r.forEach((s, k) => {
      const w = r.length === 1 ? 300 : 148;
      const x = r.length === 1 ? 190 : 190 + k * 152;
      g += rect(x, y, w, 30, "cmp", 6) + text(x + w / 2, y + 19, s, "b");
    });
  });
  return g;
}

const wsdl = (st: number, dot: string) =>
  text(16, 28, "WSDL 에서 나오는 것", "h", "start") +
  rect(40, 106, 90, 38, "box", 6) +
  text(85, 130, "WSDL", "b") +
  arrow(132, 125, 268, 125, "wire") +
  rect(270, 96, 110, 58, st === 1 ? "act" : "cmp", 6) +
  text(325, 130, "도구", st === 1 ? "b inv" : "b") +
  arrow(382, 118, 498, 80, "wire") +
  arrow(382, 132, 498, 170, "wire") +
  rect(500, 60, 140, 36, st === 2 ? "cmp" : "box", 6) +
  text(570, 83, "클라이언트 스텁", "b") +
  rect(500, 154, 140, 36, st === 2 ? "cmp" : "box", 6) +
  text(570, 177, "XSD 검증", "b") +
  (st === 2
    ? text(570, 112, "생성", "sm b hot") + text(570, 212, "통과", "sm b hot")
    : "") +
  dot;

const AX = (y: number) => 40 + ((y - 1998) / 20) * 580;
const EVENTS: [number, string, string, boolean][] = [
  [1998.1, "XML 1.0", "1998.02", true],
  [2003.4, "SOAP 1.2", "2003", true],
  [2006.58, "RFC 4627", "2006.07", false],
  [2008.9, "XML 5판", "2008.11", true],
  [2013.45, "Twitter v1.1", "InfoQ 2013.06", false],
  [2017.95, "RFC 8259", "2017.12", false],
];

function axis(k: number): string {
  const dx = lerp(AX(1998.1), AX(2017.95), k / 10);
  let g =
    text(16, 44, "XML", "h hot", "start") +
    text(16, 212, "JSON", "h blue", "start") +
    line(AX(1998.1), 125, AX(2017.95), 125, "wire ink");
  EVENTS.forEach(([yr, name, date, up]) => {
    const x = AX(yr);
    const hit = dx >= x - 0.5;
    if (hit) {
      const ty = up ? 76 : 172;
      g +=
        line(x, up ? 100 : 130, x, up ? 120 : 150, "wire faint") +
        text(x, ty + (up ? 0 : 6), name, "b sm") +
        text(x, ty + (up ? 14 : 20), date, "mono sm mut");
    }
    g += circle(x, 125, 5, hit ? "act" : "box");
  });
  return g + circle(dx, 125, 7, "act");
}

function twitter(f: number): string {
  const names = ["XML", "Atom", "RSS"];
  const ys = [70, 110, 150];
  const out = f >= 4;
  let g =
    rect(30, 60, 110, 130, "panel", 8) +
    text(85, 130, "API v1.1", "b") +
    rect(306, 40, 8, 125, "act", 3) +
    text(310, 28, "JSON 만", "sm b hot") +
    rect(480, 60, 150, 130, "panel", 8) +
    text(555, 80, "클라이언트", "sm mut");
  g +=
    f >= 8
      ? rect(500, 100, 110, 40, "act", 6) + text(555, 125, "JSON 파서", "b inv")
      : rect(500, 100, 110, 40, "cmp", 6) + text(555, 125, "XML 파서", "b");
  names.forEach((n, i) => {
    const x =
      f <= 3 ? lerp(175, 282, f / 3) : lerp(282, 200, Math.min(1, (f - 3) / 3));
    g += chip(x, ys[i], 48, n, out ? "off" : "box");
  });
  const u = clamp((f - 5) / 3);
  const jx =
    u < 0.75 ? lerp(175, 450, u / 0.75) : lerp(450, 555, (u - 0.75) / 0.25);
  const jy = u < 0.75 ? 180 : lerp(180, 120, (u - 0.75) / 0.25);
  return f >= 8 ? g : g + chip(jx, jy, 48, "JSON", "act");
}

function rfc(f: number): string {
  const pos = (i: number) => 40 + i * 230;
  const reach = f <= 5 ? Math.min(2, (f * 410) / 5 / 230) : 2;
  const names = ["RFC 4627", "RFC 7159", "RFC 8259"];
  let g = "";
  names.forEach((n, i) => {
    const on = i <= Math.floor(reach + 0.15);
    g +=
      rect(
        pos(i),
        85,
        140,
        50,
        i === 2 && f >= 5 ? "act" : on ? "cmp" : "box",
        8
      ) + text(pos(i) + 70, 116, n, i === 2 && f >= 5 ? "b inv" : "b");
  });
  g +=
    text(110, 152, "Informational", "sm mut") +
    text(570, 152, "STD 90", "sm b hot") +
    arrow(182, 92, 268, 92, "wire") +
    arrow(412, 92, 498, 92, "wire");
  if (f <= 5)
    g += moveAlong(
      [
        [182, 92],
        [270, 92],
        [410, 92],
        [498, 92],
      ],
      5,
      (x, y) => circle(x, y, 7, "act")
    )[f - 1];
  const dropY = f < 6 ? 28 : f === 6 ? 50 : 62;
  g += chip(570, dropY, 90, "UTF-8 필수", "cmp");
  if (f >= 8) {
    const by = f === 8 ? 205 : f === 9 ? 175 : 198;
    g += chip(570, by, 80, "BOM", f === 10 ? "off" : "act");
  }
  if (f >= 10) {
    g += text(570, 174, "BOM 금지", "sm b hot");
  }
  return g;
}

const frames = (n: number, f: (k: number) => string) =>
  tween(n, t => f(Math.round(t * n)));
const scene = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 100,
  caption,
});

export const viz: NetViz = {
  title: "XML 1.0 에서 RFC 8259 까지",
  label:
    "XML 1.0 위에 XSD, XSLT, SOAP, WSDL 같은 도구가 쌓이고 WSDL 에서 스텁이 생성되는 모습, 1998년 XML 1.0 부터 2017년 RFC 8259 까지 XML 과 JSON 의 이정표, JSON 만 지원하게 된 Twitter API v1.1, RFC 4627 에서 8259 까지의 개정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const wsdlSteps = [
      ...moveAlong(
        [
          [132, 125],
          [270, 125],
        ],
        3,
        (x, y) => wsdl(0, circle(x, y, 6, "act"))
      ),
      wsdl(1, ""),
      ...tween(3, t =>
        wsdl(
          1,
          circle(lerp(380, 498, t), lerp(125, 80, t), 6, "act") +
            circle(lerp(380, 498, t), lerp(125, 170, t), 6, "act")
        )
      ),
      wsdl(2, ""),
    ];
    return [
      scene(
        frames(9, stackFrame),
        "XML 1.0 위로 XSD 부터 WS-* 까지 도구가 층층이 쌓였습니다."
      ),
      scene(
        wsdlSteps,
        "WSDL 을 도구에 넣으면 클라이언트 스텁이 생성되고 XSD 로 검증까지 됩니다."
      ),
      scene(
        frames(10, axis),
        "점이 1998년부터 2017년까지 지나며 XML 과 JSON 의 이정표가 차례로 켜집니다."
      ),
      scene(
        frames(9, twitter),
        "XML, Atom, RSS 칩은 벽에 튕겨 나가고 JSON 만 클라이언트 파서에 닿습니다."
      ),
      scene(
        frames(10, rfc),
        "RFC 4627 이 7159 를 거쳐 8259 로 개정되며 UTF-8 은 필수, BOM 은 금지입니다."
      ),
    ];
  },
};
