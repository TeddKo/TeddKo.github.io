import { arrow, rect, text, type NetViz } from "./svg.ts";
import { at, dot, node, scene, seg } from "./wswasKit.ts";

const Y = 110;
const X = { browser: 65, web: 240, was: 410, db: 575 };

function classic(dots: string, ajp = false, lit = ""): string {
  let g = "";
  [
    [170, 140, "DMZ", X.web],
    [340, 140, "내부망", X.was],
    [515, 120, "DB 망", X.db],
  ].forEach(([x, w, l, cx]) => {
    g +=
      rect(+x, Y - 58, +w, 116, "soft", 8) +
      text(+cx, Y + 74, String(l), "sm mut");
  });
  g +=
    arrow(112, Y, 183, Y) +
    arrow(297, Y, 353, Y, ajp ? "wire hot" : "wire") +
    arrow(467, Y, 528, Y);
  g += dots;
  g +=
    node(20, Y - 25, 90, 50, "브라우저") +
    node(
      185,
      Y - 25,
      110,
      50,
      "웹 서버",
      lit === "web" ? "cmp" : "box",
      "Apache httpd"
    );
  g +=
    node(
      355,
      Y - 25,
      110,
      50,
      "WAS",
      lit === "was" ? "cmp" : "box",
      "Tomcat · JEUS"
    ) + node(530, Y - 25, 90, 50, "DB");
  return g;
}

const apps = [60, 120, 180];

function modern(dots: string, lit = -1): string {
  const cy = 120;
  let g = arrow(102, cy - 8, 188, 58) + arrow(102, cy + 8, 168, 168);
  apps.forEach(y => (g += arrow(312, 173, 378, y + 23, "wire faint")));
  apps.forEach(
    (y, i) => (g += arrow(512, y + 23, 568, 128 + i * 15, "wire faint"))
  );
  g += dots;
  g += node(20, cy - 25, 80, 50, "브라우저");
  g += node(190, 30, 100, 46, "CDN", "box", "정적 자산");
  g += node(
    170,
    150,
    140,
    46,
    "LB / 게이트웨이",
    "box",
    "TLS · 인증 · rate limit"
  );
  apps.forEach(
    (y, i) =>
      (g += node(
        380,
        y,
        130,
        46,
        "앱 서버 " + (i + 1),
        i === lit ? "cmp" : "box",
        "컨테이너 · HTTP 내장"
      ))
  );
  g += node(570, cy - 2, 80, 50, "DB");
  return g;
}

export const viz: NetViz = {
  title: "전통적인 3티어와 클라우드 네이티브 구성",
  label:
    "요청이 DMZ 의 웹 서버, 내부망의 WAS, DB 망의 DB 를 건너는 전통적인 구성과, 정적 자산은 CDN 이 내주고 동적 요청은 LB 나 게이트웨이를 거쳐 여러 대의 앱 서버로 가는 클라우드 네이티브 구성",
  W: 680,
  H: 240,
  scenes() {
    return [
      scene(
        "요청이 DMZ 의 웹 서버에서 내부망 WAS 를 거쳐 DB 망의 DB 까지 층을 건넙니다.",
        t => {
          const p = at(
            [
              [65, Y],
              [575, Y],
              [65, Y],
            ],
            t
          );
          return classic(dot(p));
        },
        16
      ),
      scene(
        "정적 요청은 웹 서버에서 끝나고 동적 요청만 AJP 로 WAS 에 넘어갑니다.",
        t => {
          const s = seg(t, 0, 0.45);
          const d = seg(t, 0.5, 1);
          let g = classic(
            (s > 0 && s < 1
              ? dot(
                  at(
                    [
                      [65, Y],
                      [183, Y],
                      [65, Y],
                    ],
                    s
                  ),
                  "bluebox"
                )
              : "") +
              (d > 0
                ? dot(
                    at(
                      [
                        [65, Y],
                        [353, Y],
                        [65, Y],
                      ],
                      d
                    )
                  )
                : ""),
            d > 0,
            s > 0.35 && s < 0.7 ? "web" : d > 0.35 && d < 0.7 ? "was" : ""
          );
          g +=
            text(325, Y - 34, "AJP", "sm hot b") +
            text(325, 214, "mod_jk · mod_proxy_ajp", "sm mono mut");
          return g;
        },
        16
      ),
      scene("정적 자산은 CDN 이 브라우저와 가까운 곳에서 바로 내줍니다.", t =>
        modern(
          dot(
            at(
              [
                [60, 120],
                [240, 53],
                [60, 120],
              ],
              t
            ),
            "bluebox"
          )
        )
      ),
      scene(
        "LB 나 게이트웨이를 지난 요청이 앱 서버 한 대에 들어가 DB 까지 갑니다.",
        t => {
          const p = at(
            [
              [60, 120],
              [240, 173],
              [445, 143],
              [610, 143],
              [445, 143],
              [240, 173],
              [60, 120],
            ],
            t
          );
          return modern(dot(p), seg(t, 0.3, 0.45) > 0 && t < 0.7 ? 1 : -1);
        },
        18
      ),
    ];
  },
};
