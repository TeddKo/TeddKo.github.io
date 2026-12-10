import { lerp, rect, text, type NetViz } from "./svg.ts";
import { chip, film, fly, pr } from "./authMotion.ts";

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
const NAMES = ["header · HS256 예시", "payload", "signature"];
const cut = (s: string) => (s.length > 16 ? s.slice(0, 16) + "…" : s);

/** sp 는 세 덩어리가 벌어진 정도(0~1). */
function token(
  sp: number,
  active: number[] = [],
  dots = true,
  sigOn = false
): string {
  const [h, p] = signingInput(HEADER, PAYLOAD).split(".");
  const strs = [h, p, "HMAC 서명 값"];
  let g = "";
  [0, 2, 1].forEach(i => {
    const x = lerp(COLS[1], COLS[i], sp);
    const apart = sp >= 0.9;
    g +=
      rect(
        x,
        20,
        200,
        46,
        active.includes(i) || (i === 2 && sigOn) ? "cmp" : "box"
      ) +
      (apart
        ? text(x + 100, 38, NAMES[i], "b") +
          text(x + 100, 56, cut(strs[i]), i < 2 ? "mono sm mut" : "sm mut")
        : "");
  });
  return g + (dots ? text(230, 48, ".", "h") + text(450, 48, ".", "h") : "");
}

const lines = (role: string) => [
  '{ "sub": "user-1842",',
  '  "role": "' + role + '",',
  '  "exp": 1762647300 }',
];
const HEAD_LINES = ['{ "alg": "HS256",', '  "typ": "JWT" }'];

function panel(
  x: number,
  ls: string[],
  shown: number,
  hotLine = -1,
  cls = "panel"
) {
  let g = rect(x, 104, 200, 18 + ls.length * 15, cls);
  ls.slice(0, shown).forEach((l, k) => {
    g += text(
      x + 12,
      124 + k * 15,
      l,
      "mono sm" + (k === hotLine ? " hot b" : ""),
      "start"
    );
  });
  return g;
}
const down = (x: number): [number, number][] => [
  [x, 70],
  [x, 98],
];

export const viz: NetViz = {
  title: "JWT 구조: 읽는 건 막지 못하고 변조만 막는 서명",
  label:
    "JWT 의 header.payload.signature 를 base64url 디코드하면 header 와 payload 가 그대로 읽히고, 서명은 변조만 막는다는 것을 보여주는 과정",
  W: 680,
  H: 240,
  scenes() {
    const decoded = (n: number) =>
      panel(COLS[0], HEAD_LINES, Math.min(2, n)) +
      panel(COLS[1], lines("user"), Math.min(3, n));
    const hmac = (on: boolean) =>
      rect(COLS[2], 104, 200, 63, on ? "cmp" : "panel") +
      text(COLS[2] + 12, 124, "HMAC-SHA256(", "mono sm", "start") +
      text(COLS[2] + 24, 139, "비밀 키,", "sm hot", "start") +
      text(COLS[2] + 24, 154, "header.payload)", "mono sm", "start");
    return [
      film(12, "점으로 이은 세 덩어리 header.payload.signature 입니다.", t =>
        token(pr(t, 0, 0.75), [], t > 0.85)
      ),
      film(
        10,
        "앞의 둘은 JSON 의 base64url 인코딩이라 키 없이 디코드만 하면 그대로 읽힙니다.",
        t => {
          const n = Math.ceil(pr(t, 0.4, 0.95) * 3);
          return (
            token(1, t > 0.4 ? [0, 1] : []) +
            (t > 0.4 ? text(340, 90, "base64url 디코드", "sm blue") : "") +
            decoded(n) +
            fly(t, 0, 0.4, down(120), "디코드", "bluebox") +
            fly(t, 0, 0.4, down(340), "디코드", "bluebox") +
            (t > 0.95 ? text(340, 218, "암호화가 아니라 인코딩", "h hot") : "")
          );
        }
      ),
      film(
        10,
        "signature 는 header.payload 를 비밀 키(HS256 예시)로 계산한 값입니다.",
        t =>
          token(1, [], true, t > 0.9) +
          hmac(t > 0.3) +
          fly(
            t,
            0,
            0.35,
            [
              [120, 70],
              [470, 112],
            ],
            "header"
          ) +
          fly(
            t,
            0,
            0.35,
            [
              [340, 70],
              [545, 106],
            ],
            "payload"
          ) +
          fly(
            t,
            0.15,
            0.4,
            [
              [560, 200],
              [560, 176],
            ],
            "비밀 키",
            "bluebox",
            true
          ) +
          fly(
            t,
            0.6,
            0.9,
            [
              [560, 104],
              [560, 72],
            ],
            "서명",
            "bluebox"
          )
      ),
      film(
        14,
        "payload 를 바꾸면 서버가 다시 계산한 서명이 받은 서명과 달라져 거부됩니다.",
        t => {
          const role = t < 0.12 ? "user" : "admin";
          const bar = pr(t, 0.5, 0.75);
          let g =
            token(1, [1]) +
            panel(
              COLS[1],
              lines(role),
              3,
              t >= 0.12 ? 1 : -1,
              t >= 0.12 ? "cmp" : "panel"
            );
          if (t >= 0.12)
            g += text(340, 90, "role 을 admin 으로 변경", "sm hot");
          g +=
            rect(COLS[2], 104, 200, 84, "box") +
            text(560, 122, "서버", "b") +
            rect(20, 198, 120, 32, "box") +
            text(80, 219, "클라이언트", "b");
          g +=
            text(470, 142, "받은", "sm mut", "start") +
            rect(510, 134, 140, 10, "off", 3);
          g += text(470, 162, "계산", "sm mut", "start");
          if (t > 0.5)
            g += rect(510, 154, Math.max(1, 140 * bar), 10, "act", 3);
          if (t > 0.78) g += text(560, 180, "≠ 서명 불일치", "sm b hot");
          return (
            g +
            fly(
              t,
              0.2,
              0.5,
              [
                [340, 70],
                [340, 98],
                [440, 98],
                [540, 100],
              ],
              "변조"
            ) +
            fly(
              t,
              0.82,
              1,
              [
                [560, 214],
                [150, 214],
              ],
              "거부",
              "bluebox"
            )
          );
        }
      ),
      film(10, "서명은 변조는 막지만 열람은 막지 못합니다.", t => {
        const bounce = t < 0.5 ? pr(t, 0, 0.5) : 1 - pr(t, 0.5, 1);
        const x2 = lerp(400, 520, bounce);
        return (
          rect(20, 40, 300, 100, "box") +
          text(170, 66, "내용 읽기", "h") +
          rect(220, 80, 80, 40, "panel") +
          text(260, 104, "누구나", "b") +
          rect(360, 40, 300, 100, "cmp") +
          text(510, 66, "내용 변조", "h") +
          rect(540, 78, 8, 44, "act", 2) +
          text(574, 104, "서명", "b hot") +
          chip(lerp(60, 195, pr(t, 0, 0.9)), 104, "읽힘", "bluebox") +
          chip(x2, 104, "변조", "act") +
          (t > 0.9
            ? text(170, 168, "막지 못함", "h hot") +
              text(510, 168, "서명이 막음", "h hot")
            : "")
        );
      }),
    ];
  },
};
