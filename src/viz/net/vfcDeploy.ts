import { arrow, circle, line, rect, text, type NetViz } from "./svg.ts";
import { along, chip, ph, scene, type Pt } from "./vfcKit.ts";

export type Kind = "prod" | "prev";
export type Urls = { prod: number[]; prev: number[] };

/** 배포 하나를 만드는 출발점. production 브랜치 push 는 production, 그 외는 preview. */
export const SRC: { y: number; label: string; kind: Kind }[] = [
  { y: 56, label: "production 브랜치 push", kind: "prod" },
  { y: 116, label: "그 외 브랜치 push, PR", kind: "prev" },
];

/** 출발점 앞 n 개가 만든 배포의 URL 번호를 환경별로 모은다. 배포 번호는 1 부터. */
export function urlsAt(n: number): Urls {
  const u: Urls = { prod: [], prev: [] };
  SRC.slice(0, n).forEach((s, i) => u[s.kind].push(i + 1));
  return u;
}

/** 같은 브랜치에 push 를 한 번 더 할 때 브랜치 URL 이 떠나는 배포와 도착하는 배포. */
export const BRANCH = {
  from: urlsAt(SRC.length).prev[urlsAt(SRC.length).prev.length - 1],
  to: SRC.length + 1,
};

const FILL = { prod: "act", prev: "bluebox" } as const;
const cy = (i: number) => SRC[i].y + 17;
const slotX = (kind: Kind, i: number) => (kind === "prod" ? 230 : 420) + 60 * i;
const SLOT_Y = 274;

const wires = () =>
  SRC.map((_, i) => arrow(170, cy(i), 197, 105, "wire")).join("") +
  arrow(312, 105, 342, 105) +
  arrow(427, 105, 508, 102) +
  arrow(427, 105, 508, 186);

const sources = (active: number) =>
  SRC.map((s, i) =>
    i === active
      ? rect(10, s.y, 160, 34, FILL[s.kind]) +
        text(90, cy(i) + 4, s.label, "b inv")
      : rect(10, s.y, 160, 34) + text(90, cy(i) + 4, s.label, "b")
  ).join("");

const outputs = () =>
  rect(510, 58, 150, 88) +
  text(585, 74, "CDN", "b") +
  text(585, 90, "정적 페이지, 재생성 캐시", "sm mut") +
  rect(510, 158, 150, 56) +
  text(585, 176, "Vercel Functions", "b");

const env = (urls: Urls) =>
  rect(185, 236, 160, 52, "cmp") +
  text(195, 252, "production 배포", "sm b hot", "start") +
  rect(365, 236, 290, 52, "panel") +
  text(375, 252, "preview 배포", "sm b blue", "start") +
  (["prod", "prev"] as Kind[])
    .map(k =>
      urls[k].map((n, i) => chip(slotX(k, i), SLOT_Y, 46, "URL " + n)).join("")
    )
    .join("");

const legend = () =>
  circle(150, 300, 6, "act") +
  text(162, 304, "production", "sm mut", "start") +
  circle(260, 300, 6, "bluebox") +
  text(272, 304, "preview", "sm mut", "start") +
  chip(383, 300, 46, "URL") +
  text(414, 304, "배포 URL", "sm mut", "start");

/** 환경 칸을 먼저 그리고 움직이는 칩과 점은 top 으로 맨 위에 얹는다. */
const frame = (parts: string, urls: Urls, top = "") =>
  parts + env(urls) + legend() + top;

/** push 하나가 빌드, 배포 생성, CDN 과 함수까지 가고 URL 이 환경 칸에 놓인다. */
function push(i: number, caption: string) {
  const kind = SRC[i].kind;
  const n = i + 1;
  const urls = urlsAt(i);
  const after = urlsAt(i + 1);
  const target: Pt = [slotX(kind, urls[kind].length), SLOT_Y];
  const urlPath: Pt[] = [[385, 150], [385, 196], [target[0], 196], target];
  return scene(
    23,
    k => {
      let g =
        wires() +
        sources(i) +
        rect(200, 58, 110, 94) +
        text(255, 76, "빌드", "b");
      g += rect(345, 78, 80, 54) + text(385, 109, "배포 생성", "b") + outputs();
      const f = ph(k, 3, 8);
      if (k >= 3) {
        g += rect(215, 104, 80, 12, "panel", 3);
        if (f > 0) g += rect(215, 104, 80 * f, 12, FILL[kind], 3);
      }
      const dot = (p: Pt) => circle(p[0], p[1], 7, FILL[kind]);
      let top = "";
      if (k <= 3)
        top += dot(
          along(
            [
              [170, cy(i)],
              [198, 105],
            ],
            ph(k, 0, 3)
          )
        );
      if (k >= 8 && k <= 11)
        top += dot(
          along(
            [
              [310, 105],
              [343, 105],
            ],
            ph(k, 8, 11)
          )
        );
      if (k >= 12 && k <= 16) {
        const u = ph(k, 12, 16);
        top += dot(
          along(
            [
              [425, 105],
              [510, 102],
            ],
            u
          )
        );
        top += dot(
          along(
            [
              [425, 105],
              [510, 186],
            ],
            u
          )
        );
      }
      if (k >= 12 && k < 22) {
        const [x, y] = along(urlPath, ph(k, 16, 22));
        top += chip(x, y, 46, "URL " + n);
      }
      return frame(g, k >= 22 ? after : urls, top);
    },
    caption
  );
}

