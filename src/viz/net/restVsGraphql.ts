import {
  arrow,
  circle,
  line,
  lerp,
  moveAlong,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export type Field = { n: string; used: boolean };
export type Call = { req: string; kb: number; fields: Field[] };

const f = (n: string, used = false): Field => ({ n, used });

/** REST 세 번 호출. kb 는 설명용 예시 값. */
export const REST: Call[] = [
  {
    req: "GET /users/7",
    kb: 1.2,
    fields: [
      "id",
      "name",
      "email",
      "bio",
      "avatarUrl",
      "createdAt",
      "locale",
      "plan",
    ].map(n => f(n, n === "name")),
  },
  {
    req: "GET /users/7/posts?limit=2",
    kb: 3.4,
    fields: [
      f("title", true),
      f("body"),
      f("id"),
      f("date"),
      f("title", true),
      f("body"),
      f("id"),
      f("date"),
    ],
  },
  {
    req: "GET /users/7/followers",
    kb: 8.9,
    fields: [
      f("id ×128"),
      f("name ×128"),
      f("avatar ×128"),
      f("length 128", true),
    ],
  },
];

/** GraphQL 한 번 호출. 응답은 질의와 같은 모양이라 전부 쓴다. */
export const GQL = {
  query: ["{ user(id: 7) { name posts(last: 2) { title }", "followerCount } }"],
  kb: 0.3,
  fields: [
    f("name", true),
    f("글 제목 1", true),
    f("글 제목 2", true),
    f("followerCount", true),
  ],
};

const round1 = (x: number) => Math.round(x * 10) / 10;
const unusedOf = (fs: Field[]) => fs.filter(x => !x.used).length;

export function summary() {
  return {
    restTrips: REST.length,
    restKb: round1(REST.reduce((a, c) => a + c.kb, 0)),
    restUnused: REST.reduce((a, c) => a + unusedOf(c.fields), 0),
    gqlTrips: 1,
    gqlKb: GQL.kb,
    gqlUnused: unusedOf(GQL.fields),
  };
}

const H = 382;
const CX = 200;
const SX = 580;
const SLOT = 112;
const Y0 = 26;
const M = 4;
const STEP = 95;

function phone(level: number): string {
  let g =
    rect(10, 20, 150, 300, "box", 20) + text(85, 14, "프로필 화면", "sm mut");
  g += circle(85, 66, 18, "box");
  g +=
    level >= 1 ? text(85, 106, "Tedd", "h") : rect(55, 98, 60, 10, "soft", 5);
  g += text(22, 136, "최근 글", "sm mut", "start");
  const titles = ["REST vs GraphQL", "gRPC 호출 네 가지"];
  for (let i = 0; i < 2; i++) {
    const y = 144 + i * 36;
    g +=
      level >= 2
        ? rect(22, y, 126, 30, "box", 6) + text(85, y + 19, titles[i], "sm")
        : rect(22, y, 126, 30, "soft", 6);
  }
  g +=
    level >= 3
      ? rect(22, 226, 126, 44, "box", 6) +
        text(85, 244, "팔로워", "sm mut") +
        text(85, 262, "128", "h")
      : rect(22, 226, 126, 44, "soft", 6);
  return g;
}

function lanes(): string {
  return (
    text(CX, 16, "클라이언트", "b") +
    text(SX, 16, "서버", "b") +
    line(CX, 24, CX, H - 28, "wire faint dash") +
    line(SX, 24, SX, H - 28, "wire faint dash")
  );
}

function chips(
  fields: Field[],
  x: number,
  y: number,
  w: number,
  gap: number
): string {
  let g = "";
  fields.forEach((fl, i) => {
    const cx = x + (i % 4) * (w + gap);
    const cy = y + Math.floor(i / 4) * 24;
    g += fl.used
      ? rect(cx, cy, w, 20, "cmp", 5) +
        text(cx + w / 2, cy + 14, fl.n, "sm b hot")
      : rect(cx, cy, w, 20, "soft", 5) +
        text(cx + w / 2, cy + 14, fl.n, "sm mut");
  });
  return g;
}

/** 이동 중인 응답: 폭은 크기(KB), 보라색 비율은 화면이 쓰는 필드 비율. */
const pw = (c: { kb: number }) => Math.max(8, c.kb * 20);
function packet(cx: number, y: number, c: { kb: number; fields: Field[] }) {
  const w = pw(c);
  const u = (w * c.fields.filter(x => x.used).length) / c.fields.length;
  return (
    rect(cx - w / 2, y - 7, w, 14, "off", 3) +
    rect(cx - w / 2, y - 7, u, 14, "act", 3)
  );
}

type Stage = { req?: number; res?: number; chips?: boolean };

function slot(i: number, c: Call, st: Stage): string {
  const y = Y0 + i * SLOT;
  let g =
    text(390, y + 4, c.req, "mono sm hot") +
    arrow(CX + 4, y + 16, SX - 4, y + 16, "wire hot");
  if (st.res !== undefined || st.chips)
    g +=
      text(390, y + 34, "200 OK · 응답 약 " + c.kb + " KB (예시)", "sm blue") +
      arrow(SX - 4, y + 46, CX + 4, y + 46, "wire blue");
  if (st.chips) {
    g += chips(c.fields, 218, y + 58, 80, 8);
    g += text(572, y + 72, "오버페칭 " + unusedOf(c.fields), "sm hot", "start");
  }
  if (st.req !== undefined) g += circle(st.req, y + 16, 6, "act");
  if (st.res !== undefined) g += packet(st.res, y + 46, c);
  return g;
}

const counter = (trips: number, kb: number) =>
  text(
    390,
    H - 8,
    "왕복 " + trips + "번 · 응답 합계 약 " + round1(kb) + " KB (예시 값)",
    "sm b"
  );

/** i 번째 REST 호출: 요청 점이 가고, 응답이 돌아오고, 필드가 정리되며 화면이 찬다. */
function restFrames(i: number): string[] {
  const c = REST[i];
  const y = Y0 + i * SLOT;
  const kb0 = REST.slice(0, i).reduce((a, x) => a + x.kb, 0);
  const base = (st: Stage, lvl: number, trips: number, kb: number) => {
    let g = phone(lvl) + lanes();
    for (let k = 0; k < i; k++) g += slot(k, REST[k], { chips: true });
    return g + slot(i, c, st) + counter(trips, kb);
  };
  const half = pw(c) / 2 + 6;
  return [
    ...moveAlong(
      [
        [CX + 10, y + 16],
        [SX - 10, y + 16],
      ],
      M,
      x => base({ req: x }, i, i, kb0)
    ),
    ...moveAlong(
      [
        [SX - half, y + 46],
        [CX + half, y + 46],
      ],
      M,
      x => base({ res: x }, i, i, kb0)
    ),
    ...tween(2, t =>
      t < 1
        ? base({ chips: true }, i, i, kb0)
        : base({ chips: true }, i + 1, i + 1, kb0 + c.kb)
    ),
  ];
}

function gqlFrames(): string[] {
  const y = 50;
  const base = (st: Stage, lvl: number, trips: number, kb: number) => {
    let g = phone(lvl) + lanes();
    g +=
      text(390, y + 4, "POST /graphql", "mono sm hot") +
      arrow(CX + 4, y + 16, SX - 4, y + 16, "wire hot");
    g += rect(218, y + 30, 344, 40, "box", 6);
    GQL.query.forEach(
      (q, k) => (g += text(228, y + 47 + k * 15, q, "mono sm", "start"))
    );
    if (st.res !== undefined || st.chips)
      g +=
        text(
          390,
          y + 92,
          "200 OK · 응답 약 " + GQL.kb + " KB (예시)",
          "sm blue"
        ) + arrow(SX - 4, y + 104, CX + 4, y + 104, "wire blue");
    if (st.chips) g += chips(GQL.fields, 218, y + 116, 84, 5);
    if (st.req !== undefined) g += circle(st.req, y + 16, 6, "act");
    if (st.res !== undefined) g += packet(st.res, y + 104, GQL);
    return g + counter(trips, kb);
  };
  const half = pw(GQL) / 2 + 6;
  return [
    ...moveAlong(
      [
        [CX + 10, y + 16],
        [SX - 10, y + 16],
      ],
      5,
      x => base({ req: x }, 0, 0, 0)
    ),
    ...moveAlong(
      [
        [SX - half, y + 104],
        [CX + half, y + 104],
      ],
      5,
      x => base({ res: x }, 0, 0, 0)
    ),
    ...tween(3, t =>
      base({ chips: true }, Math.ceil(t * 3), t < 1 ? 0 : 1, t < 1 ? 0 : GQL.kb)
    ),
  ];
}

/** 막대·점·네모가 0 에서 최종값까지 차오른다. */
function summaryFrame(k: number): string {
  const s = summary();
  const block = (
    y0: number,
    title: string,
    hot: boolean,
    trips: number,
    kb: number,
    unused: number
  ) => {
    let g =
      rect(185, y0 - 24, 485, 140, hot ? "cmp" : "panel", 8) +
      text(200, y0, title, "h", "start");
    const rows = ["왕복", "응답 크기 (예시)", "안 쓰는 필드"];
    rows.forEach(
      (r, i) => (g += text(200, y0 + 38 + i * 34, r, "sm mut", "start"))
    );
    const cls = hot ? "act" : "box";
    for (let d = 0; d < Math.ceil(k * trips); d++)
      g += circle(344 + d * 20, y0 + 34, 6, cls);
    g += rect(
      330,
      y0 + 56,
      Math.max(2, k * kb * 19),
      14,
      hot ? "act" : "off",
      3
    );
    for (let d = 0; d < Math.round(k * unused); d++)
      g += rect(330 + d * 15, y0 + 94, 12, 12, "off", 2);
    g +=
      text(650, y0 + 38, Math.ceil(k * trips) + "번", "b", "end") +
      text(650, y0 + 72, round1(k * kb) + " KB", "b", "end") +
      text(650, y0 + 106, Math.round(k * unused) + "개", "b", "end");
    return g;
  };
  return (
    phone(3) +
    block(44, "REST", false, s.restTrips, s.restKb, s.restUnused) +
    block(204, "GraphQL", true, s.gqlTrips, s.gqlKb, s.gqlUnused)
  );
}

const scene = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: STEP,
  caption,
});

export const viz: NetViz = {
  title: "같은 화면을 REST 는 세 번, GraphQL 은 한 번에",
  label:
    "프로필 화면 하나를 REST 세 번 호출과 GraphQL 한 번 호출로 채우는 과정",
  W: 680,
  H,
  scenes(): Scene[] {
    const s = summary();
    return [
      scene(restFrames(0), "GET /users/7 필드 8개 중 name 만 씁니다."),
      scene(restFrames(1), "글 목록 응답에서 제목만 쓰고 나머지는 남습니다."),
      scene(restFrames(2), "팔로워 목록 전체를 받아 숫자 128 만 씁니다."),
      scene(gqlFrames(), "질의와 같은 모양의 응답이 한 번에 옵니다."),
      scene(
        Array.from({ length: 8 }, (_, k) => summaryFrame((k + 1) / 8)),
        "왕복은 " +
          s.restTrips +
          "번 대 " +
          s.gqlTrips +
          "번, 안 쓰는 필드는 " +
          s.restUnused +
          "개 대 " +
          s.gqlUnused +
          "개입니다."
      ),
    ];
  },
};
