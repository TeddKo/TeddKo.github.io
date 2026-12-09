import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

const lines = (x: number, y: number, ls: string[], cls = "") =>
  ls.map((l, i) => text(x, y + i * 24, l, cls, "start")).join("");

const parser =
  text(16, 28, "XML 파서가 처리할 것", "h", "start") +
  rect(60, 52, 560, 150, "cmp", 6) +
  lines(
    90,
    86,
    ["DTD", "엔티티 선언", "외부 엔티티 참조", "네임스페이스", "스키마 검증"],
    "b"
  ) +
  text(340, 232, "여기서 XML 에만 있는 공격 유형이 나온다", "b hot");

const xxe =
  text(16, 28, "XXE (XML External Entity)", "h", "start") +
  rect(16, 70, 150, 50, "box", 6) +
  text(91, 92, "신뢰할 수 없는", "sm") +
  text(91, 110, "XML 입력", "b") +
  arrow(168, 95, 218, 95, "wire hot") +
  rect(220, 56, 150, 78, "cmp", 6) +
  text(295, 86, "파서", "b") +
  text(295, 108, "외부 엔티티를", "sm") +
  text(295, 124, "풀어 버림", "sm") +
  arrow(372, 80, 430, 56, "wire hot") +
  arrow(372, 95, 430, 108, "wire hot") +
  arrow(372, 112, 430, 160, "wire hot") +
  rect(432, 36, 232, 40, "box", 6) +
  text(548, 61, "서버의 로컬 파일 노출", "b sm") +
  rect(432, 88, 232, 40, "box", 6) +
  text(548, 113, "SSRF: 서버가 임의 주소로 요청", "b sm") +
  rect(432, 140, 232, 40, "box", 6) +
  text(548, 165, "자원 고갈로 서비스 거부", "b sm") +
  text(340, 232, "OWASP 가 정리한 XXE 의 결과", "sm mut");

const laughs =
  text(16, 28, "billion laughs", "h", "start") +
  rect(16, 56, 150, 44, "box", 6) +
  text(91, 74, "a = ha", "mono b") +
  text(91, 92, "기본 문자열", "sm mut") +
  arrow(168, 78, 208, 78, "wire hot") +
  rect(210, 56, 170, 44, "box", 6) +
  text(295, 74, "b = &a; 10개", "mono b") +
  text(295, 92, "(a 10개)", "sm mut") +
  arrow(382, 78, 422, 78, "wire hot") +
  rect(424, 56, 170, 44, "cmp", 6) +
  text(509, 74, "c = &b; 10개", "mono b") +
  text(509, 92, "(a 100개)", "sm mut") +
  text(340, 142, "<lolz>&c;</lolz>", "mono b") +
  text(340, 166, "한 줄이 이렇게 펼쳐진다", "b") +
  text(
    340,
    190,
    "엔티티 참조를 겹겹이 중첩해 작은 문서가 메모리를 폭발시킴",
    "b hot"
  ) +
  text(340, 220, "XXE 와 같은 계열의 서비스 거부", "sm mut");

const defense =
  text(16, 28, "방어", "h", "start") +
  rect(60, 52, 560, 52, "cmp", 6) +
  text(340, 84, "가능하면 DTD 자체를 끈다 (OWASP 지침)", "b") +
  lines(
    60,
    140,
    [
      "XXE 만 막아서는 XML 의 모든 서비스 거부 공격을 막을 수 없다",
      "기본 설정이 안전하다는 보장은 라이브러리마다 다르다",
    ],
    ""
  ) +
  text(340, 214, "파서 설정을 한 번도 안 열어 본 상태가 가장 위험", "b hot");

const json =
  text(16, 28, "JSON 파서", "h", "start") +
  rect(60, 52, 560, 52, "box", 6) +
  text(340, 84, "하는 일은 구조를 읽는 것뿐", "b") +
  text(
    340,
    140,
    "엔티티도 외부 참조도 없어서 이 공격 유형 자체가 존재하지 않음",
    "b hot"
  ) +
  text(
    340,
    176,
    "다만 깊게 중첩된 입력이나 거대한 숫자로 괴롭힐 수는 있음",
    "sm"
  ) +
  text(340, 200, "크기와 깊이 제한은 걸어야 함", "sm") +
  text(
    340,
    232,
    "파서 설정 하나 때문에 파일이 새는 사고는 구조적으로 막혀 있음",
    "sm mut"
  );

export const viz: NetViz = {
  title: "XML 파서 공격 표면과 JSON",
  label:
    "XML 파서가 DTD 와 외부 엔티티를 처리해 XXE 와 billion laughs 가 생기는 과정, OWASP 방어 지침, 엔티티가 없는 JSON 파서",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      {
        svg: parser,
        caption: "XML 파서가 처리할 기능이 많은 만큼 공격 표면도 넓습니다.",
      },
      {
        svg: xxe,
        caption:
          "신뢰할 수 없는 입력에 담긴 외부 엔티티를 파서가 풀어 버릴 때 XXE 가 생깁니다.",
      },
      {
        svg: laughs,
        caption:
          "엔티티 참조를 겹겹이 중첩하면 작은 문서가 메모리를 폭발시킵니다.",
      },
      {
        svg: defense,
        caption:
          "OWASP 의 방어 지침은 가능하면 DTD 를 끄라는 것이지만 그것만으로 모든 DoS 가 막히지는 않습니다.",
      },
      {
        svg: json,
        caption:
          "JSON 에는 엔티티도 외부 참조도 없어서 XXE 같은 공격 유형 자체가 없습니다.",
      },
    ];
  },
};
