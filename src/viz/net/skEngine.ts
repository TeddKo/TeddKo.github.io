import { circle, text } from "./svg.ts";
import { along, chip, frames, node, pt, seg, V } from "./skKit.ts";

const NX = [140, 264, 388, 512];
const NW = 108;
const CX = NX.map(x => x + NW / 2);
const NAMES = ["Netty", "Jetty", "Tomcat", "CIO"];

type Stream = { cls: string; label: string; n: number };

/** 칩이 엔진 칸으로 올라가 받아들여지면 안에 들어가고, 지원하지 않으면 튕겨 내려온다. */
const rise = (streams: Stream[], ok: boolean[], caption: string) => {
  const chips = streams.flatMap(s => Array.from({ length: s.n }, () => s.cls));
  const K = chips.length;
  return frames(
    16,
    p => {
      const t = (k: number) => seg(p, 0.05 + k * 0.08, 0.55 + k * 0.08);
      const hot = NAMES.map((_, i) => ok[i] && t(0) > 0.9);
      let g = NAMES.map((n, i) =>
        node(NX[i], 40, NW, 60, n, hot[i] ? "cmp" : "box")
      ).join("");
      streams.forEach((s, j) => {
        g +=
          circle(26, 214 + j * 22, 6, s.cls) +
          text(40, 218 + j * 22, s.label, "sm b", "start");
      });
      CX.forEach((cx, i) => {
        if (!ok[i] && t(0) > 0.45) g += text(cx, 132, "✕", "b hot");
        chips.forEach((cls, k) => {
          const x = cx + (k - (K - 1) / 2) * 24;
          const c = ok[i]
            ? pt([x, 236], [x, 90], t(k))
            : along(
                [
                  [x, 236],
                  [x, 150],
                  [x, 236],
                ],
                t(k)
              );
          g += chip(c, "", !ok[i] && t(k) > 0.5 ? "off" : cls, 7);
        });
      });
      return g;
    },
    caption
  );
};

const h2 = rise(
  [{ cls: "bluebox", label: "HTTP/2 스트림", n: 3 }],
  [true, true, true, false],
  "Netty, Jetty, Tomcat 은 HTTP/2 를 지원하고 CIO 는 지원하지 않습니다."
);

const jvm = rise(
  [{ cls: "act", label: "JVM 앱", n: 3 }],
  [true, true, true, true],
  "JVM 에서는 네 엔진을 모두 쓸 수 있습니다."
);

const native = rise(
  [
    { cls: "act", label: "Kotlin/Native", n: 1 },
    { cls: "bluebox", label: "GraalVM", n: 1 },
  ],
  [false, false, false, true],
  "Kotlin/Native 와 GraalVM 에서는 CIO 만 쓸 수 있고, 앞의 셋은 JVM 전용입니다."
);

const servlet = frames(
  10,
  p => {
    const c = along(
      [
        [250, 148],
        [440, 148],
      ],
      seg(p, 0.1, 0.8)
    );
    return (
      node(20, 100, 230, 64, "ServletApplicationEngine") +
      node(440, 100, 210, 64, "서블릿 컨테이너", p >= 0.85 ? "cmp" : "box") +
      (p < 0.85 ? chip(c, "WAR", "act", 9) : chip([545, 148], "WAR", "act", 9))
    );
  },
  "WAR 가 ServletApplicationEngine 에서 서블릿 컨테이너로 배포됩니다."
);

export const viz = V(
  "Ktor 는 엔진을 고르고, 엔진마다 HTTP/2 와 플랫폼 지원이 다르다",
  "Ktor 의 Netty, Jetty, Tomcat, CIO 엔진별 HTTP/2 와 JVM, Kotlin/Native, GraalVM 지원 차이와 ServletApplicationEngine 의 WAR 배포",
  270,
  [h2, jvm, native, servlet]
);
