import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";

type Row = { dir: "r" | "l"; msg: string; sub?: string };
const CX = 65;
const SX = 615;

function exchange(rows: Row[], note: string, noteHot = true): string {
  let g =
    rect(20, 16, 90, 32, "box", 6) +
    text(CX, 37, "클라이언트", "b") +
    rect(570, 16, 90, 32, "box", 6) +
    text(SX, 37, "서버", "b") +
    line(CX, 50, CX, 232, "wire faint dash") +
    line(SX, 50, SX, 232, "wire faint dash");
  rows.forEach((r, i) => {
    const y = 88 + i * 62;
    g +=
      r.dir === "r"
        ? arrow(CX + 8, y, SX - 8, y, "wire hot")
        : arrow(SX - 8, y, CX + 8, y, "wire blue");
    g += text(340, y - 9, r.msg, "mono sm");
    if (r.sub) g += text(340, y + 18, r.sub, "sm mut");
  });
  return g + text(340, 262, note, noteHot ? "b hot" : "b");
}

const LEVELS = [
  ["0단계", "엔드포인트 하나에 모든 것을 보냅니다"],
  ["1단계", "자원마다 URL 을 나눕니다"],
  ["2단계", "HTTP 메서드와 상태 코드를 의미대로 씁니다"],
  ["3단계", "응답에 다음에 할 수 있는 링크를 넣습니다 (HATEOAS)"],
];

function maturity(): string {
  let g = text(16, 24, "Richardson 성숙도 모델", "h", "start");
  LEVELS.forEach(([lv, d], i) => {
    const y = 40 + i * 48;
    const hot = i === 2;
    g += rect(40, y, 80, 36, hot ? "cmp" : "box", 6);
    g += text(80, y + 23, lv, "b" + (hot ? " hot" : ""));
    g += text(140, y + 23, d, hot ? "b" : "", "start");
  });
  return g + text(340, 252, '대부분의 "REST API" 는 2단계입니다', "b hot");
}

export const viz: NetViz = {
  title: "SOAP, REST, JSON-RPC 가 요청과 응답을 주고받는 모양",
  label:
    "SOAP Envelope 와 Fault, REST ETag 304, Richardson 성숙도, JSON-RPC 요청 응답과 notification, 오류 코드를 차례로 보여 주는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const soapReq: Row = {
      dir: "r",
      msg: "POST · Envelope { Header: Transaction(mustUnderstand), Body: alert }",
    };
    return [
      {
        svg: exchange(
          [
            {
              ...soapReq,
              sub: "Header: 인증·트랜잭션 같은 부가 정보 / Body: 실제 요청",
            },
          ],
          "SOAP: XML 메시지를 Envelope 로 감쌉니다"
        ),
        caption:
          "SOAP 1.2 명세(W3C)의 예제입니다. 헤더에는 인증이나 트랜잭션 같은 부가 정보를, 본문에는 실제 요청을 담습니다.",
      },
      {
        svg: exchange(
          [
            soapReq,
            {
              dir: "l",
              msg: "Envelope { Body: Fault }",
              sub: "VersionMismatch · MustUnderstand · DataEncodingUnknown · Sender · Receiver",
            },
          ],
          "Sender: 그대로 재전송 금지 / Receiver: 나중에 성공할 수 있음"
        ),
        caption:
          "실패하면 같은 Envelope 의 Body 안에 Fault 가 옵니다. Sender 는 메시지가 잘못된 것이고 Receiver 는 받는 쪽 사정으로, REST 의 4xx 와 5xx 구분이 여기에 이미 있습니다.",
      },
      {
        svg: exchange(
          [
            { dir: "r", msg: 'GET /users/7 · If-None-Match: "v42"' },
            { dir: "l", msg: '304 Not Modified · ETag: "v42" (본문 없음)' },
          ],
          "바뀌지 않았으면 본문 없이 304 만 돌아옵니다"
        ),
        caption:
          "응답에 ETag 를 달면 클라이언트는 다음에 그 값을 들고 와 바뀌었는지만 묻습니다. 중간의 CDN 이나 프록시도 같은 규칙으로 캐시할 수 있어 전송량이 줄어듭니다.",
      },
      {
        svg: maturity(),
        caption:
          "REST 는 제약의 합이고 HATEOAS 까지 지키는 API 는 드뭅니다. 성숙도 모델이 REST 에 얼마나 가까운지를 네 단계로 나눕니다.",
      },
      {
        svg: exchange(
          [
            {
              dir: "r",
              msg: '{"jsonrpc":"2.0","method":"subtract","params":[42,23],"id":1}',
            },
            { dir: "l", msg: '{"jsonrpc":"2.0","result":19,"id":1}' },
          ],
          "JSON-RPC 2.0: 요청과 응답의 JSON 모양만 정합니다"
        ),
        caption:
          "전송은 HTTP 든 소켓이든 상관하지 않습니다. 단순한 만큼 스키마와 코드 생성 도구는 따로 붙여야 합니다.",
      },
      {
        svg: exchange(
          [
            {
              dir: "r",
              msg: "id 가 없는 요청 (notification)",
              sub: "서버는 응답하지 않습니다",
            },
            {
              dir: "r",
              msg: "존재하지 않는 method 를 호출",
            },
            {
              dir: "l",
              msg: '"error": {"code": -32601, "message": "Method not found"}',
            },
          ],
          "오류는 -32601 같은 고정 코드로 돌려줍니다"
        ),
        caption:
          "id 가 없으면 notification 이라 응답이 없고, 요청 여러 개를 배열로 묶어 보낼 수도 있습니다.",
      },
    ];
  },
};
