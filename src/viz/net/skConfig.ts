import { arrow, circle, rect, text } from "./svg.ts";
import {
  along,
  chip,
  frames,
  node,
  pill,
  pt,
  seg,
  V,
  type P,
} from "./skKit.ts";

const N = 8;
const lane = 125;

const classpath = (hot: boolean) =>
  node(20, 60, 150, 90, "클래스패스", hot ? "cmp" : "box", "HSQLDB jar");
const bar = (f: number) =>
  rect(520, 134, 130, 8, "panel", 3) +
  (f > 0.02 ? rect(520, 134, 130 * f, 8, "bluebox", 3) : "");

const autoConfig = frames(
  N,
  p => {
    const d = along(
      [
        [95, lane],
        [340, lane],
        [585, lane],
      ],
      p
    );
    const f = seg(d[0], 520, 585);
    return (
      classpath(false) +
      arrow(170, lane, 264, lane) +
      node(265, 60, 150, 90, "auto-configuration", d[0] > 330 ? "cmp" : "box") +
      arrow(415, lane, 509, lane) +
      node(510, 60, 150, 90, "인메모리 DB", f >= 1 ? "cmp" : "box") +
      bar(f) +
      text(340, 190, "DataSource 빈 없음", "sm mut") +
      chip(d, "", d[0] < 340 ? "act" : "bluebox")
    );
  },
  "클래스패스에 HSQLDB 가 있고 DataSource 빈이 없으면 auto-configuration 이 인메모리 DB 를 구성합니다."
);

const override = frames(
  N,
  p => {
    const c = along(
      [
        [415, 212],
        [585, 212],
      ],
      seg(p, 0, 0.8)
    );
    const gone = p >= 0.85;
    return (
      classpath(false) +
      arrow(170, lane, 264, lane) +
      node(265, 60, 150, 90, "auto-configuration", "box") +
      node(278, 98, 124, 40, "기본 임베디드 DB", gone ? "off" : "cmp") +
      arrow(415, lane, 509, lane) +
      node(510, 60, 150, 90, "인메모리 DB", gone ? "off" : "cmp") +
      bar(gone ? 0 : 1) +
      node(265, 190, 150, 44, "DataSource 빈", gone ? "cmp" : "box") +
      chip(c, "", "bluebox")
    );
  },
  "직접 DataSource 빈을 정의하면 기본 임베디드 DB 지원이 물러납니다."
);

const BX = [40, 265, 490];
const exclude = frames(
  10,
  p => {
    const drop = seg(p, 0, 0.4);
    const d: P = along(
      [
        [60, 200],
        [640, 200],
      ],
      seg(p, 0.45, 1)
    );
    let g = "";
    BX.forEach((x, i) => {
      const off = i === 1 && drop >= 1;
      g += node(
        x,
        50,
        150,
        60,
        "자동 구성 " + (i + 1),
        off ? "off" : "box",
        off ? "exclude" : ""
      );
      const reached = p > 0.45 && d[0] >= x + 75 - 8;
      g += circle(
        x + 75,
        200,
        10,
        reached ? (i === 1 ? "off" : "bluebox") : "panel"
      );
      if (reached) g += text(x + 75, 228, i === 1 ? "제외" : "적용", "sm mut");
    });
    g += text(20, 168, "--debug 조건 리포트", "h", "start");
    if (drop < 1)
      g += pill(pt([340, 12], [340, 40], drop), 70, "exclude", "act");
    else g += pill([340, 40], 70, "exclude", "act");
    if (p > 0.45) g += chip(d, "", "act");
    return g;
  },
  "exclude 로 끈 자동 구성은 빠지고, --debug 조건 리포트는 어떤 자동 구성이 적용되었는지 알려 줍니다."
);

const kotlin = frames(
  10,
  p => {
    const open = p >= 0.7;
    const touch = p >= 0.3 && p < 0.4;
    const pos: P =
      p < 0.3
        ? along(
            [
              [600, 125],
              [248, 125],
            ],
            seg(p, 0, 0.3)
          )
        : p < 0.4
          ? pt([248, 125], [340, 125], seg(p, 0.3, 0.4))
          : p < 0.7
            ? [340, 125]
            : along(
                [
                  [340, 125],
                  [140, 125],
                ],
                seg(p, 0.7, 1)
              );
    const pl = along(
      [
        [500, 40],
        [140, 40],
        [140, 56],
      ],
      seg(p, 0.4, 0.7)
    );
    return (
      node(40, 70, 200, 120, "Kotlin 클래스", open || touch ? "cmp" : "box") +
      text(
        140,
        170,
        open ? "open" : "final",
        "b" + (open || touch ? " hot" : "")
      ) +
      (p > 0.4 ? pill(pl, 110, "kotlin-spring") : "") +
      chip(pos, "프록시") +
      (p >= 0.3 && p < 0.7 ? text(262, 108, "✕", "b hot") : "")
    );
  },
  "Kotlin 클래스는 기본이 final 이라 프록시가 막히고, kotlin-spring 플러그인이 클래스를 열어 줍니다."
);

const ktor = frames(
  12,
  p => {
    const slots = [0, 1].map(i => seg(p, i * 0.5, i * 0.5 + 0.45));
    const names = ["직렬화", "압축", "헤더", "쿠키"];
    const src: P[] = names.map((_, i) => [85, 60 + i * 48]);
    const dst: P[] = [
      [385, 135],
      [460, 135],
    ];
    const pick = [0, 3];
    let g = node(330, 60, 320, 150, "Ktor 서버", "box");
    [0, 1, 2, 3].forEach(
      i => (g += rect(350 + i * 75, 110, 65, 50, "soft", 6))
    );
    names.forEach(
      (n, i) => (g += pill(src[i], 90, n, pick.includes(i) ? "cmp" : "box"))
    );
    g += text(235, 34, "install()", "sm b hot");
    pick.forEach((k, j) => {
      const t = slots[j];
      if (t > 0) g += pill(pt(src[k], dst[j], t), 62, names[k], "bluebox");
    });
    const cnt = slots.filter(t => t >= 1).length;
    g += text(
      490,
      232,
      cnt ? "설치 " + cnt : "기본 플러그인 0",
      "b" + (cnt ? " hot" : " mut")
    );
    return g;
  },
  "Ktor 는 기본 플러그인이 하나도 없어 필요한 기능만 install() 로 서버에 설치합니다."
);

export const viz = V(
  "Spring Boot 는 클래스패스를 보고 구성하고, Ktor 는 install() 한 것만 구성한다",
  "Spring Boot auto-configuration 이 클래스패스로 구성하고 직접 정의한 빈에 물러나는 과정, kotlin-spring 이 final 클래스를 여는 과정, Ktor 의 install() 구성",
  250,
  [autoConfig, override, exclude, kotlin, ktor]
);
