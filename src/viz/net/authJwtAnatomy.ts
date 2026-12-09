import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

export const HEADER = { alg: "HS256", typ: "JWT" };
export const PAYLOAD = { sub: "user-1842", role: "user", exp: 1762647300 };
export const TAMPERED = { ...PAYLOAD, role: "admin" };

export const b64url = (s: string) =>
  btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64url = (s: string) =>
  atob(s.replace(/-/g, "+").replace(/_/g, "/"));

/** 서명 대상 문자열. payload 가 한 글자라도 바뀌면 달라진다. */
export const signingInput = (h: object, p: object) =>
  b64url(JSON.stringify(h)) + "." + b64url(JSON.stringify(p));

const COLS = [20, 240, 460];
const NAMES = ["header", "payload", "signature"];
const cut = (s: string) => (s.length > 16 ? s.slice(0, 16) + "…" : s);

function token(active: number[]): string {
  const [h, p] = signingInput(HEADER, PAYLOAD).split(".");
  const strs = [h, p, "HMAC 서명 값"];
  let g = "";
  COLS.forEach((x, i) => {
    g +=
      rect(x, 20, 200, 46, active.includes(i) ? "cmp" : "box") +
      text(x + 100, 38, NAMES[i], "b") +
      text(x + 100, 56, cut(strs[i]), i < 2 ? "mono sm mut" : "sm mut");
  });
  return g + text(230, 48, ".", "h") + text(450, 48, ".", "h");
}

function below(i: number, lines: string[], cls: string[], label: string) {
  const x = COLS[i];
  let g =
    arrow(x + 100, 68, x + 100, 100, "wire blue") +
    text(x + 108, 90, label, "sm blue", "start") +
    rect(x, 104, 200, 18 + lines.length * 15, "panel");
  lines.forEach((l, k) => {
    g += text(x + 12, 124 + k * 15, l, "mono sm " + cls[k], "start");
  });
  return g;
}

const headerLines = ['{ "alg": "HS256",', '  "typ": "JWT" }'];
const payloadLines = (role: string) => [
  '{ "sub": "user-1842",',
  '  "role": "' + role + '",',
  '  "exp": 1762647300 }',
];

export const viz: NetViz = {
  title: "JWT 구조: 읽는 건 막지 못하고 변조만 막는 서명",
  label:
    "JWT 의 header.payload.signature 를 base64url 디코드하면 header 와 payload 가 그대로 읽히고, 서명은 변조만 막는다는 것을 보여주는 과정",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    const dec = below(0, headerLines, ["", ""], "base64url 디코드");
    const pay = below(
      1,
      payloadLines("user"),
      ["", "", ""],
      "base64url 디코드"
    );
    const sig = (hot: boolean) =>
      rect(COLS[2], 104, 200, 63, "panel") +
      text(COLS[2] + 12, 124, "HMAC-SHA256(", "mono sm", "start") +
      text(
        COLS[2] + 24,
        139,
        "비밀 키,",
        "sm " + (hot ? "hot" : "mut"),
        "start"
      ) +
      text(COLS[2] + 24, 154, "header.payload)", "mono sm", "start");
    return [
      {
        svg: token([]),
        caption:
          "점으로 이은 세 덩어리 header.payload.signature 이고, 앞의 둘은 JSON 의 base64url 인코딩입니다.",
      },
      {
        svg: token([0]) + dec,
        caption:
          "header 는 서명 알고리즘(alg, HS256 예시)과 토큰 종류를 담고, 디코드하면 그대로 읽힙니다.",
      },
      {
        svg:
          token([0, 1]) +
          dec +
          pay +
          text(
            340,
            218,
            "키 없이 누구나 읽음 · 암호화가 아니라 인코딩",
            "h hot"
          ),
        caption:
          "payload 도 디코드만 하면 읽힙니다. 암호화가 아니라 인코딩이므로 민감값은 넣지 않습니다.",
      },
      {
        svg:
          token([2]) +
          sig(false) +
          arrow(COLS[2] + 100, 68, COLS[2] + 100, 100, "wire blue"),
        caption:
          "signature 는 header.payload 를 비밀 키(HS256 예시)로 계산한 값으로, 변조 감지용입니다.",
      },
      {
        svg:
          token([1, 2]) +
          below(
            1,
            payloadLines("admin"),
            ["", "hot", ""],
            "role 을 admin 으로 변경"
          ) +
          sig(true) +
          arrow(COLS[2] + 100, 68, COLS[2] + 100, 100, "wire blue") +
          text(
            340,
            218,
            "서버가 다시 계산한 서명 ≠ 받은 서명 → 401 거부",
            "h hot"
          ),
        caption:
          "payload 를 바꾸면 서명 대상이 달라지는데, 비밀 키 없이는 새 서명을 만들 수 없어 서버가 거부합니다.",
      },
      {
        svg:
          rect(20, 40, 300, 100, "box") +
          text(170, 66, "내용 읽기", "h") +
          text(170, 96, "막지 못함", "h hot") +
          text(170, 120, "디코드만 하면 보임", "sm mut") +
          rect(360, 40, 300, 100, "cmp") +
          text(510, 66, "내용 변조", "h") +
          text(510, 96, "서명이 막음", "h hot") +
          text(510, 120, "비밀 키 없이는 새 서명 불가", "sm mut"),
        caption:
          "서명은 누가 바꾸지 못했다는 보장이지, 누가 못 본다는 보장이 아닙니다. 숨기려면 JWE 입니다.",
      },
    ];
  },
};
