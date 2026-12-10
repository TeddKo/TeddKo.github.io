import { along, anim, at, chip, hd, ph } from "./dbmsKit.ts";
import { line, rect, text, type NetViz, type Scene } from "./svg.ts";

type Mode = "rr" | "rc" | "pgrr" | "lock";

const iso = (mode: Mode, title: string) => (t: number) => {
  const flip = t >= 0.38;
  const flash = t >= 0.38 && t < 0.46;
  const val = 10;
  let g =
    hd(title) +
    text(16, 64, "트랜잭션 A", "b", "start") +
    line(110, 60, 640, 60, "wire faint") +
    text(16, 226, "트랜잭션 B", "b", "start") +
    line(110, 222, 640, 222, "wire faint") +
    rect(300, 112, 80, 56, flash ? "act" : "cmp", 6) +
    text(340, 130, "행 값", flash ? "sm inv" : "sm mut") +
    text(340, 156, flip ? 20 : 10, flash ? "h inv" : "h");
  if (t > 0.02) {
    const p = along(
      [
        [340, 140],
        [190, 60],
      ],
      ph(t, 0.02, 0.2)
    );
    g += chip(p[0], p[1], 34, String(val), "bluebox");
  }
  if (t >= 0.2) g += text(190, 40, "SELECT", "sm mut");
  if (mode !== "rc" && t >= 0.2) g += chip(190, 94, 84, "스냅샷 " + val, "off");
  const bx =
    t < 0.24
      ? 250
      : t < 0.4
        ? at(t, 0.24, 0.38, 250, 340)
        : at(t, 0.4, 0.48, 340, 250);
  const by =
    t < 0.24
      ? 222
      : t < 0.4
        ? at(t, 0.24, 0.38, 222, 186)
        : at(t, 0.4, 0.48, 186, 222);
  g +=
    t >= 0.48
      ? chip(250, 222, 90, "COMMIT", "cmp")
      : chip(bx, by, 90, "UPDATE 20", "act");
  if (mode === "rr" && t >= 0.55) {
    const p = along(
      [
        [228, 94],
        [540, 94],
        [540, 60],
      ],
      ph(t, 0.55, 0.9)
    );
    g += chip(p[0], p[1], 34, "10", "bluebox");
    if (t >= 0.9)
      g +=
        text(540, 40, "SELECT", "sm mut") +
        text(540, 100, "스냅샷 유지", "sm hot");
  }
  if (mode === "rc" && t >= 0.55) {
    const p = along(
      [
        [380, 140],
        [540, 60],
      ],
      ph(t, 0.55, 0.9)
    );
    g += chip(p[0], p[1], 34, "20", "bluebox");
    if (t >= 0.9)
      g +=
        text(540, 40, "SELECT", "sm mut") +
        text(540, 98, "새 스냅샷", "sm hot") +
        text(540, 114, "PostgreSQL 문장마다", "sm mut") +
        text(540, 128, "Oracle 쿼리마다", "sm mut");
  }
  if (mode === "lock" && t >= 0.55) {
    const p = along(
      [
        [228, 94],
        [490, 94],
        [490, 60],
      ],
      ph(t, 0.55, 0.82)
    );
    g += chip(p[0], p[1], 34, "10", "bluebox");
    if (t >= 0.62) {
      const q = along(
        [
          [380, 140],
          [590, 60],
        ],
        ph(t, 0.62, 0.9)
      );
      g += chip(q[0], q[1], 34, "20", "act");
    }
    if (t >= 0.9)
      g +=
        text(490, 40, "SELECT", "sm mut") +
        text(590, 40, "FOR UPDATE", "sm mut") +
        text(540, 100, "10 ≠ 20", "b hot");
  }
  if (mode === "pgrr") {
    if (t >= 0.5 && t < 0.52) g += chip(540, 60, 70, "UPDATE", "act");
    if (t >= 0.52 && t < 0.72) {
      const f = t < 0.64 ? ph(t, 0.52, 0.64) : 1 - ph(t, 0.64, 0.72);
      const p = along(
        [
          [540, 60],
          [430, 130],
        ],
        f
      );
      g += chip(p[0], p[1], 70, "UPDATE", "act");
    }
    if (t >= 0.72)
      g += chip(480, 186, 200, "could not serialize access", "act");
    if (t >= 0.78) {
      const p = along(
        [
          [390, 140],
          [600, 60],
        ],
        ph(t, 0.78, 0.92)
      );
      g += chip(p[0], p[1], 34, "20", "bluebox");
      if (t >= 0.92) g += text(600, 40, "재시도 SELECT", "sm mut");
    }
  }
  return g + text(660, 272, "값은 예시", "sm mut", "end");
};

export const viz: NetViz = {
  title: "기본 격리 수준에 따라 같은 읽기가 다른 값을 돌려준다",
  label:
    "InnoDB 는 REPEATABLE READ 로 첫 스냅샷 값을 유지하고, PostgreSQL 과 Oracle 은 READ COMMITTED 로 새 스냅샷을 보며, PostgreSQL REPEATABLE READ 는 동시 갱신에 오류를 낸 뒤 재시도하고, InnoDB 잠금 문장 FOR UPDATE 는 최신 값을 읽는다",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [
      anim(
        14,
        iso("rr", "InnoDB REPEATABLE READ"),
        "InnoDB 는 첫 스냅샷을 계속 읽습니다.",
        130
      ),
      anim(
        14,
        iso("rc", "PostgreSQL, Oracle READ COMMITTED"),
        "READ COMMITTED 는 새 스냅샷을 봅니다.",
        130
      ),
      anim(
        18,
        iso("pgrr", "PostgreSQL REPEATABLE READ"),
        "PostgreSQL REPEATABLE READ 는 동시 갱신에 오류를 냅니다.",
        130
      ),
      anim(
        14,
        iso("lock", "InnoDB 잠금 문장"),
        "InnoDB 잠금 문장은 최신 값을 읽습니다.",
        130
      ),
    ];
  },
};
