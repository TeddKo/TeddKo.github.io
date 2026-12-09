import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";

type Row = { msg: string; hot?: boolean; local?: boolean };
const LX = 80;
const RX = 600;

function queries(rows: Row[], note: string): string {
  let g =
    rect(20, 16, 120, 32, "box", 6) +
    text(LX, 37, "GraphQL 리졸버", "b") +
    rect(540, 16, 120, 32, "box", 6) +
    text(RX, 37, "DB", "b") +
    line(LX, 50, LX, 222, "wire faint dash") +
    line(RX, 50, RX, 222, "wire faint dash");
  rows.forEach((r, i) => {
    const y = 74 + i * 38;
    if (!r.local) g += arrow(LX + 8, y, RX - 8, y, r.hot ? "wire hot" : "wire");
    g += text(340, y - 7, r.msg, "mono sm");
  });
  return g + text(340, 252, note, "b hot");
}

function list(
  title: string,
  lines: string[],
  note: string,
  hotAt = -1
): string {
  let g = text(16, 24, title, "h", "start");
  lines.forEach((l, i) => {
    g += text(
      24,
      62 + i * 26,
      l,
      "sm" + (i === hotAt ? " b hot" : ""),
      "start"
    );
  });
  return g + text(340, 252, note, "b hot");
}

export const viz: NetViz = {
  title: "GraphQL 의 N+1, 수요 제어, 오류와 HTTP 상태 코드",
  label:
    "글 목록 질의가 N+1 쿼리로 나가는 과정과 DataLoader 배칭, 질의 수요 제어, GraphQL over HTTP 의 400, 422, 200 번대 응답 규칙",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    return [
      {
        svg: queries(
          [
            { msg: "SELECT * FROM posts  (글 목록 1번)" },
            { msg: "SELECT * FROM users WHERE id = 1", hot: true },
            { msg: "SELECT * FROM users WHERE id = 2", hot: true },
            { msg: "SELECT * FROM users WHERE id = 3", hot: true },
          ],
          "목록 하나에 쿼리 하나, 글마다 쿼리 하나씩 (글 3개 예시)"
        ),
        caption:
          "질의는 필드 단위로 리졸버를 호출합니다. 글 목록을 가져온 뒤 글마다 작성자를 따로 조회하면 N+1 문제가 되고, GraphQL 공식 문서도 같은 이름으로 설명합니다.",
      },
      {
        svg: queries(
          [
            { msg: "SELECT * FROM posts  (글 목록 1번)" },
            {
              msg: "리졸버들이 요청한 키 1, 2, 3 을 모아 둡니다 (DB 호출 없음)",
              local: true,
            },
            { msg: "SELECT * FROM users WHERE id IN (1, 2, 3)", hot: true },
          ],
          "DataLoader: 한 번에 모아서 한꺼번에 묻습니다"
        ),
        caption:
          "흔한 해법은 DataLoader 같은 배칭입니다. 한 번의 실행 동안 리졸버들이 요청한 키를 모았다가 한꺼번에 DB 에 묻습니다.",
      },
      {
        svg: list(
          "질의가 POST 본문에 있어 URL 캐시가 안 통하고 깊고 넓은 질의가 서버를 누를 수 있습니다",
          [
            "공식 보안 문서(Security)의 수요 제어 장치",
            "  - 목록 필드의 페이지네이션",
            "  - 질의 깊이와 너비 제한",
            "  - 복잡도 분석",
            "persisted query: 질의 본문 대신 해시를 보냅니다 (성능 문서)",
            "  - 요청 크기를 줄이고 GET 요청의 URL 길이 제한을 피합니다",
            "허용 목록(trusted documents): 같은 발상이지만 공개 API 에는 맞지 않습니다",
          ],
          "캐싱과 비용 관리는 서버가 따로 챙깁니다"
        ),
        caption:
          "질의 본문 대신 해시를 보내는 persisted query 는 성능 문서에, 같은 발상의 허용 목록은 보안 문서에 소개되어 있습니다.",
      },
      {
        svg: list(
          "응답 미디어 타입 application/graphql-response+json",
          [
            "질의를 파싱하지 못함 → 400, data 없음",
            "검증에 실패함 → 422, data 없음",
            "요청 자체가 잘못되어 data 가 없으면 4xx 나 5xx 를 돌려줍니다",
          ],
          "요청 자체가 잘못되면 4xx 나 5xx",
          0
        ),
        caption:
          "GraphQL over HTTP 는 아직 작업 초안 단계라 서버 구현마다 차이가 있을 수 있습니다.",
      },
      {
        svg: list(
          "실행 중 일부 필드에서 오류가 난 응답",
          [
            "data 와 errors 가 함께 담겨 옵니다",
            "상태 코드는 200 번대입니다",
            "기존 application/json 응답은 같은 규칙을 따르되 Content-Type 만 다릅니다",
            "그래서 클라이언트는 상태 코드만 믿지 말고 본문의 errors 필드를 확인합니다",
          ],
          "200 이어도 errors 를 확인합니다",
          3
        ),
        caption:
          "REST 와 달리 상태 코드가 200 번대여도 일부 필드가 실패했을 수 있습니다.",
      },
    ];
  },
};
