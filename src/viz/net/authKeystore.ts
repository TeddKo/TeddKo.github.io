import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";

export const IV_LEN = 12;
export const TAG_LEN = 16;
export const TOKEN_LEN = 40;
/** doFinal 은 암호문 뒤에 GCM 태그(128비트)를 붙이고, 저장 바이트는 앞에 IV 를 붙인다. */
export const blobLen = (plain: number) => IV_LEN + plain + TAG_LEN;

const X = { app: 20, ks: 260, st: 500 };
const NODE_W = { app: 160, ks: 160, st: 160 };

function nodes(
  active: ("app" | "ks" | "st")[],
  inner: Partial<Record<"app" | "ks" | "st", string[]>>
): string {
  const meta = {
    app: ["앱 프로세스", "refresh token 사용"],
    ks: ["Android Keystore", "기기에 따라 TEE·StrongBox"],
    st: ["저장소", "DataStore · 파일"],
  } as const;
  let g = "";
  (["app", "ks", "st"] as const).forEach(k => {
    g +=
      rect(X[k], 20, NODE_W[k], 130, active.includes(k) ? "cmp" : "box") +
      text(X[k] + NODE_W[k] / 2, 42, meta[k][0], "b") +
      text(X[k] + NODE_W[k] / 2, 58, meta[k][1], "sm mut");
    (inner[k] ?? []).forEach((l, i) => {
      g += text(
        X[k] + NODE_W[k] / 2,
        94 + i * 20,
        l,
        "mono sm" + (l.startsWith("!") ? " hot" : "")
      );
    });
  });
  return g.replace(/>!/g, ">");
}

const right = (x1: number, x2: number, y: number, label: string, cls = "hot") =>
  arrow(x1, y, x2, y, "wire " + cls) +
  text((x1 + x2) / 2, y - 8, label, "sm " + cls);
const elbow = (xa: number, xb: number, label: string, cls: string) =>
  line(xa, 150, xa, 178, "wire " + cls) +
  line(xa, 178, xb, 178, "wire " + cls) +
  arrow(xb, 178, xb, 152, "wire " + cls) +
  text((xa + xb) / 2, 172, label, "sm " + cls);

const note = (s: string, cls = "hot") => text(340, 210, s, "h " + cls);

export const viz: NetViz = {
  title: "Keystore 로 refresh token 을 암호화해 저장하는 흐름",
  label:
    "안드로이드에서 Keystore 의 AES-GCM 키로 refresh token 을 암호화해 DataStore 나 파일에 저장하고, 재시작 때 복호화하는 흐름",
  W: 680,
  H: 224,
  scenes(): Scene[] {
    const blob = blobLen(TOKEN_LEN);
    return [
      {
        svg:
          nodes(["ks"], { ks: ["AES-GCM 256 키", "alias 로 참조"] }) +
          right(180, 260, 94, "키 생성") +
          note("키 값은 Keystore 밖으로 나오지 않음"),
        caption:
          "처음 한 번 Keystore 에 AES-GCM 256비트 키를 만듭니다. 키는 기기 안에 묶여 앱으로 꺼낼 수 없습니다.",
      },
      {
        svg:
          nodes(["app", "ks"], {
            app: ["refresh token", TOKEN_LEN + "바이트 평문"],
            ks: ["AES-GCM 256 키"],
          }) + right(180, 260, 100, "암호화 요청"),
        caption:
          "refresh token 을 받으면 Keystore 키로 암호화를 요청합니다. 암호화는 키 옆에서 일어나 키 값은 앱에 오지 않습니다.",
      },
      {
        svg:
          nodes(["st"], {
            app: ["IV + 암호문"],
            ks: ["AES-GCM 256 키"],
            st: ["IV " + IV_LEN + "B", "암호문 + 태그 " + TAG_LEN + "B"],
          }) +
          elbow(100, 580, "저장 " + blob + "바이트", "hot") +
          note("평문 " + TOKEN_LEN + "B → 저장 " + blob + "B"),
        caption:
          "결과는 IV 12바이트에 암호문(태그 16바이트 포함)을 이어 붙인 바이트입니다. 이것만 DataStore 나 파일에 저장합니다.",
      },
      {
        svg:
          nodes(["app", "ks"], {
            app: ["앞 " + IV_LEN + "B = IV", "나머지 = 암호문"],
            ks: ["AES-GCM 256 키"],
            st: ["IV + 암호문"],
          }) +
          elbow(580, 100, "읽기", "blue") +
          right(180, 260, 100, "복호화 요청"),
        caption:
          "앱을 재시작하면 저장된 바이트를 읽어 앞 12바이트를 IV 로 떼고, Keystore 에 복호화를 맡겨 로그인을 유지합니다.",
      },
      {
        svg:
          nodes([], { app: ["refresh token"], st: ["!refresh token"] }) +
          rect(X.st + 8, 108, 144, 24, "off") +
          text(X.st + 80, 124, "평문 SharedPreferences", "sm") +
          note("루팅·백업 유출 시 그대로 읽힘"),
        caption:
          "비교: 평문 SharedPreferences 에 두면 루팅이나 백업 유출로 refresh token 이 그대로 읽힙니다.",
      },
      {
        svg:
          nodes(["ks"], {
            ks: ["AES-GCM 256 키"],
            st: ["IV " + IV_LEN + "B", "암호문 + 태그 " + TAG_LEN + "B"],
          }) + note("저장소·백업이 유출돼도 암호문뿐", "blue"),
        caption:
          "Keystore 암호화라면 저장소 파일이나 백업이 유출돼도 암호문뿐입니다. 다만 루팅된 기기에서는 앱 UID 로 Keystore 에 복호화를 시킬 수 있어 막지 못합니다.",
      },
    ];
  },
};
