import { circle, rect, text, lerp, type NetViz } from "./svg.ts";
import { along, clamp, pill, scene, type Pt } from "./dfrzKit.ts";

export type Asst = { name: string } | null;
export type Dir = { name: string; assistant: Asst };
export type Co = { name: string; director: Dir };

/** company.copyWith.director.assistant?.call(name: ...) 와 같은 결과. assistant 가 null 이면 null. */
export const setAssistantName = (c: Co, name: string): Co | null =>
  c.director.assistant
    ? {
        ...c,
        director: {
          ...c.director,
          assistant: { ...c.director.assistant, name },
        },
      }
    : null;

const DY = 20;
const TOP = 34;
const OLD = 10;
const NEW = 350;
const pos = (t: number, p: Pt, q: Pt): Pt => [
  lerp(p[0], q[0], clamp(t)),
  lerp(p[1], q[1], clamp(t)),
];

type Part = "box" | "cmp" | "off";
type Nest = {
  px: number;
  co: Part;
  dir: Part;
  asst: Part;
  names: { co: boolean; dir: boolean; asst: string | null; nul?: boolean };
};

const sf = (p: Part) => (p === "off" ? "soft" : p);

/** 바깥 상자부터 안쪽 상자까지 중첩해서 그린다. */
function boxes(n: Nest): string {
  const x = n.px;
  let g =
    rect(x, 30 + DY, 320, 190, sf(n.co), 8) +
    rect(x + 14, 62 + DY, 292, 146, sf(n.dir), 8) +
    rect(x + 28, 96 + DY, 264, 100, sf(n.asst), 8);
  return g;
}

function labels(n: Nest): string {
  const x = n.px;
  let g =
    text(x + 12, 50 + DY, "Company", "b", "start") +
    text(x + 26, 82 + DY, "Director", "b", "start") +
    text(x + 40, 116 + DY, "Assistant", "b", "start");
  if (n.names.co) g += pill(x + 270, 46 + DY, "name", "bluebox");
  if (n.names.dir) g += pill(x + 262, 78 + DY, "name", "bluebox");
  if (n.names.asst)
    g += pill(
      x + 160,
      160 + DY,
      n.names.asst,
      n.names.asst === "John" ? "act" : "bluebox"
    );
  if (n.names.nul) g += pill(x + 160, 160 + DY, "null", "off");
  return g;
}

const frame = (
  head: string,
  o: Partial<Nest>,
  n: Partial<Nest>,
  extra = ""
) => {
  const a: Nest = {
    px: OLD,
    co: "box",
    dir: "box",
    asst: "box",
    names: { co: true, dir: true, asst: "name" },
    ...o,
  };
  const b: Nest = {
    px: NEW,
    co: "off",
    dir: "off",
    asst: "off",
    names: { co: false, dir: false, asst: null },
    ...n,
  };
  return (
    text(340, 14, head, "b") +
    boxes(a) +
    boxes(b) +
    extra +
    labels(a) +
    labels(b)
  );
};

const dotAt = (p: Pt) => circle(p[0], p[1], 6, "act");
const PATH: Pt[] = [
  [OLD + 313, 48 + DY],
  [OLD + 313, 72 + DY],
  [OLD + 299, 88 + DY],
  [OLD + 299, 110 + DY],
  [OLD + 280, 140 + DY],
];

function walk(): Pt[] {
  const len = PATH.slice(1).map((p, i) =>
    Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1])
  );
  const tot = len.reduce((a, b) => a + b, 0);
  return Array.from({ length: 12 }, (_, i) => {
    let d = ((i + 1) / 12) * tot;
    let k = 0;
    while (k < len.length - 1 && d > len[k]) d -= len[k++];
    return pos(d / len[k], PATH[k], PATH[k + 1]);
  });
}