const ROW = { from: 122, to: 212 };

/** 같은 브랜치에 push 가 하나 더 오면 브랜치 URL 은 새 배포로 옮겨 가고 커밋 URL 은 각 배포에 남는다. */
function branchUrls(caption: string) {
  const { from, to } = BRANCH;
  const deploy = (y: number, n: number, live: boolean) =>
    rect(270, y - 26, 200, 52, live ? "panel" : "off") +
    (live ? text(282, y - 8, "preview 배포 " + n, "sm b blue", "start") : "");
  return scene(
    24,
    k => {
      const up = ph(k, 14, 21);
      const by = ROW.from + (ROW.to - ROW.from) * up;
      const born = k >= 9;
      let g =
        line(470, ROW.from, 518, ROW.from) +
        (born ? line(470, ROW.to, 518, ROW.to) : "") +
        deploy(ROW.from, from, true) +
        deploy(ROW.to, to, born) +
        arrow(142, by, 266, by, "wire blue");
      g +=
        rect(10, 40, 160, 34, FILL.prev) +
        text(90, 61, "같은 브랜치에 push", "b inv");
      g += chip(560, ROW.from, 84, "커밋 URL " + from);
      if (born) {
        const [x, y] = along(
          [
            [470, ROW.to],
            [560, ROW.to],
          ],
          ph(k, 9, 14)
        );
        g += chip(x, y, 84, "커밋 URL " + to);
      }
      g += chip(100, by, 84, "브랜치 URL", "bluebox");
      if (k <= 8) {
        const [x, y] = along(
          [
            [170, 57],
            [235, 57],
            [235, ROW.to],
            [266, ROW.to],
          ],
          ph(k, 0, 8)
        );
        g += circle(x, y, 7, FILL.prev);
      }
      return g;
    },
    caption
  );
}

const CODE = [
  {
    y: 96,
    label: "정적 페이지",
    w: 84,
    to: [
      [255, 96],
      [585, 112],
    ] as Pt[],
  },
  {
    y: 118,
    label: "ISR 설정",
    w: 66,
    to: [
      [255, 118],
      [585, 134],
    ] as Pt[],
  },
  {
    y: 140,
    label: "Route Handler",
    w: 100,
    to: [
      [255, 140],
      [420, 140],
      [420, 198],
      [585, 198],
    ] as Pt[],
  },
];

/** 빌드가 코드의 종류를 읽어 CDN 과 함수로 나눠 올린다. */
function framework(urls: Urls, caption: string) {
  return scene(
    22,
    k => {
      let g =
        arrow(312, 100, 507, 104) +
        line(312, 140, 420, 140) +
        line(420, 140, 420, 198) +
        arrow(420, 198, 507, 198);
      g += rect(10, 58, 160, 94) + text(90, 76, "프레임워크 코드", "b");
      g += rect(200, 58, 110, 94) + text(255, 76, "빌드", "b") + outputs();
      let top = "";
      CODE.forEach((c, i) => {
        const s = 4 * i;
        const p: Pt =
          k < s + 6
            ? along(
                [
                  [90, c.y],
                  [255, c.y],
                ],
                ph(k, s, s + 4)
              )
            : along(c.to, ph(k, s + 6, s + 13));
        top += chip(p[0], p[1], c.w, c.label);
      });
      return frame(g, urls, top);
    },
    caption
  );
}

export const viz: NetViz = {
  title: "Git push 에서 배포 URL 까지",
  label:
    "push 와 PR 이 빌드와 배포 생성을 거쳐 production 또는 preview 배포가 되고 브랜치 URL 과 커밋 URL 이 붙는 과정",
  W: 680,
  H: 316,
  scenes() {
    return [
      push(
        0,
        "production 브랜치(보통 main)의 push 가 빌드와 배포 생성을 지나 production 칸의 배포 URL 이 됩니다."
      ),
      push(
        1,
        "그 외 브랜치의 push 나 PR 은 같은 길을 지나 새 URL 이 붙은 배포가 되어 preview 칸에 놓입니다."
      ),
      branchUrls(
        "같은 브랜치에 push 가 하나 더 오면 브랜치 URL 은 새 배포로 옮겨 가고 커밋 URL 은 각 배포에 고정된 채 남습니다."
      ),
      framework(
        urlsAt(SRC.length),
        "빌드는 프레임워크 코드를 읽어 정적 페이지는 CDN 으로, ISR 설정은 재생성 캐시가 붙는 CDN 으로, Route Handler 는 함수로 나눠 올립니다."
      ),
    ];
  },
};
