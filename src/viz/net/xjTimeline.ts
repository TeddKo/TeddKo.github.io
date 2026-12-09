import { circle, rect, text, type NetViz, type Scene } from "./svg.ts";

const ROWS = [
  ["1998.02", "XML 1.0 W3C 권고안"],
  ["2003", "SOAP 1.2 W3C 권고안"],
  ["2006.07", "RFC 4627 (JSON)"],
  ["2008.11", "XML 1.0 5판"],
  ["2013.06", "Twitter API v1.1"],
  ["2017.12", "RFC 8259 (STD 90)"],
];

function draw(
  shown: number,
  cur: number,
  head: string,
  lines: string[]
): string {
  let g = "";
  ROWS.slice(0, shown).forEach(([d, t], i) => {
    const y = 20 + i * 38;
    g += rect(8, y, 250, 30, i === cur ? "cmp" : "box", 6);
    g += circle(24, y + 15, 4, i === cur ? "act" : "box");
    g += text(38, y + 20, d, "mono sm mut", "start");
    g += text(104, y + 20, t, i === cur ? "b hot" : "b", "start");
  });
  g += rect(276, 20, 396, 228, "panel", 6);
  g += text(292, 48, head, "h hot", "start");
  lines.forEach((l, i) => (g += text(292, 78 + i * 24, l, "", "start")));
  return g;
}

export const viz: NetViz = {
  title: "XML 1.0 에서 RFC 8259 까지 연표",
  label:
    "1998년 XML 1.0, 2003년 SOAP 1.2, 2006년 RFC 4627, 2008년 XML 5판, 2013년 Twitter API v1.1, 2017년 RFC 8259 로 이어지는 연표와 XML 위에 쌓인 도구",
  W: 680,
  H: 268,
  scenes(): Scene[] {
    return [
      {
        svg: draw(1, 0, "XML 1.0 (1998년 2월)", [
          "설계 목표: 사람이 읽을 수 있을 것,",
          "처리 프로그램은 쓰기 쉬울 것,",
          "마크업의 간결함은 거의 중요하지 않다",
          "(Terseness in XML markup is of minimal importance)",
          "용량보다 명확함. 문서를 다루는 SGML 의 후계",
        ]),
        caption:
          "XML 1.0 은 1998년 2월 W3C 권고안이 되었습니다. 지금 보는 5판은 오류 정정을 합친 것입니다.",
      },
      {
        svg: draw(1, 0, "XML 위에 쌓인 도구", [
          "XSD: 구조와 타입 검증, 네임스페이스: 어휘 혼합",
          "XSLT: XML 을 다른 XML 이나 HTML 로 변환",
          "XML-RPC: HTTP 위에서 XML 로 원격 함수 호출",
          "SOAP: Envelope 안에 Header 와 Body",
          "WSDL: 연산과 메시지 구조를 기계가 읽는 형태로 기술",
          "WS-Security 같은 WS-*: 보안과 트랜잭션 영역",
        ]),
        caption:
          "WSDL 을 도구에 넣으면 클라이언트 스텁이 생성되고 XSD 로 검증까지 됩니다.",
      },
      {
        svg: draw(2, 1, "SOAP 1.2", [
          "2003년 W3C 권고안",
          "정오표를 반영한 2판이 2007년 4월",
          "Envelope 안에 Header 와 Body 를 넣는 메시지 규약",
        ]),
        caption:
          "SOAP 1.2 는 2003년에 권고안이 되었고 2판은 2007년 4월에 나왔습니다.",
      },
      {
        svg: draw(3, 2, "RFC 4627 (2006년 7월)", [
          "Douglas Crockford 가 씀",
          "표준 트랙이 아니라 Informational",
          "JavaScript 객체 리터럴에서 파생된 표기",
        ]),
        caption: "JSON 의 첫 RFC 는 표준 트랙이 아닌 Informational 이었습니다.",
      },
      {
        svg: draw(4, 3, "XML 1.0 5판 (2008년 11월)", [
          "새 버전이 아니라",
          "4판까지 쌓인 오류 정정을 합친 것",
        ]),
        caption:
          "XML 1.0 의 현재 판은 새 버전이 아니라 오류 정정을 합친 5판입니다.",
      },
      {
        svg: draw(5, 4, "Twitter API v1.1 (InfoQ 2013년 6월 17일자)", [
          "JSON 만 지원",
          "XML, Atom, RSS 를 없앰",
          "XML 응답에 맞춰 만든 클라이언트는",
          "파서를 갈아 끼워야 했음",
        ]),
        caption: "API 제공자가 JSON 으로 형식을 정리한 사례입니다.",
      },
      {
        svg: draw(6, 5, "RFC 8259 (2017년 12월)", [
          "STD 90, 지금의 정본. 같은 문법을 ECMA-404 도 정의",
          "4627 → 7159 → 8259 로 이어진 개정",
          "UTF-8 인코딩 필수",
          "네트워크로 보내는 JSON 에 BOM 금지",
        ]),
        caption:
          "8259 는 UTF-8 을 필수로 두고 BOM 을 붙이지 말라고 못박았습니다.",
      },
    ];
  },
};
