import { arrow, line, rect, text, type NetViz } from "./svg.ts";
import { at, chip, dot, node, scene, seg, type Pt } from "./wswasKit.ts";

const AY = 118;
const BY = 182;
const ROW = [112, 138, 164, 190];

type St = {
  dots?: string;
  ajp?: string;
  apache?: string;
  tomcat?: string;
  web?: string;
  files?: [string, string, string][];
  note?: string;
};

function stage(s: St): string {
  let g =
    arrow(130, AY, 258, AY, s.ajp ?? "wire") + arrow(130, BY, 258, 166, "wire");
  g += line(380, 140, 468, 140, "wire");
  g += s.dots ?? "";
  g += node(20, AY - 22, 110, 44, "Apache httpd", s.apache ?? "box");
  g += node(20, BY - 22, 110, 44, "공격자");
  g += node(260, 90, 120, 100, "Tomcat", s.tomcat ?? "box", "AJP 8009");
  g +=
    rect(470, 70, 190, 150, s.web ?? "soft", 8) +
    text(565, 90, "웹 애플리케이션", "sm mut");
  (s.files ?? []).forEach(
    ([l, c, f], i) => (g += chip([565, ROW[i]], 150, l, c, f))
  );
  return g + (s.note ?? "");
}

const F3: [string, string, string][] = [
  ["WEB-INF", "box", "sm mono"],
  ["META-INF", "box", "sm mono"],
  ["임의 파일", "box", "sm"],
];

function versions(t: number): string {
  const A: Pt = [70, 120];
  const old = at([A, [330, 72]], seg(t, 0, 0.4));
  const back = at([[330, 72], A], seg(t, 0.35, 0.7));
  const hit = at([A, [245, 172]], seg(t, 0.4, 0.7));
  const bounce = at([[245, 172], A], seg(t, 0.7, 0.95));
  const wall = t > 0.7;
  let g = arrow(122, 112, 258, 76, "wire") + arrow(122, 128, 258, 170, "wire");
  g += node(20, 95, 100, 50, "공격자");
  g += node(
    260,
    47,
    140,
    50,
    "Tomcat",
    t > 0.1 && t < 0.7 ? "cmp" : "off",
    "9.0.30 이하"
  );
  g += node(260, 147, 140, 50, "Tomcat", "box", "9.0.31");
  g += text(330, 36, "영향", "sm hot b") + text(330, 214, "수정", "sm b");
  if (t < 0.4) g += dot(old, "act", 7);
  else if (t < 0.7) g += chip(back, 90, "WEB-INF", "bluebox", "sm mono");
  if (t >= 0.4 && t < 0.7) g += dot(hit, "act", 7);
  if (t >= 0.7 && t < 0.95) g += dot(bounce, "hot", 7);
  if (wall) {
    g += chip([540, 160], 130, "address 루프백", "box", "sm mono");
    g += chip([540, 190], 150, "secretRequired true", "box", "sm mono");
  }
  return g;
}

