import { rect, text, type NetViz, type Scene } from "./svg.ts";

/** 원문 예제 payload 를 UTF-8 로 직접 센 바이트 수. */
export const BYTES = {
  indented: { xmlEl: 809, xmlAttr: 432, json: 476 },
  minified: { xmlEl: 548, xmlAttr: 379, json: 309 },
  gzip: { xmlEl: 250, xmlAttr: 227, json: 188 },
};
export const ratio = (a: number, b: number) => Math.round((a / b) * 100) / 100;

const NAMES = ["XML (요소만)", "XML (속성 활용)", "JSON"];
const MAXW = 400;

function bars(
  v: { xmlEl: number; xmlAttr: number; json: number },
  head: string,
  note: string
) {
  const vals = [v.xmlEl, v.xmlAttr, v.json];
  let g = text(16, 28, head, "h", "start");
  vals.forEach((n, i) => {
    const y = 56 + i * 52;
    const w = Math.round((n / BYTES.indented.xmlEl) * MAXW);
    g += text(16, y + 24, NAMES[i], "b", "start");
    g += rect(150, y, w, 36, i === 2 ? "cmp" : "box", 4);
    g += text(150 + w + 10, y + 24, n + " B", "mono b", "start");
  });
  return g + text(340, 240, note, "b hot");
}

function snippets() {
  const rows = [
    ["XML (요소만)", "<id>1001</id><status>PAID</status>"],
    ["XML (속성 활용)", '<order id="1001" status="PAID">'],
    ["JSON", '{ "id": 1001, "status": "PAID" }'],
  ];
  let g = text(16, 28, "같은 주문을 세 가지로 쓴다 (일부 발췌)", "h", "start");
  rows.forEach(([n, s], i) => {
    const y = 56 + i * 52;
    g += text(16, y + 24, n, "b", "start");
    g += rect(150, y, 380, 36, i === 2 ? "cmp" : "box", 4);
    g += text(164, y + 24, s, "mono", "start");
  });
  return g;
}

export const viz: NetViz = {
  title: "같은 주문 payload 의 크기: 들여쓰기, 공백 제거, gzip",
  label:
    "같은 주문 데이터를 요소만 쓴 XML, 속성을 쓴 XML, JSON 으로 쓰고 들여쓰기 포함, 공백 제거, 공백 제거 후 gzip 의 바이트 수를 비교한 막대 그래프",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    const { indented: a, minified: b, gzip: c } = BYTES;
    return [
      {
        svg: snippets(),
        caption:
          "같은 주문을 세 가지로 써서 바이트를 셉니다(그림은 일부 발췌). UTF-8 기준이고 XML 은 선언을 포함했습니다.",
      },
      {
        svg: bars(a, "들여쓰기 포함", "속성 XML(432 B)이 JSON(476 B)보다 작다"),
        caption:
          "줄바꿈과 들여쓰기를 켜면 속성 XML 이 JSON 보다 오히려 작습니다.",
      },
      {
        svg: bars(
          b,
          "공백 제거",
          "요소만 " +
            ratio(b.xmlEl, b.json) +
            "배, 속성 " +
            ratio(b.xmlAttr, b.json) +
            "배"
        ),
        caption:
          "요소만 쓴 XML 은 JSON 의 " +
          ratio(b.xmlEl, b.json) +
          "배(548 / 309), 속성을 쓰면 " +
          ratio(b.xmlAttr, b.json) +
          "배(379 / 309)입니다.",
      },
      {
        svg: bars(
          c,
          "공백 제거 후 gzip",
          "반복되는 태그 이름이 사라져 격차가 줄어든다"
        ),
        caption:
          "gzip 을 걸면 반복되는 태그 이름이 거의 사라져 250 B 대 188 B 가 됩니다.",
      },
    ];
  },
};
