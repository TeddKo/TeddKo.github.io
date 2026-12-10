import { arrow, lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { along, bar, dot, node, sc, seg } from "./mvmKit.ts";

const MODS = ["주문", "결제", "재고"];

/** 전환 날짜가 다가오는 동안 새 기능 요구가 새 시스템에 쌓이고 옛 버그까지 옮겨 간다. */
function rewrite(t: number): string {
  let g =
    node(40, 50, 200, 70, "옛 시스템") +
    node(440, 50, 200, 70, "새 시스템", "cmp");
  g += arrow(242, 85, 438, 85, "wire dash");
  g +=
    text(40, 206, "전환까지", "sm mut", "start") +
    bar(110, 197, 470, 12, t, "bluebox") +
    text(590, 207, "전환 날짜", "sm hot b", "start");
  g +=
    dot([60, 160], "act", 6) +
    text(74, 164, "새 기능", "sm mut", "start") +
    dot([160, 160], "bluebox", 6) +
    text(174, 164, "옛 버그", "sm mut", "start");
  for (let k = 0; k < 3; k++) {
    const u = seg(t, 0.05 + k * 0.25, 0.3 + k * 0.25);
    if (u > 0)
      g += dot(
        along(
          [
            [140, 20],
            [140, 56],
            [460, 56],
            [462 + k * 18, 104],
          ],
          u
        ),
        "act",
        6
      );
  }
  const b = seg(t, 0.75, 0.97);
  if (b > 0)
    g += dot(
      along(
        [
          [140, 110],
          [590, 110],
        ],
        b
      ),
      "bluebox",
      6
    );
  return g;
}

/** 새 시스템이 가장자리에서 자라 맡는 몫이 넓어지고 요청이 새 쪽으로 떨어진다. */
function grow(t: number): string {
  const share = lerp(0.1, 1, t);
  const xb = 60 + 560 * share;
  let g =
    rect(60, 100, 560, 40, "off", 4) + rect(60, 100, 560 * share, 40, "act", 4);
  g +=
    text(60, 160, "새 시스템", "sm b", "start") +
    text(620, 160, "옛 시스템", "sm b", "end");
  const xs = [150, 520, 300, 580, 220, 440, 360, 100];
  xs.forEach((x, k) => {
    const u = seg(t, k / 9, k / 9 + 0.22);
    if (u > 0 && u < 1)
      g += dot([x, lerp(30, 96, u)], x < xb ? "act" : "bluebox", 6);
  });
  g += text(340, 20, "요청", "sm mut");
  return g;
}

/** 모듈별 변경 점이 모듈 옆에 쌓이고 가장 길게 쌓인 주문이 첫 서비스 후보로 뽑힌다. */
function pick(t: number): string {
  const order = [0, 1, 0, 2, 0, 2, 0, 1, 0, 2, 0];
  const seen = [0, 0, 0];
  const slots = order.map(m => seen[m]++);
  const picked = t >= 0.9;
  let g =
    rect(30, 20, 330, 200, "panel", 8) + text(50, 44, "모놀리스", "h", "start");
  MODS.forEach((m, i) => {
    const hit = picked && i === 0;
    g += rect(60, 56 + i * 40, 120, 34, hit ? "act" : "box", 6);
    g += text(120, 78 + i * 40, m, hit ? "b inv" : "b");
  });
  order.forEach((m, e) => {
    const u = seg(t, 0.02 + e * 0.07, 0.22 + e * 0.07);
    if (u > 0)
      g += dot(
        [lerp(340, 194 + slots[e] * 18, u), 73 + m * 40],
        picked && m === 0 ? "act" : "bluebox",
        6
      );
  });
  g +=
    dot([60, 206], "bluebox", 5) +
    text(72, 210, "변경 이력", "sm mut", "start");
  if (picked) g += text(294, 77, "첫 후보", "sm hot b", "start");
  g += text(350, 236, "이 글의 예시", "sm mut", "end");
  return g;
}

/** 모놀리스 하나. stage 2~4 는 첫 서비스를 떼어 내는 단계. */
function mono(stage: number, t: number): string {
  let g =
    rect(30, 20, 330, 200, "panel", 8) + text(50, 44, "모놀리스", "h", "start");
  MODS.forEach((m, i) => {
    const y = 56 + i * 40;
    const gone = i === 0 && stage === 4 && t >= 0.7;
    g += rect(60, y, 120, 34, gone ? "off" : "box", 6);
    g += text(120, y + 22, m, "b");
  });
  g += node(215, 175, 130, 32, "공용 DB", "soft");
  g += node(215, 92, 120, 34, "호출하는 쪽");
  const direct: [number, number][] = [
    [215, 109],
    [182, 73],
  ];
  const via: [number, number][] = [
    [215, 109],
    [194, 73],
  ];
  if (stage === 2) {
    const ui = t >= 0.3;
    if (ui)
      g +=
        rect(182, 56, 12, 34, "act", 3) +
        text(262, 66, "인터페이스", "sm hot b");
    g += dot(
      along(
        ui ? [...via, [150, 73]] : direct,
        ui ? seg(t, 0.4, 1) : seg(t, 0, 0.3)
      ),
      "act",
      6
    );
  }
  if (stage >= 3) g += rect(182, 56, 12, 34, "act", 3);
  if (stage === 3) {
    const s = seg(t, 0, 0.3);
    g += node(460, 50, 180, 70, "새 서비스 (주문)", s >= 1 ? "cmp" : "soft");
    if (s >= 1)
      g +=
        arrow(196, 73, 458, 85, "wire hot") +
        text(330, 56, "원격 호출", "sm hot b");
    if (s >= 1)
      g += dot(
        along(
          [
            [215, 109],
            [194, 73],
            [458, 85],
          ],
          seg(t, 0.4, 1)
        ),
        "act",
        6
      );
  }
  if (stage === 4) {
    g +=
      node(460, 50, 180, 70, "새 서비스 (주문)", "cmp") +
      arrow(196, 73, 458, 85, "wire hot");
    g += node(450, 168, 190, 36, "주문 DB (별도)", t >= 0.3 ? "cmp" : "soft");
    const mv = seg(t, 0.2, 0.7);
    g +=
      rect(lerp(350, 456, mv), lerp(180, 176, mv), 40, 18, "act", 3) +
      text(lerp(370, 476, mv), lerp(193, 189, mv), "주문", "sm inv b");
  }
  return g;
}

export const viz: NetViz = {
  title: "스트랭글러 피그로 모놀리스 나누기",
  label:
    "전환 날짜 앞에서 새 기능 요구와 옛 버그가 쌓이는 한 번에 재작성하기, 새 시스템이 옛 시스템의 가장자리에서 자라 대체하는 스트랭글러 방식, 모놀리스에서 첫 서비스를 떼어 내는 네 단계 순서",
  W: 680,
  H: 240,
  scenes(): Scene[] {
    return [
      sc(
        10,
        "전환 날짜가 다가올수록 새 기능 요구와 옛 버그가 새 시스템 쪽으로 쌓입니다.",
        rewrite,
        80
      ),
      sc(
        10,
        "요청이 떨어지는 몫이 새 시스템 쪽으로 점점 넓어집니다.",
        grow,
        80
      ),
      sc(
        14,
        "1. 모놀리스 안에서 변경이 잦은 모듈을 첫 서비스 후보로 고릅니다.",
        pick,
        80
      ),
      sc(
        8,
        "2. 호출이 그 모듈의 인터페이스를 거치게 만듭니다.",
        t => mono(2, t),
        80
      ),
      sc(
        8,
        "3. 같은 인터페이스를 원격 호출로 구현해 새 서비스에 연결합니다.",
        t => mono(3, t),
        80
      ),
      sc(
        8,
        "4. 쓰던 테이블을 별도 DB 로 옮겨 데이터 소유권을 넘기고 옛 코드를 삭제합니다.",
        t => mono(4, t),
        80
      ),
    ];
  },
};
