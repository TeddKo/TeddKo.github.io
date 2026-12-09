import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

type Srv = { cls: string; tag: string; tagCls?: string };
const SY = [24, 110, 196];
const idle: Srv = { cls: "box", tag: "" };

function draw(
  srv: Srv[],
  target: number,
  store: boolean,
  note: string,
  noteHot = true,
  lbTag = ""
): string {
  let g =
    rect(16, 112, 84, 40, "box", 6) +
    text(58, 137, "클라이언트", "b") +
    rect(150, 112, 90, 40, "box", 6) +
    text(195, 137, "로드 밸런서", "b") +
    arrow(102, 132, 148, 132, "wire hot");
  if (lbTag) g += text(195, 174, lbTag, "sm mut");
  srv.forEach((s, i) => {
    g += rect(330, SY[i], 120, 52, s.cls, 6);
    g += text(390, SY[i] + 22, "S" + (i + 1), "b");
    if (s.tag) g += text(390, SY[i] + 42, s.tag, "sm " + (s.tagCls ?? "mut"));
    if (i === target) g += arrow(242, 132, 328, SY[i] + 26, "wire hot");
    else g += arrow(242, 132, 328, SY[i] + 26, "wire faint dash");
    if (store) g += arrow(452, SY[i] + 26, 528, 136, "wire blue");
  });
  if (store) {
    g += rect(530, 112, 124, 48, "bluebox", 6);
    g += text(592, 133, "Redis", "b inv");
    g += text(592, 150, "공유 세션 저장소", "sm inv");
  }
  return g + text(340, 262, note, noteHot ? "b hot" : "b");
}

export const viz: NetViz = {
  title: "세션 고정과 공유 세션 저장소",
  label:
    "서버 메모리 세션이 다른 서버에서는 보이지 않는 문제, 쿠키 기반 세션 고정과 그 한계, Redis 공유 저장소로 서버를 상태 없이 만드는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    const s1 = { cls: "cmp", tag: "메모리에 세션 s1", tagCls: "hot" };
    return [
      {
        svg: draw([s1, idle, idle], 0, false, "로그인 요청은 S1 이 받았습니다"),
        caption: "로그인 세션을 서버 메모리에 두면 그 세션은 S1 만 압니다.",
      },
      {
        svg: draw(
          [
            { cls: "box", tag: "세션 s1" },
            { cls: "box", tag: "세션 없음", tagCls: "hot" },
            idle,
          ],
          1,
          false,
          "다음 요청이 S2 로 가면 세션이 없습니다"
        ),
        caption:
          "사용자가 다음 요청에서 다른 서버로 가면 그 서버 메모리에는 세션이 없습니다.",
      },
      {
        svg: draw(
          [s1, idle, idle],
          0,
          false,
          "쿠키로 같은 사용자는 같은 서버로",
          true,
          "쿠키 발급"
        ),
        caption:
          "세션 고정(sticky session)은 로드 밸런서가 쿠키를 발급해 같은 사용자를 같은 서버로 보냅니다. ALB 문서에 따르면 첫 선택에만 라우팅 알고리즘이 쓰이고 이후 요청은 알고리즘을 거치지 않고 같은 서버로 갑니다.",
      },
      {
        svg: draw(
          [
            { cls: "off", tag: "종료 · 배포로 내려감", tagCls: "hot" },
            idle,
            idle,
          ],
          0,
          false,
          "서버가 내려가면 세션도 같이 사라집니다",
          true,
          "쿠키 발급"
        ),
        caption:
          "고정된 서버가 죽거나 배포로 내려가면 세션도 같이 사라지고, 한 서버에 사용자가 쏠려도 분산이 안 됩니다.",
      },
      {
        svg: draw(
          [
            { cls: "box", tag: "상태 없음" },
            { cls: "cmp", tag: "상태 없음", tagCls: "hot" },
            { cls: "box", tag: "상태 없음" },
          ],
          1,
          true,
          "어느 서버로 가도 같은 세션을 읽습니다"
        ),
        caption:
          "Redis 같은 공유 저장소에 세션을 두면 서버는 상태가 없어지고, 요청이 어느 서버로 가도 같은 세션이 읽힙니다.",
      },
    ];
  },
};
