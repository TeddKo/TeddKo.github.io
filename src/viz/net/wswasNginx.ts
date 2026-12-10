import { arrow, rect, text, type NetViz } from "./svg.ts";
import { at, chip, dot, node, scene, seg } from "./wswasKit.ts";

const Y = 110;
const APPS = [111, 167];

function flow(
  dots: string,
  o: { lamp?: string; on?: boolean; kept?: boolean; hit?: boolean[] } = {}
): string {
  let g = arrow(122, Y, 228, Y, "wire hot");
  g +=
    arrow(352, 95, 478, 47, "wire faint") +
    arrow(352, Y, 478, 111, "wire faint") +
    arrow(352, 125, 478, 167, "wire faint");
  g += dots;
  g += node(
    20,
    Y - 25,
    100,
    50,
    "클라이언트",
    o.kept ? "cmp" : "box",
    o.kept ? "logo.png · 7d" : "api.example.com"
  );
  g += node(230, 60, 120, 100, "Nginx", "cmp", "443 ssl");
  g += node(480, 25, 170, 44, "/var/www", "box", "/static/ · 7d");
  g += text(565, 86, "upstream app", "sm mut");
  APPS.forEach(
    (y, i) =>
      (g += node(
        480,
        y - 19,
        170,
        38,
        i ? "10.0.1.12:8080" : "10.0.1.11:8080",
        o.hit?.[i] ? "cmp" : "box"
      ))
  );
  if (o.lamp)
    g += chip([290, 188], 84, o.lamp, o.on ? "act" : "box", "sm mono");
  return g;
}

const HY = 145;

function host(t: number, fixed: boolean): string {
  const x = 70 + 500 * seg(t, 0, 1);
  const past = x > 290;
  const rows: [string, number, number][] = [
    ["Host: " + (fixed || !past ? "api.example.com" : "app"), 160, 96],
  ];
  if (fixed && past)
    rows.push(
      ["X-Real-IP", 90, 74],
      ["X-Forwarded-For", 120, 52],
      ["X-Forwarded-Proto", 130, 30]
    );
  let g =
    arrow(122, HY, 248, HY, "wire hot") + arrow(372, HY, 498, HY, "wire hot");
  g += t < 0.97 ? dot([x, HY], past ? "box" : "act") : "";
  g += node(20, HY - 25, 100, 50, "클라이언트", "box", "api.example.com");
  g += node(250, HY - 25, 120, 50, "Nginx", "cmp");
  const bad = !fixed && t > 0.9;
  g += node(
    500,
    HY - 25,
    140,
    50,
    "앱 서버",
    bad ? "off" : fixed && t > 0.9 ? "cmp" : "box"
  );
  rows.forEach(
    ([l, w, y]) =>
      (g += chip([Math.min(x, 570), y], w, l, "bluebox", "sm mono"))
  );
  if (bad) g += text(570, HY + 48, "리다이렉트 URL 어긋남", "sm hot b");
  if (fixed && t > 0.9) g += text(570, HY + 48, "도메인 · IP · 스킴", "sm b");
  return g;
}

export const viz: NetViz = {
  title: "Nginx 리버스 프록시가 요청을 나누고 헤더를 채우는 과정",
  label:
    "Nginx 가 443 에서 TLS 를 끝내고 /static/ 은 /var/www 에서 직접 내주고 나머지는 upstream app 의 두 서버로 넘기며, Host 기본값이 업스트림 이름으로 바뀌어 리다이렉트가 어긋나는 것과 proxy_set_header 로 Host 와 X-Forwarded 헤더를 채우는 과정",
  W: 680,
  H: 240,
  scenes() {
    return [
      scene("Nginx 가 443 에서 TLS 를 끝내고 평문 요청을 뒤로 넘깁니다.", t => {
        const a = seg(t, 0, 0.4);
        const b = seg(t, 0.6, 1);
        const d =
          t < 0.5
            ? chip(
                at(
                  [
                    [70, Y],
                    [290, Y],
                  ],
                  a
                ),
                56,
                "https",
                "bluebox",
                "sm mono"
              )
            : chip(
                at(
                  [
                    [290, Y],
                    [565, 111],
                  ],
                  b
                ),
                52,
                "http",
                "box",
                "sm mono"
              );
        return flow(d, { lamp: "TLS 종료", on: t > 0.35 });
      }),
      scene(
        "location /static/ 요청은 디스크에서 바로 내주고 응답에 7일 캐시 헤더를 붙입니다.",
        t => {
          const a = seg(t, 0, 0.4);
          const b = seg(t, 0.5, 0.9);
          const d =
            t < 0.45
              ? chip(
                  at(
                    [
                      [70, Y],
                      [290, Y],
                      [565, 47],
                    ],
                    a
                  ),
                  74,
                  "/static/",
                  "bluebox",
                  "sm mono"
                )
              : t < 0.92
                ? chip(
                    at(
                      [
                        [565, 47],
                        [290, Y],
                        [175, Y],
                      ],
                      b
                    ),
                    96,
                    "logo.png · 7d",
                    "box",
                    "sm mono"
                  )
                : "";
          return flow(d, { kept: t > 0.92 });
        }
      ),
      scene(
        "나머지 요청은 proxy_pass 로 upstream app 의 두 서버에 나뉩니다.",
        t => {
          let d = "";
          const hit = [false, false];
          [0, 1, 0].forEach((s, i) => {
            const p = seg(t, i * 0.28, i * 0.28 + 0.44);
            if (p > 0 && p < 1)
              d += dot(
                at(
                  [
                    [70, Y],
                    [290, Y],
                    [565, APPS[s]],
                  ],
                  p
                )
              );
            if (p > 0.85) hit[s] = true;
          });
          return flow(d, { lamp: "HTTP/1.1", on: true, hit });
        },
        12
      ),
      scene(
        "기본값 Host $proxy_host 라서 앱 서버는 업스트림 이름 app 만 봅니다.",
        t => host(t, false),
        12
      ),
      scene(
        "proxy_set_header 로 Host 와 X-Forwarded 헤더를 채우면 앱이 원래 도메인과 클라이언트를 압니다.",
        t => host(t, true),
        12
      ),
    ];
  },
};
