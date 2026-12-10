import { lerp, rect, text, type NetViz } from "./svg.ts";
import { along, chip, film, fly, pr } from "./authMotion.ts";

export const IV_LEN = 12;
export const TAG_LEN = 16;
export const TOKEN_LEN = 40;
/** doFinal 은 암호문 뒤에 GCM 태그(128비트)를 붙이고, 저장 바이트는 앞에 IV 를 붙인다. */
export const blobLen = (plain: number) => IV_LEN + plain + TAG_LEN;

const KS = 260;
const ST = 500;
const Y = 96;
const PX = 1.6;
const BW = blobLen(TOKEN_LEN) * PX;
const LOW = 192;

/** 저장 바이트는 Keystore 박스 아래로 돌아 앱과 저장소를 오간다. */
const detour = (a: number, b: number): [number, number][] => [
  [a, Y],
  [a, LOW],
  [b, LOW],
  [b, Y],
];

/** IV, 암호문, 태그를 길이에 비례해 이어 붙인 막대. cx 는 가운데, split 은 IV 를 떼어낸 간격. */
function blob(cx: number, y: number, split = 0) {
  const x = cx - BW / 2 - split / 2;
  const seg = (o: number, n: number, cls: string, l: string) => {
    const sx = x + o * PX + (o ? split : 0);
    return (
      rect(sx, y - 9, n * PX - 1, 18, cls, 3) +
      text(sx + (n * PX) / 2, y + 4, l, "sm b " + (cls === "off" ? "" : "inv"))
    );
  };
  return (
    seg(0, IV_LEN, "bluebox", "IV") +
    seg(IV_LEN, TOKEN_LEN, "off", "암호문") +
    seg(IV_LEN + TOKEN_LEN, TAG_LEN, "bluebox", "태그")
  );
}

function nodes(key: number, mark = "", stTxt = "") {
  return (
    rect(20, 20, 160, 150, "box") +
    text(100, 42, "앱 프로세스", "b") +
    rect(KS, 20, 160, 150, key ? "cmp" : "box") +
    text(KS + 80, 42, "Android Keystore", "b") +
    (key
      ? rect(KS + 80 - 40 * key, 128, 80 * key, 24, "bluebox", 12) +
        (key >= 1 ? text(KS + 80, 144, "AES-GCM 키", "sm b inv") : "")
      : "") +
    text(KS + 80, 164, mark, "sm b hot") +
    rect(ST, 20, 160, 150, "box") +
    text(ST + 80, 42, "저장소", "b") +
    text(ST + 80, 164, stTxt, "sm mut")
  );
}

export const viz: NetViz = {
  title: "Keystore 로 refresh token 을 암호화해 저장하는 흐름",
  label:
    "안드로이드에서 Keystore 의 AES-GCM 키로 refresh token 을 암호화해 DataStore 나 파일에 저장하고, 재시작 때 복호화하는 흐름",
  W: 680,
  H: 224,
  scenes() {
    const total = blobLen(TOKEN_LEN) + "바이트";
    const plain = "토큰 " + TOKEN_LEN + "B(예시)";
    return [
      film(
        14,
        "Keystore 에 AES-GCM 256비트 키를 만들면 키 값은 앱으로 꺼낼 수 없고, 앱에는 alias 만 돌아옵니다.",
        t =>
          nodes(pr(t, 0, 0.3), t > 0.5 ? "키는 꺼낼 수 없음" : "") +
          (t > 0.45 && t < 0.62 ? rect(KS - 3, 20, 6, 150, "act") : "") +
          (t > 0.3 && t < 0.6
            ? chip(
                t < 0.45
                  ? lerp(340, 284, pr(t, 0.3, 0.45))
                  : lerp(284, 330, pr(t, 0.45, 0.6)),
                Y,
                "키",
                "bluebox"
              )
            : "") +
          fly(
            t,
            0.62,
            1,
            [
              [340, Y],
              [100, Y],
            ],
            "refresh_token_key",
            "off",
            true
          )
      ),
      film(
        12,
        TOKEN_LEN +
          "바이트 토큰이면 IV, 암호문, 태그가 이어진 " +
          total +
          "가 됩니다.",
        t =>
          nodes(1) +
          fly(
            t,
            0,
            0.4,
            [
              [100, Y],
              [340, Y],
            ],
            plain,
            "act"
          ) +
          (t > 0.4 ? blob(lerp(340, 100, pr(t, 0.6, 1)), Y) : "")
      ),
      film(
        10,
        "DataStore 나 파일에는 이 바이트만 저장합니다.",
        t =>
          nodes(1, "", t > 0.9 ? "저장 " + total : "") +
          blob(...along(detour(100, 580), pr(t, 0, 0.9)))
      ),
      film(
        14,
        "재시작하면 앞 " +
          IV_LEN +
          "바이트를 IV 로 떼어 Keystore 에서 복호화해 로그인을 유지합니다.",
        t => {
          const [x, y] =
            t < 0.3
              ? along(detour(580, 100), pr(t, 0, 0.3))
              : t < 0.5
                ? [100, Y]
                : [lerp(100, 340, pr(t, 0.5, 0.75)), Y];
          return (
            nodes(1, "", t < 0.3 ? "저장 " + total : "") +
            (t < 0.75 ? blob(x, y, t >= 0.3 ? 12 * pr(t, 0.3, 0.45) : 0) : "") +
            fly(
              t,
              0.75,
              1,
              [
                [340, Y],
                [100, Y],
              ],
              plain,
              "act",
              true
            )
          );
        }
      ),
      film(
        10,
        "평문 저장소가 유출되면 토큰이 그대로 읽히고, Keystore 암호화라면 암호문뿐입니다.",
        t => {
          const thief = (y: number, lbl: string, hot: boolean) =>
            rect(540, y, 120, 50, hot ? "cmp" : "box") +
            text(600, y + 22, "유출", "b") +
            text(600, y + 40, lbl, "sm " + (hot ? "b hot" : "mut"));
          return (
            rect(280, 30, 150, 60, "box") +
            text(355, 50, "평문 저장소", "b") +
            chip(355, 72, plain, "act") +
            rect(280, 120, 150, 60, "box") +
            text(355, 140, "Keystore 암호화", "b") +
            blob(355, 162) +
            thief(30, t > 0.9 ? "토큰 노출" : "", true) +
            thief(120, t > 0.9 ? "암호문뿐" : "", false) +
            fly(
              t,
              0.1,
              0.8,
              [
                [430, 60],
                [500, 60],
              ],
              plain,
              "act"
            ) +
            fly(
              t,
              0.1,
              0.8,
              [
                [430, 150],
                [500, 150],
              ],
              "암호문",
              "off"
            )
          );
        }
      ),
    ];
  },
};
