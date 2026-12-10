import { arrow, rect, text } from "./svg.ts";
import { along, chip, frames, node, pt, seg, V } from "./skKit.ts";

const spring = frames(
  10,
  p => {
    const c = along(
      [
        [150, 138],
        [515, 138],
      ],
      seg(p, 0.3, 0.8)
    );
    const done = p >= 0.85;
    return (
      rect(24, 30, 632, 200, "soft", 8) +
      text(36, 48, "컨테이너", "sm mut", "start") +
      node(60, 96, 170, 64, "UserService", p > 0.05 ? "box" : "off") +
      node(
        410,
        96,
        210,
        64,
        "UserController",
        p > 0.15 ? (done ? "cmp" : "box") : "off",
        ""
      ) +
      rect(430, 128, 170, 24, done ? "bluebox" : "soft", 6) +
      text(
        515,
        144,
        done ? "UserService" : "생성자",
        "sm b" + (done ? " inv" : " mut")
      ) +
      (p >= 0.3 && !done ? chip(c, "", "bluebox") : "") +
      text(340, 205, "생성자 1개 · @Autowired 없음", "sm mut")
    );
  },
  "컨테이너가 빈을 만들고, 생성자가 하나뿐이면 @Autowired 없이 UserService 를 생성자에 주입합니다."
);

const koin = frames(
  12,
  p => {
    const a = seg(p, 0, 0.4);
    const inst = a >= 1;
    const q = seg(p, 0.5, 0.75);
    const r = seg(p, 0.75, 1);
    let g =
      node(30, 150, 150, 44, "내장 DI 없음", "off") +
      node(30, 60, 110, 40, "Koin") +
      rect(230, 40, 420, 180, "panel", 8) +
      text(246, 62, "Ktor 3.0 애플리케이션", "h", "start") +
      rect(250, 90, 150, 50, inst ? "cmp" : "soft", 6) +
      text(325, 120, "install(Koin)", "sm b" + (inst ? " hot" : " mut")) +
      node(470, 90, 150, 50, "핸들러") +
      text(545, 175, "call.get<UserService>()", "sm mut");
    if (!inst && a > 0) g += chip(pt([140, 80], [325, 115], a), "", "act");
    if (q > 0 && r === 0) g += chip(pt([470, 108], [400, 108], q), "", "act");
    if (r > 0) g += chip(pt([400, 122], [470, 122], r), "", "bluebox");
    return g;
  },
  "Ktor 3.0 에는 내장 DI 가 없어 Koin 같은 외부 라이브러리를 플러그인으로 설치하고, 핸들러가 call.get 으로 꺼냅니다."
);

const mismatch = frames(
  14,
  p => {
    const a = along(
      [
        [194, 85],
        [430, 135],
        [300, 110],
      ],
      seg(p, 0, 0.45)
    );
    const b = along(
      [
        [194, 185],
        [430, 135],
      ],
      seg(p, 0.55, 1)
    );
    const hit = p >= 0.2 && p < 0.55;
    const ok = p >= 1;
    const sh = hit ? (Math.round(p * 28) % 2 ? 4 : -4) : 0;
    return (
      node(24, 50, 170, 70, "koin-ktor", "box", "4.0.x · Ktor 2.3 대상") +
      node(24, 150, 170, 70, "koin-ktor3", "box", "4.1.0 베타") +
      node(440 + sh, 95, 200, 80, "Ktor 3.0", hit || ok ? "cmp" : "box") +
      (hit ? text(540, 200, "NoClassDefFoundError", "b hot") : "") +
      (ok ? text(540, 200, "Ktor 3 대응", "b blue") : "") +
      (p < 0.55 ? chip(a, "", "act") : chip(b, "", "bluebox"))
    );
  },
  "Koin 안정판 4.0.x 의 koin-ktor 는 Ktor 3.0 에서 오류가 나고, 4.1.0 베타의 koin-ktor3 가 Ktor 3 에 대응합니다."
);

const manual = frames(
  10,
  p => {
    const born = seg(p, 0, 0.25);
    const c = along(
      [
        [210, 148],
        [430, 148],
      ],
      seg(p, 0.3, 0.85)
    );
    return (
      rect(24, 30, 632, 200, "soft", 8) +
      text(36, 48, "Application.module()", "sm mut", "start") +
      node(60, 100, 150, 64, "서비스 생성", born >= 1 ? "cmp" : "box") +
      node(430, 100, 190, 64, "라우팅 함수", p >= 0.9 ? "cmp" : "box") +
      arrow(210, 148, 429, 148) +
      (born > 0 && p < 0.3
        ? chip([150, 148], "", "bluebox", 3 + 5 * born)
        : "") +
      (p >= 0.3 && p < 0.9 ? chip(c, "service", "bluebox") : "") +
      (p >= 0.9 ? chip([525, 148], "service", "bluebox") : "")
    );
  },
  "직접 연결하면 서비스를 라우팅 함수에 인자로 넘기고, 연결 코드는 Application.module() 안에 남습니다."
);

export const viz = V(
  "Ktor 3.0 은 내장 DI 가 없어 Koin 같은 외부 라이브러리를 쓰고, 버전 조합을 확인해야 한다",
  "Spring 컨테이너의 생성자 주입과 Ktor 3.0 의 Koin 플러그인, koin-ktor 4.0.x 와 koin-ktor3 4.1.0 베타의 호환 문제, 직접 연결",
  250,
  [spring, koin, mismatch, manual]
);
