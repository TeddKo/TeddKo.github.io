import { arrow, rect, text, type NetViz } from "./svg.ts";
import { at, node, play, seg } from "./supaKit.ts";

const N = 9;

const chip = (
  x: number,
  y: number,
  w: number,
  label: string,
  cls = "bluebox",
  tcls = "sm inv"
) => rect(x, y, w, 24, cls, 12) + text(x + w / 2, y + 16, label, tcls);

const compose = (t: number) => {
  const slots = [0, 1, 2].map(i => {
    const p = seg(t, i * 0.25, i * 0.25 + 0.5);
    return p > 0
      ? rect(
          ...at(
            [
              [146, 118],
              [288 + i * 50, 140],
            ],
            p
          ),
          36,
          24,
          "bluebox",
          4
        )
      : "";
  });
  return (
    node(16, 90, 110, 56) +
    text(71, 114, "Supabase", "b") +
    text(71, 132, "오픈소스", "sm mut") +
    node(260, 50, 200, 150, t > 0.9) +
    text(360, 74, "Docker Compose", "h") +
    text(360, 92, "공식 문서의 권장 경로", "sm hot") +
    rect(500, 50, 164, 150, "soft") +
    text(582, 74, "Helm 차트", "h") +
    text(582, 92, "커뮤니티 프로젝트", "sm mut") +
    slots.join("")
  );
};

const limits = (t: number) => {
  const bounce = at(
    [
      [40, 218],
      [40, 168],
      [40, 218],
    ],
    seg(t, 0.1, 0.5)
  )[1];
  const feats = ["브랜칭", "관리형 백업", "PITR"].map((n, i) => {
    const gone = seg(t, 0.3 + i * 0.12, 0.45 + i * 0.12) >= 1;
    const y = 66 + i * 40;
    return chip(
      250,
      y,
      130,
      gone ? n + " 없음" : n,
      gone ? "off" : "bluebox",
      gone ? "sm mut" : "sm inv"
    );
  });
  const duty = ["서버 보안", "업데이트", "백업", "고가용성"].map((n, i) => {
    const p = seg(t, 0.4 + i * 0.1, 0.65 + i * 0.1);
    const [x, y] = at(
      [
        [460, 230],
        [460, 70 + i * 32],
      ],
      p
    );
    return p > 0 ? chip(x, y, 110, n) : "";
  });
  return (
    node(16, 44, 200, 150) +
    text(116, 64, "셀프 호스팅", "h") +
    chip(40, 84, 150, "프로젝트 1") +
    rect(40, 124, 150, 24, "off", 12) +
    text(115, 140, "한도", "sm mut") +
    chip(
      40,
      bounce,
      150,
      "프로젝트 2",
      seg(t, 0.5, 0.6) > 0 ? "off" : "bluebox",
      seg(t, 0.5, 0.6) > 0 ? "sm mut" : "sm inv"
    ) +
    feats.join("") +
    node(440, 44, 224, 150) +
    text(552, 64, "직접 책임", "h") +
    duty.join("")
  );
};

const dump = (t: number) => {
  const drops = [0, 1, 2, 3, 4].map(i => {
    const p = seg(t, i * 0.12, i * 0.12 + 0.5);
    return p > 0
      ? rect(
          ...at(
            [
              [100, 96 + (i % 3) * 20],
              [520 + (i % 2) * 60, 96 + (i % 3) * 20],
            ],
            p
          ),
          22,
          12,
          "bluebox",
          3
        )
      : "";
  });
  return (
    node(16, 60, 140, 110) +
    text(86, 80, "표준 Postgres", "b") +
    arrow(160, 116, 496, 116, "wire blue") +
    node(500, 60, 164, 110, t > 0.9) +
    text(582, 80, "다른 Postgres 호스팅", "b") +
    [0, 1, 2].map(i => rect(30, 96 + i * 20, 70, 12, "bluebox", 3)).join("") +
    drops.join("") +
    text(328, 88, "pg_dump", "sm mono blue")
  );
};

const wall = (t: number) => {
  const a = seg(t, 0, 0.5);
  const b = seg(t, 0.4, 0.95);
  const [ax] = at(
    [
      [100, 0],
      [220, 0],
      [100, 0],
    ],
    a
  );
  const [, by] = at(
    [
      [0, 54],
      [0, 84],
      [0, 54],
    ],
    b
  );
  return (
    node(16, 60, 140, 110) +
    text(86, 156, "Firestore", "b") +
    rect(330, 40, 14, 150, a > 0.4 && a < 0.6 ? "cmp" : "off") +
    text(337, 32, "셀프 호스팅 없음", "sm b") +
    rect(400, 110, 264, 60, "soft") +
    text(532, 134, "Emulator Suite", "b") +
    text(532, 154, "정확성 목적", "sm mut") +
    (a > 0 ? chip(ax, 72, 104, "Firestore 엔진") : "") +
    (b > 0 ? chip(484, by, 96, "운영 트래픽", "act") : "")
  );
};

const move = (t: number) => {
  const mk = (y: number, label: string, p: number, dead: boolean) => {
    const [x] = at(
      [
        [190, y],
        [470, y],
      ],
      p
    );
    return chip(
      x - 50,
      y - 12,
      100,
      dead ? label + " ✕" : label,
      dead ? "off" : "bluebox",
      dead ? "sm mut" : "sm inv"
    );
  };
  const a = seg(t, 0, 0.5);
  const b = seg(t, 0.15, 0.65);
  const c = seg(t, 0.3, 0.8);
  return (
    node(16, 50, 110, 56) +
    text(71, 74, "Firestore", "b") +
    text(71, 92, "Firebase", "sm mut") +
    node(530, 50, 134, 56) +
    text(597, 74, "Firebase 밖", "b") +
    node(16, 150, 110, 56) +
    text(71, 174, "SQL Connect", "b") +
    text(71, 192, "Cloud SQL Postgres", "sm mut") +
    node(530, 150, 134, 56, c >= 1) +
    text(597, 174, "다른 곳", "b") +
    mk(66, "쿼리 모델", a, a >= 1) +
    mk(96, "보안 규칙", b, b >= 1) +
    mk(178, "데이터", c, false)
  );
};

export const viz: NetViz = {
  title:
    "Supabase 는 셀프 호스팅과 pg_dump 로 나갈 수 있고 Firebase 는 셀프 호스팅이 없다",
  label:
    "Supabase 의 Docker Compose 셀프 호스팅과 pg_dump 이탈 경로, Firebase 에뮬레이터의 한계를 비교한 과정",
  W: 680,
  H: 250,
  scenes: () => [
    play(
      N,
      compose,
      "셀프 호스팅은 Docker Compose 가 권장 경로이고 Helm 차트는 커뮤니티 프로젝트입니다."
    ),
    play(
      N + 3,
      limits,
      "셀프 호스팅은 프로젝트 하나만 돌고 관리형 기능이 빠지며 운영은 직접 책임집니다."
    ),
    play(
      N,
      dump,
      "데이터는 표준 Postgres 라서 pg_dump 로 다른 호스팅에 옮길 수 있습니다."
    ),
    play(
      N,
      wall,
      "Firebase 에는 셀프 호스팅이 없고, Emulator Suite 도 운영 트래픽을 받는 용도가 아닙니다."
    ),
    play(
      N,
      move,
      "Firestore 의 쿼리 모델과 보안 규칙은 Firebase 밖에서 쓸 수 없지만 SQL Connect 데이터는 옮길 수 있습니다."
    ),
  ],
};
