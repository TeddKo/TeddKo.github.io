import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

const lines = (
  x: number,
  y: number,
  ls: string[],
  cls = "",
  anchor: "start" | "middle" = "start"
) => ls.map((l, i) => text(x, y + i * 24, l, cls, anchor)).join("");

const attrOrElem =
  text(16, 28, "id 를 어디에 둘 것인가", "h", "start") +
  rect(60, 56, 230, 56, "box", 6) +
  text(175, 78, "요소", "sm mut") +
  text(175, 100, "<id>1001</id>", "mono b") +
  rect(390, 56, 230, 56, "box", 6) +
  text(505, 78, "속성", "sm mut") +
  text(505, 100, 'id="1001"', "mono b") +
  text(340, 138, "문법은 어느 쪽이 맞는지 정해 주지 않음", "b hot") +
  lines(60, 176, [
    "관행: 식별자와 메타데이터는 속성, 본문 데이터는 요소",
    "하지만 팀마다, 서비스마다 갈림",
    "연동 상대가 정한 방식을 문서로 확인하지 않으면 파서를 짜기도 어렵다",
  ]);

const parts: [string, number, string][] = [
  ["주문은 ", 70, "box"],
  ["<b>1001</b>", 100, "cmp"],
  ["번이 ", 50, "box"],
  ["<i>결제 완료</i>", 130, "cmp"],
  [" 상태입니다.", 100, "box"],
];
let mixed = text(16, 28, "혼합 콘텐츠: <p> 안의 노드들", "h", "start");
let mx = 70;
parts.forEach(([s, w, c]) => {
  mixed += rect(mx, 56, w, 40, c, 4) + text(mx + w / 2, 81, s, "mono sm");
  mx += w + 6;
});
mixed +=
  text(70, 124, "텍스트 노드", "sm mut", "start") +
  text(190, 124, "요소 노드", "sm hot", "start") +
  lines(70, 160, [
    "텍스트 사이에 태그가 섞이므로",
    "파서는 요소 안의 텍스트가 어디서 끊기고 이어지는지 신경 써야 함",
    "값 하나를 읽으려고 텍스트 노드를 모으는 코드가 필요",
  ]);

const typed =
  text(16, 28, "숫자 2 는 타입이 있는가", "h", "start") +
  rect(60, 56, 250, 56, "box", 6) +
  text(185, 78, "XML", "sm mut") +
  text(185, 100, "<quantity>2</quantity>", "mono b") +
  rect(370, 56, 250, 56, "cmp", 6) +
  text(495, 78, "JSON", "sm mut") +
  text(495, 100, '"quantity": 2', "mono b") +
  text(185, 148, "그냥 텍스트", "b") +
  text(185, 172, "타입은 XSD 가 있어야 비로소 생김", "sm") +
  text(495, 148, "숫자", "b hot") +
  text(495, 172, "파서가 타입을 구분", "sm");

const KINDS = ["객체(키-값)", "배열", "문자열", "숫자", "불리언", "null"];
let json = text(16, 28, "JSON 이 가진 값의 종류", "h", "start");
KINDS.forEach((k, i) => {
  json +=
    rect(16 + i * 108, 56, 100, 40, "cmp", 4) +
    text(66 + i * 108, 81, k, "b sm");
});
json +=
  arrow(66, 100, 66, 140, "wire hot") +
  arrow(174, 100, 174, 140, "wire hot") +
  rect(16, 144, 100, 40, "box", 4) +
  text(66, 169, "Map", "mono b") +
  rect(124, 144, 100, 40, "box", 4) +
  text(174, 169, "List", "mono b") +
  text(
    340,
    216,
    "거의 모든 언어에 있는 Map 과 List 로 대응이 거의 일대일",
    "b hot"
  ) +
  text(340, 240, "Kotlin 에서는 data class 와 List 가 그대로 들어맞음", "sm");

export const viz: NetViz = {
  title: "XML 은 문서 모델, JSON 은 객체 모델",
  label:
    "XML 에서 id 를 요소와 속성 중 어디에 둘지 문법이 정하지 않는 점, 혼합 콘텐츠와 타입 없는 텍스트, JSON 의 값 종류가 Map 과 List 에 대응하는 모습",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    return [
      {
        svg: attrOrElem,
        caption:
          "XML 은 같은 id 를 요소로도 속성으로도 쓸 수 있고, 어느 쪽이 맞는지는 문법이 정하지 않습니다.",
      },
      {
        svg: mixed,
        caption:
          "XML 은 처음부터 문서 모델이라 텍스트 사이에 태그가 섞이는 혼합 콘텐츠를 지원합니다.",
      },
      {
        svg: typed,
        caption:
          "숫자 2 도 XML 에서는 텍스트이고, 타입은 XSD 가 있어야 생깁니다.",
      },
      {
        svg: json,
        caption:
          "RFC 4627 도 객체 리터럴에서 파생됐다고 소개하듯, JSON 은 처음부터 객체를 직렬화한 모양이라 언어 쪽 모델과 어긋나는 구간이 거의 없습니다.",
      },
    ];
  },
};
