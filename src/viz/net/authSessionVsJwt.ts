import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

const SESSION_CY = 70;
const JWT_CY = 216;

function lane(
  cy: number,
  title: string,
  client: string,
  store: string | null,
  y0: number,
  h: number
): string {
  let g =
    rect(4, y0, 672, h, "panel", 8) + text(14, y0 + 20, title, "b", "start");
  g += rect(20, cy - 24, 90, 48, "box") + text(65, cy + 4, client, "b");
  g += rect(300, cy - 24, 100, 48, "box") + text(350, cy + 4, "서버", "b");
  if (store) {
    g += rect(560, cy - 24, 100, 48, "panel") + text(610, cy + 4, store, "sm");
  }
  return g;
}

const fwd = (cy: number, x1: number, x2: number, label: string, cls = "hot") =>
  arrow(x1, cy - 10, x2, cy - 10, "wire " + cls) +
  text((x1 + x2) / 2, cy - 16, label, "mono sm " + cls);
const back = (
  cy: number,
  x1: number,
  x2: number,
  label: string,
  cls = "blue"
) =>
  arrow(x2, cy + 10, x1, cy + 10, "wire " + cls) +
  text((x1 + x2) / 2, cy + 28, label, "mono sm " + cls);

/** step 0 은 대기, 1 은 로그인과 쿠키 발급, 2 는 쿠키로 요청. */
function session(step: number, note: boolean): string {
  const cy = SESSION_CY;
  let g = lane(
    cy,
    "세션: 상태는 서버 저장소에",
    "브라우저",
    "세션 저장소",
    4,
    140
  );
  if (step === 1) {
    g += fwd(cy, 110, 300, "POST /login");
    g += fwd(cy, 400, 560, "세션 기록");
    g += back(cy, 110, 300, "Set-Cookie: sid");
  }
  if (step >= 1) g += text(610, cy + 40, "7f3a → user-1842", "mono sm mut");
  if (step === 2) {
    g += fwd(cy, 110, 300, "Cookie: sid=7f3a");
    g += fwd(cy, 400, 560, "조회");
    g += back(cy, 400, 560, "user-1842");
  }
  if (note)
    g += text(
      14,
      134,
      "요청마다 저장소 조회 · 레코드를 지우면 즉시 폐기",
      "sm b hot",
      "start"
    );
  return g;
}

/** step 1 로그인, 2 요청, 3 만료, 4 refresh. */
function jwt(step: number, note: boolean): string {
  const cy = JWT_CY;
  let g = lane(
    cy,
    "JWT: 상태는 토큰 안에",
    "앱",
    step >= 1 ? "refresh 저장소" : null,
    150,
    150
  );
  if (step === 1) {
    g += fwd(cy, 110, 300, "POST /login");
    g += back(cy, 110, 300, "access + refresh");
    g += fwd(cy, 400, 560, "refresh 기록");
    g += text(350, cy + 40, "서명", "sm b hot");
  }
  if (step === 2) {
    g += fwd(cy, 110, 300, "Authorization: Bearer");
    g += text(350, cy + 40, "서명 · exp · aud 검증", "sm b hot");
    g += text(350, cy + 56, "저장소 조회 없음", "sm mut");
  }
  if (step === 3) {
    g += fwd(cy, 110, 300, "Bearer (만료)");
    g += back(cy, 110, 300, "401");
    g += text(350, cy + 40, "exp 지남", "sm b hot");
  }
  if (step === 4) {
    g += fwd(cy, 110, 300, "refresh token");
    g += fwd(cy, 400, 560, "조회 · 교체");
    g += back(cy, 110, 300, "새 access token");
  }
  if (note)
    g += text(
      14,
      290,
      "저장소 조회 없이 검증 · exp 전에는 폐기가 어려움",
      "sm b hot",
      "start"
    );
  return g;
}

export const viz: NetViz = {
  title: "세션은 저장소를 조회하고, JWT 는 서명을 검증한다",
  label:
    "세션 방식의 로그인과 쿠키 요청, JWT 방식의 로그인과 Bearer 요청, 만료 후 refresh token 갱신의 흐름 비교",
  W: 680,
  H: 304,
  scenes(): Scene[] {
    const s = (a: number, b: number, n: boolean) => session(a, n) + jwt(b, n);
    return [
      {
        svg: s(0, 0, false),
        caption: "같은 로그인을 세션 방식과 JWT 방식으로 처리하는 흐름입니다.",
      },
      {
        svg: s(1, 0, false),
        caption:
          "세션: 서버가 사용자 정보를 저장소에 기록하고 무작위 ID 만 쿠키로 내려줍니다.",
      },
      {
        svg: s(2, 0, false),
        caption:
          "이후 요청에는 쿠키가 붙고, 서버는 그 ID 로 저장소를 조회해 사용자를 확인합니다.",
      },
      {
        svg: s(2, 1, false),
        caption: "JWT: 서명한 토큰을 내려주고, 서버는 refresh 만 기록합니다.",
      },
      {
        svg: s(2, 2, false),
        caption:
          "요청마다 토큰을 Bearer 로 보내면 서버는 서명, exp, aud 만 확인합니다.",
      },
      {
        svg: s(2, 3, false),
        caption: "짧은 access token 이 만료되면 서버는 401 을 돌려줍니다.",
      },
      {
        svg: s(2, 4, false),
        caption:
          "클라이언트는 서버가 저장소에 기록해 둔 refresh token 을 내고 새 access token 을 받습니다.",
      },
      {
        svg: s(2, 4, true),
        caption:
          "세션은 매번 저장소를 읽는 대신 즉시 폐기할 수 있고, JWT 는 상태가 refresh 쪽으로 옮겨 갔을 뿐입니다.",
      },
    ];
  },
};
