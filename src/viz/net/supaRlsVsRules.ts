import { arrow, circle, rect, text, type NetViz } from "./svg.ts";
import { dotAt, node, play, seg } from "./supaKit.ts";

type P = {
  qt?: number;
  q2?: number;
  back?: boolean;
  res?: number;
  chip?: string;
  idx?: number;
  rowsOff?: boolean;
  drain?: number;
  l4?: boolean;
  copy?: number;
  bz?: number;
  tag?: string;
};

const ROWS = ["cmp", "off", "off", "cmp", "off", "off"];
const CY = 136;

const panel = (px: number, sup: boolean, o: P = {}) => {
  const { qt = -1, q2 = -1, res = 0, chip = "", idx = -1, drain = -1 } = o;
  const l4 = !!o.l4;
  const out: [number, number][] = [
    [px + 74, CY],
    [px + 106, CY],
  ];
  const trip = (): [number, number][] => [out[0], out[1], out[0]];
  const gateOn =
    (qt > 0 && qt < 1) ||
    (q2 > 0 && q2 < 1) ||
    (drain > 0 && drain < 0.75) ||
    ((o.bz ?? -1) > 0 && (o.bz ?? -1) < 0.3);
  let g =
    text(px + 160, 22, sup ? "Supabase" : "Firebase", "h") +
    arrow(px + 74, CY, px + 108, CY, "wire faint");
  if (qt >= 0) g += dotAt(o.back ? trip() : out, qt);
  if (q2 >= 0) g += dotAt(trip(), q2);
  for (let i = 0; i < 10; i++) {
    const p = seg(res, i * 0.06, i * 0.06 + 0.4);
    if (p > 0)
      g += dotAt(
        [
          [px + 150, CY],
          [px + 100, CY],
          [px + 16 + (i % 5) * 13, 184 + Math.floor(i / 5) * 13],
        ],
        p,
        "act",
        4
      );
  }
  g += node(px + 10, 118, 64, 36) + text(px + 42, 141, "앱", "b");
  g +=
    node(px + 110, 56, 12, 150, gateOn, 3) +
    text(px + 116, 50, sup ? "RLS 정책" : "보안 규칙", "sm b");
  const rows = l4 ? 3 : 6;
  g +=
    node(
      px + 150,
      56,
      160,
      l4 ? 92 : 150,
      (!o.back && qt > 0.5) || res > 0 || (l4 && qt > 0.4)
    ) + text(px + 230, 72, "posts", "b");
  for (let i = 0; i < rows; i++)
    g += rect(px + 160, 82 + i * 20, 140, 14, o.rowsOff ? "off" : ROWS[i], 3);
  if (l4) {
    g +=
      node(px + 150, 156, 160, 50, sup ? qt > 0.4 : q2 > 0.4) +
      text(px + 230, 172, "users", "b") +
      rect(px + 160, 182, 140, 14, "cmp", 3);
  }
  if (drain >= 0)
    ROWS.forEach((r, i) => {
      const p = seg(drain, i * 0.05, i * 0.05 + 0.5);
      if (p > 0)
        g += circle(
          px + 175 - p * (r === "cmp" ? 95 : 48),
          89 + i * 20,
          4,
          r === "cmp" ? "act" : "off"
        );
    });
  if (o.copy !== undefined && o.copy > 0)
    g +=
      dotAt(
        [
          [px + 290, 182],
          [px + 322, 182],
          [px + 322, 106],
          [px + 292, 106],
        ],
        o.copy,
        "bluebox",
        4
      ) + text(px + 322, 226, "이름 복사", "sm b blue", "end");
  if (idx >= 0 || o.tag === "idx") {
    const need = !sup;
    g +=
      rect(px + 150, 216, 160, 26, need ? "box" : "off") +
      (need ? rect(px + 150, 216, 160 * Math.max(0, idx), 26, "cmp") : "") +
      text(
        px + 230,
        233,
        need ? "복합 인덱스" : "인덱스 선택",
        need ? "b" : "sm mut"
      );
  }
  if (o.bz !== undefined && o.bz >= 0)
    g += dotAt(
      [
        [px + 74, CY],
        [px + 230, CY],
        [px + 230, 212],
        [px + 230, CY],
        [px + 74, CY],
      ],
      o.bz
    );
  if (chip === "err")
    g +=
      rect(px + 10, 216, 98, 38, "off") +
      text(px + 59, 233, "인덱스 오류", "b") +
      text(px + 59, 248, "생성 링크", "sm mut");
  if (chip === "deny")
    g +=
      rect(px + 10, 170, 98, 38, "off") +
      text(px + 59, 187, "쿼리 거부", "b") +
      text(px + 59, 202, "허용 여부 검사", "sm mut");
  if (chip === "empty")
    g +=
      rect(px + 10, 170, 98, 38, "cmp") +
      text(px + 59, 187, "남의 행 제외", "b") +
      text(px + 59, 202, "쿼리 성공", "sm mut");
  if (chip === "join")
    g += text(px + 42, 188, sup ? "조인 1번" : "쿼리 2번", "b hot");
  return g;
};

