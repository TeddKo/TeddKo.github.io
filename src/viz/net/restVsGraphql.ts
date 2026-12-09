import {
  arrow,
  circle,
  line,
  rect,
  text,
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

export function summary() {
  return {
    restTrips: REST.length,
    restKb: round1(REST.reduce((a, c) => a + c.kb, 0)),
    restUnused: REST.reduce(
      (a, c) => a + c.fields.filter(x => !x.used).length,
      0
    ),
    gqlTrips: 1,
    gqlKb: GQL.kb,
    gqlUnused: GQL.fields.filter(x => !x.used).length,
  };
}

const H = 350;
const CX = 200;
const SX = 580;
const SLOT = 96;
const Y0 = 34;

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

function slot(i: number, c: Call, withRes: boolean): string {
  const y = Y0 + i * SLOT;
  let g =
    text(390, y + 8, c.req, "mono sm hot") +
    arrow(CX + 4, y + 14, SX - 4, y + 14, "wire hot");
  if (withRes) {
    g +=
      text(390, y + 30, "200 OK · 응답 약 " + c.kb + " KB (예시)", "sm blue") +
      arrow(SX - 4, y + 36, CX + 4, y + 36, "wire blue");
    g += chips(c.fields, 218, y + 46, 80, 8);
  }
  return g;
}

const counter = (trips: number, kb: number) =>
  text(
    390,
    H - 8,
    "왕복 " + trips + "번 · 응답 합계 약 " + round1(kb) + " KB (예시 값)",
    "sm b"
  );

function restScene(level: number, req: boolean): string {
  const done = req ? level - 1 : level;
  const kb = REST.slice(0, done).reduce((a, c) => a + c.kb, 0);
  let g = phone(done) + lanes();
  for (let i = 0; i < level; i++) g += slot(i, REST[i], i < level - 1 || !req);
  return g + counter(done, kb);
}

function gqlScene(res: boolean): string {
  const y = 50;
  let g = phone(res ? 3 : 0) + lanes();
  g +=
    text(390, y + 8, "POST /graphql", "mono sm hot") +
    arrow(CX + 4, y + 14, SX - 4, y + 14, "wire hot");
  g += rect(218, y + 24, 344, 40, "box", 6);
  GQL.query.forEach(
    (q, i) => (g += text(228, y + 41 + i * 15, q, "mono sm", "start"))
  );
  if (res) {
    g +=
      text(
        390,
        y + 84,
        "200 OK · 응답 약 " + GQL.kb + " KB (예시)",
        "sm blue"
      ) + arrow(SX - 4, y + 90, CX + 4, y + 90, "wire blue");
    g += chips(GQL.fields, 218, y + 100, 84, 5);
    g += text(
      390,
      y + 156,
      "같은 화면: REST 왕복 " + REST.length + "번 → GraphQL 왕복 1번",
      "sm mut"
    );
  }
  return g + counter(res ? 1 : 0, res ? GQL.kb : 0);
}

function summaryScene(): string {
  const s = summary();
  const col = (
    x: number,
    title: string,
    hot: boolean,
    rows: [string, string][]
  ) => {
    let g =
      rect(x, 24, 235, 290, hot ? "cmp" : "panel", 8) +
      text(x + 117, 52, title, "h");
    rows.forEach(
      ([k, v], i) =>
        (g +=
          text(x + 117, 96 + i * 74, k, "sm mut") +
          text(x + 117, 120 + i * 74, v, hot ? "h hot" : "h"))
    );
    return g;
  };
  return (
    phone(3) +
    col(185, "REST", false, [
      ["왕복", s.restTrips + "번"],
      ["응답 크기 (예시)", "약 " + s.restKb + " KB"],
      ["안 쓰는 필드", s.restUnused + "개"],
    ]) +
    col(435, "GraphQL", true, [
      ["왕복", s.gqlTrips + "번"],
      ["응답 크기 (예시)", "약 " + s.gqlKb + " KB"],
      ["안 쓰는 필드", s.gqlUnused + "개"],
    ])
  );
}

export const viz: NetViz = {
  title: "같은 화면을 REST 는 세 번, GraphQL 은 한 번에",
  label:
    "프로필 화면 하나를 REST 세 번 호출과 GraphQL 한 번 호출로 채우는 과정",
  W: 680,
  H,
  scenes(): Scene[] {
    const out: Scene[] = [
      {
        svg: phone(0) + lanes() + counter(0, 0),
        caption:
          "프로필 화면에는 이름, 최근 글 2개, 팔로워 수가 필요합니다. 먼저 REST 로 채웁니다.",
      },
    ];
    const caps = [
      [
        "사용자 정보부터 GET /users/7 로 요청합니다.",
        "name 하나만 쓰는데 필드 8개가 전부 옵니다. 안 쓰는 필드는 오버페칭입니다.",
      ],
      [
        "글 목록은 GET /users/7/posts 로 따로 요청합니다.",
        "글 제목만 필요한데 본문과 날짜까지 함께 옵니다.",
      ],
      [
        "팔로워는 GET /users/7/followers 로 또 요청합니다.",
        "숫자 128 하나를 보려고 목록 전체를 받습니다. 왕복 3번으로 화면이 완성됩니다.",
      ],
    ];
    for (let i = 1; i <= REST.length; i++) {
      out.push({ svg: restScene(i, true), caption: caps[i - 1][0] });
      out.push({ svg: restScene(i, false), caption: caps[i - 1][1] });
    }
    out.push({
      svg: phone(0) + lanes() + counter(0, 0),
      caption:
        "이번엔 GraphQL 입니다. 화면에 필요한 모양을 질의 하나로 적습니다.",
    });
    out.push({
      svg: gqlScene(false),
      caption:
        "POST /graphql 하나에 name, 글 제목 2개, followerCount 만 적어 보냅니다.",
    });
    out.push({
      svg: gqlScene(true),
      caption:
        "응답이 질의와 같은 모양으로 옵니다. 안 쓰는 필드가 없고 왕복은 1번입니다.",
    });
    out.push({
      svg: summaryScene(),
      caption:
        "REST 도 요청 셋을 병렬로 보낼 수 있지만 왕복 수와 안 쓰는 필드는 남습니다.",
    });
    return out;
  },
};
