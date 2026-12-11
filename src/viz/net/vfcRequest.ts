import { arrow, circle, path, rect, text, type NetViz } from "./svg.ts";
import { along, chip, ph, scene, type Pt } from "./vfcKit.ts";

const TOP: Pt[] = [
  [475, 70],
  [475, 50],
  [46, 50],
  [46, 78],
];
const BACK: Pt[] = [
  [150, 246],
  [46, 246],
  [46, 134],
];
const BAR = 110;

type St = {
  label: string;
  req?: Pt;
  res?: Pt;
  tag?: [number, string];
  hit?: boolean;
  bar?: number;
  mw?: boolean;
  check?: number;
  rule?: boolean;
  direct?: boolean;
};

const dotReq = (p: Pt) => circle(p[0], p[1], 6, "bluebox");
const dotRes = (p: Pt) => circle(p[0], p[1], 6, "box");

function draw(s: St): string {
  let g =
    path("M475 70V50H46V78", "wire faint") +
    path("M150 246H46V134", "wire faint") +
    (s.direct
      ? arrow(86, 106, 398, 106)
      : arrow(86, 106, 133, 106) + arrow(305, 106, 398, 106)) +
    (s.direct ? "" : arrow(235, 142, 235, 194));
  g +=
    rect(6, 78, 80, 56) +
    text(46, 98, "요청", "b") +
    text(46, 118, s.label, "sm mut");
  if (!s.direct)
    g +=
      rect(135, 70, 170, 72, s.mw ? "cmp" : "box") +
      text(220, 90, "Routing Middleware", "b");
  g +=
    rect(400, 70, 150, 72, s.hit ? "cmp" : "box") +
    text(475, 90, "CDN", "b") +
    text(475, 108, "정적 페이지, 재생성 캐시", "sm mut");
  if (s.rule) g += chip(475, 128, 112, "vercel.json 규칙");
  g += rect(130, 196, 420, 80) + text(450, 213, "Vercel Functions", "b");
  g +=
    rect(150, 222, 380, 48, "panel") +
    text(160, 235, "인스턴스", "sm mut", "start");
  g += rect(160, 244, BAR, 12, "panel", 3);
  if (s.bar) g += rect(160, 244, BAR * s.bar, 12, "bluebox", 3);
  if (s.check !== undefined) {
    g += chip(220, 112, 112, "세션 토큰 검증");
    g += rect(164, 126, 112, 6, "panel", 2);
    if (s.check > 0) g += rect(164, 126, 112 * s.check, 6, "bluebox", 2);
  }
  if (s.tag) g += text(s.tag[0], 160, s.tag[1], "sm b", "end");
  if (s.req) g += dotReq(s.req);
  if (s.res) g += dotRes(s.res);
  g +=
    circle(190, 298, 6, "bluebox") +
    text(202, 302, "요청", "sm mut", "start") +
    circle(280, 298, 6, "box") +
    text(292, 302, "응답", "sm mut", "start");
  return g;
}

const IN: Pt[] = [
  [86, 106],
  [133, 106],
];

/** 정적 규칙은 CDN 의 vercel.json 에서 처리되어 요청이 CDN 에서 돌아온다. */
function staticRule() {
  return scene(
    20,
    k => {
      const s: St = { label: "/old-page", direct: true, rule: true };
      if (k <= 8)
        s.req = along(
          [
            [86, 106],
            [398, 106],
          ],
          ph(k, 0, 8)
        );
      if (k >= 9) {
        s.hit = true;
        s.tag = [500, "리다이렉트"];
      }
      if (k >= 11) s.res = along(TOP, ph(k, 11, 19));
      return draw(s);
    },
    "/old-page 요청이 CDN 의 vercel.json 규칙에서 리다이렉트로 처리되어 그대로 돌아옵니다."
  );
}

/** 정적 규칙으로 못 쓰는 검증은 미들웨어 코드가 맡는다. */
function sessionCheck() {
  return scene(
    22,
    k => {
      const s: St = { label: "/dashboard" };
      if (k <= 4) s.req = along(IN, ph(k, 0, 4));
      if (k >= 5 && k < 14) {
        s.mw = true;
        s.check = ph(k, 5, 13);
        s.req = [133, 106];
      }
      if (k >= 14)
        s.req = along(
          [
            [133, 106],
            [398, 106],
          ],
          ph(k, 14, 21)
        );
      return draw(s);
    },
    "세션 토큰 검증처럼 코드가 필요한 일은 미들웨어에서 끝낸 뒤 요청이 다음으로 넘어갑니다."
  );
}

function staticHit() {
  return scene(
    22,
    k => {
      const s: St = { label: "/new-page" };
      if (k <= 4) s.req = along(IN, ph(k, 0, 4));
      if (k >= 6 && k <= 10)
        s.req = along(
          [
            [305, 106],
            [398, 106],
          ],
          ph(k, 6, 10)
        );
      if (k >= 10) {
        s.hit = true;
        s.tag = [500, "적중"];
      }
      if (k >= 12) s.res = along(TOP, ph(k, 12, 21));
      return draw(s);
    },
    "matcher 를 지정하지 않으면 정적 페이지 요청도 미들웨어를 지나 CDN 캐시에서 응답받습니다."
  );
}

function dynamic() {
  return scene(
    25,
    k => {
      const s: St = { label: "/api/hello" };
      if (k <= 4) s.req = along(IN, ph(k, 0, 4));
      if (k >= 6 && k <= 10)
        s.req = along(
          [
            [235, 142],
            [235, 222],
          ],
          ph(k, 6, 10)
        );
      if (k >= 10) s.bar = ph(k, 10, 14);
      if (k >= 14) s.res = along(BACK, ph(k, 14, 24));
      return draw(s);
    },
    "동적 요청은 아래 Vercel Functions 의 인스턴스로 내려가 처리된 뒤 응답이 나갑니다."
  );
}

export const viz: NetViz = {
  title: "요청이 배포된 앱에 닿는 길",
  label:
    "vercel.json 규칙은 CDN 에서 리다이렉트하고 세션 토큰 검증은 Routing Middleware 에서 하며 정적 요청은 CDN 캐시에서 응답받고 동적 요청은 Vercel Functions 로 내려가는 과정",
  W: 680,
  H: 312,
  scenes() {
    return [staticRule(), sessionCheck(), staticHit(), dynamic()];
  },
};