const draw = (head: [string, string], a: P, b: P, l4 = false) =>
  panel(10, true, { ...a, l4 }) +
  panel(350, false, { ...b, l4 }) +
  text(170, 270, head[0], "sm mut") +
  text(510, 270, head[1], "sm mut");

const Q: [string, string] = [
  "user_id 필터 + created_at 정렬 + limit 10",
  "userId 필터 + createdAt 정렬 + limit 10",
];

export const viz: NetViz = {
  title: "같은 쿼리가 인덱스, 권한, 조인에서 갈린다",
  label:
    "Firestore 복합 인덱스 오류, RLS 의 행 필터링, 보안 규칙의 쿼리 거부를 비교한 과정",
  W: 680,
  H: 280,
  scenes: () => [
    play(
      14,
      t =>
        draw(
          Q,
          { qt: seg(t, 0, 0.5), res: seg(t, 0.5, 1) },
          { bz: seg(t, 0, 0.8), chip: t > 0.45 ? "err" : "", idx: 0 }
        ),
      "같은 쿼리가 Supabase 는 통과하고 Firestore 는 복합 인덱스 없이 오류를 냅니다."
    ),
    play(
      14,
      t =>
        draw(
          Q,
          { res: 1, idx: 0 },
          { idx: seg(t, 0, 0.5), qt: seg(t, 0.5, 0.8), res: seg(t, 0.6, 1) }
        ),
      "Firestore 는 인덱스를 만들어야 돌고, Supabase 의 인덱스는 성능 문제일 뿐입니다."
    ),
    play(
      14,
      t =>
        draw(
          ["전체 posts 요청", "userId 조건 없이 전체 요청"],
          { drain: t, chip: t > 0.8 ? "empty" : "" },
          {
            rowsOff: true,
            qt: seg(t, 0, 0.6),
            back: true,
            chip: t > 0.65 ? "deny" : "",
          }
        ),
      "RLS 는 남의 행만 걸러 쿼리가 성공하고, 보안 규칙은 쿼리를 거부합니다."
    ),
    play(
      18,
      t =>
        draw(
          ["글쓴이 이름도 같이", "글쓴이 이름도 같이"],
          { qt: seg(t, 0, 0.5), back: true, chip: t > 0.5 ? "join" : "" },
          {
            qt: seg(t, 0, 0.35),
            q2: seg(t, 0.4, 0.7),
            copy: seg(t, 0.75, 1),
            back: true,
            chip: t > 0.7 ? "join" : "",
          },
          true
        ),
      "글쓴이 이름은 Postgres 가 조인 한 번, Firestore 는 쿼리 두 번이나 이름 복사입니다."
    ),
  ],
};