export const viz: NetViz = {
  title: "AJP 커넥터의 Ghostcat 과 바뀐 기본값",
  label:
    "Apache 가 AJP 8009 포트로 Tomcat 에 요청을 넘기고, 공격자가 같은 포트로 WEB-INF 와 META-INF 같은 파일을 읽고 업로드 파일을 JSP 로 실행하는 Ghostcat 과, 9.0.31 이후 address 와 secretRequired 기본값이 바뀌어 예전 설정의 연결이 막히는 과정",
  W: 680,
  H: 240,
  scenes() {
    return [
      scene(
        "Apache 는 요청을 AJP 로 Tomcat 의 8009 포트에 넘깁니다.",
        t => {
          let d = "";
          [0, 1, 2].forEach(i => {
            const p = seg(t, i * 0.25, i * 0.25 + 0.5);
            if (p > 0 && p < 1)
              d += dot(
                at(
                  [
                    [75, AY],
                    [320, AY],
                    [565, 140],
                  ],
                  p
                ),
                "act",
                6
              );
          });
          return stage({ dots: d, ajp: "wire hot", tomcat: "cmp" });
        },
        12
      ),
      scene(
        "공격자는 Apache 를 건너뛰고 8009 포트로 웹 애플리케이션의 파일을 끌어냅니다.",
        t => {
          const go = seg(t, 0, 0.3);
          let d =
            go < 1
              ? dot(
                  at(
                    [
                      [75, BY],
                      [320, 150],
                      [565, 150],
                    ],
                    go
                  )
                )
              : "";
          [0, 1, 2].forEach(i => {
            const p = seg(t, 0.3 + i * 0.14, 0.7 + i * 0.14);
            if (p > 0 && p < 1)
              d += chip(
                at(
                  [
                    [565, ROW[i]],
                    [320, 150],
                    [75, BY],
                  ],
                  p
                ),
                90,
                F3[i][0],
                "bluebox",
                F3[i][2]
              );
          });
          return stage({ dots: d, apache: "off", tomcat: "cmp", files: F3 });
        },
        14
      ),
      scene(
        "업로드한 파일을 JSP 로 실행시키면 원격 코드 실행까지 이어질 수 있습니다.",
        t => {
          const up = seg(t, 0, 0.4);
          const run = seg(t, 0.45, 0.75);
          const stored = up >= 1;
          const hot = t > 0.75;
          const rows: [string, string, string][] = [...F3];
          if (stored) rows.push(["업로드 파일", hot ? "act" : "box", "sm"]);
          let d = "";
          if (up > 0 && up < 1)
            d += chip(
              at(
                [
                  [75, BY],
                  [320, 150],
                  [565, 190],
                ],
                up
              ),
              90,
              "업로드 파일",
              "bluebox",
              "sm"
            );
          if (run > 0 && run < 1)
            d += dot(
              at(
                [
                  [75, BY],
                  [320, 150],
                  [565, 190],
                ],
                run
              )
            );
          return stage({
            dots: d,
            apache: "off",
            tomcat: "cmp",
            web: hot ? "cmp" : "soft",
            files: rows,
            note: hot ? text(565, 234, "JSP 로 실행", "sm hot b") : "",
          });
        },
        14
      ),
      scene(
        "9.0.30 까지는 영향을 받고 9.0.31 부터 address 와 secretRequired 기본값이 바뀝니다.",
        versions,
        12
      ),
      scene(
        "예전 설정은 Apache 연결이 막히고 address 와 secret 을 적으면 Apache 만 통과합니다.",
        t => {
          const old = t < 0.45;
          let d = "";
          let note = "";
          if (old) {
            const p = seg(t, 0, 0.45);
            const x =
              p < 0.5 ? 75 + 170 * (p / 0.5) : 245 - 170 * ((p - 0.5) / 0.5);
            d = dot([x, AY]);
            note = text(320, 212, "시작 안 됨", "sm hot b");
          } else {
            const p = seg(t, 0.5, 1);
            const s = seg(p, 0, 0.45);
            const r = seg(p, 0.6, 1);
            d =
              p < 0.6
                ? chip(
                    at(
                      [
                        [75, AY],
                        [320, AY],
                      ],
                      s
                    ),
                    56,
                    "secret",
                    "bluebox",
                    "sm mono"
                  )
                : dot(
                    at(
                      [
                        [320, AY],
                        [565, 140],
                      ],
                      r
                    )
                  );
            const q = seg(t, 0.5, 1);
            const ax =
              q < 0.5 ? 75 + 170 * (q / 0.5) : 245 - 170 * ((q - 0.5) / 0.5);
            d += dot([ax, BY]);
            note =
              chip([280, 212], 80, "127.0.0.1", "box", "sm mono") +
              chip([362, 212], 56, "secret", "box", "sm mono");
          }
          return stage({
            dots: d,
            ajp: old ? "wire" : "wire hot",
            tomcat: old ? "off" : "cmp",
            note,
          });
        },
        14
      ),
    ];
  },
};