export const viz: NetViz = {
  title: "깊은 copyWith 로 안쪽 필드 하나를 바꾸면",
  label:
    "Company 안의 Director, Assistant 중 Assistant 의 name 만 John 으로 바꾼 새 Company 가 만들어지는 과정",
  W: 680,
  H: 256,
  scenes() {
    const p = walk();
    const s1 = p.map((pt, i) =>
      frame(
        "company.copyWith.director.assistant",
        {
          co: i < 12 ? "cmp" : "box",
          dir: i >= 4 ? "cmp" : "box",
          asst: i >= 8 ? "cmp" : "box",
        },
        {},
        dotAt(pt)
      )
    );

    const john = (t: number): Pt =>
      pos(t / 8, [NEW + 160, TOP], [NEW + 160, 160 + DY]);
    const s2 = Array.from({ length: 9 }, (_, t) => {
      const done = t === 8;
      return done
        ? frame(
            "assistant.copyWith(name: John)",
            {},
            { asst: "box", names: { co: false, dir: false, asst: "John" } }
          )
        : frame(
            "assistant.copyWith(name: John)",
            {},
            {},
            pill(...john(t), "John", "act")
          );
    });

    const dn = (t: number): Pt =>
      along(
        [
          [OLD + 262, 78 + DY],
          [OLD + 200, 78 + DY],
          [OLD + 200, TOP],
          [NEW + 200, TOP],
          [NEW + 200, 78 + DY],
          [NEW + 262, 78 + DY],
        ],
        t / 8
      );
    const s3 = Array.from({ length: 9 }, (_, t) => {
      const done = t === 8;
      const n = {
        dir: (done ? "box" : "off") as Part,
        asst: "box" as Part,
        names: { co: false, dir: done, asst: "John" },
      };
      return frame(
        "director.copyWith(assistant: …)",
        {},
        n,
        done ? "" : pill(...dn(t), "name", "bluebox")
      );
    });

    const cn = (t: number): Pt =>
      along(
        [
          [OLD + 270, 46 + DY],
          [OLD + 270, TOP],
          [NEW + 270, TOP],
          [NEW + 270, 46 + DY],
        ],
        t / 8
      );
    const s4 = Array.from({ length: 9 }, (_, t) => {
      const done = t === 8;
      const n = {
        co: (done ? "box" : "off") as Part,
        dir: "box" as Part,
        asst: "box" as Part,
        names: { co: done, dir: true, asst: "John" },
      };
      return frame(
        "company.copyWith(director: …)",
        {},
        n,
        done ? "" : pill(...cn(t), "name", "bluebox")
      );
    });

    const oN: Nest = {
      px: OLD,
      co: "box",
      dir: "box",
      asst: "off",
      names: { co: true, dir: true, asst: null, nul: true },
    };
    const f5 = (head: string, extra = "") =>
      text(340, 14, head, "b") +
      boxes(oN) +
      rect(NEW + 60, 90 + DY, 200, 90, "soft", 8) +
      text(NEW + 160, 112 + DY, "updated", "b") +
      extra +
      labels(oN);
    const s5 = [
      ...Array.from({ length: 8 }, (_, i) =>
        f5("assistant == null", dotAt(p[i]))
      ),
      ...Array.from({ length: 8 }, (_, i) =>
        f5(
          "결과",
          pill(
            ...pos((i + 1) / 8, [OLD + 160, 160 + DY], [NEW + 160, 150 + DY]),
            "null",
            "off"
          )
        )
      ),
      f5("결과", pill(NEW + 160, 150 + DY, "null", "off")),
    ];

    return [
      scene(s1, "호출이 Company 에서 Assistant 까지 내려갑니다.", 80),
      scene(s2, "새 Assistant 에 John 이 담깁니다.", 80),
      scene(s3, "새 Director 가 그 Assistant 를 품습니다.", 80),
      scene(s4, "새 Company 가 완성되고 원본은 그대로입니다.", 80),
      scene(s5, "결과 칸에 null 하나가 들어갑니다.", 80),
    ];
  },
};
