import {
  circle,
  lerp,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";

export const ORDERS = 3;
/** 상품 이름 하나를 바꿀 때 고쳐야 하는 곳의 수. */
export const updates = { normalized: 1, embedded: ORDERS } as const;

type Pt = [number, number];
const pt = (a: Pt, b: Pt, t: number): Pt => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];
const OLD = "키보드";
const NEW = "기계식 키보드";
const IDS = [1001, 1002, 1003];
const PROD: Pt = [170, 117];
const PROD_T: Pt = [170, 74];
const PROD_B: Pt = [170, 146];
const OX = (i: number) => 20 + i * 100;
const DC = (i: number): Pt => [404 + i * 104, 100];
const L0: Pt = [170, 56];
const R0: Pt = [510, 56];

type S = {
  prod?: string;
  names?: string[];
  docs?: string[];
  chipL?: Pt;
  chipR?: Pt;
  dots?: Pt[];
  lNote?: string;
  rNote?: string;
  alert?: number;
};

const chip = (p: Pt) =>
  rect(p[0] - 52, p[1] - 11, 104, 22, "act", 11) +
  text(p[0], p[1] + 4, NEW, "sm b inv");

function draw(s: S): string {
  const prod = s.prod ?? OLD;
  const docs = s.docs ?? [OLD, OLD, OLD];
  let g =
    rect(4, 4, 332, 262, "panel", 8) +
    rect(344, 4, 332, 262, "panel", 8) +
    text(16, 26, "정규화 (관계형)", "h", "start") +
    text(356, 26, "내장 (문서)", "h", "start");
  g +=
    rect(90, 92, 160, 50, prod === NEW ? "cmp" : "box", 6) +
    text(170, 110, "products 501", "sm mut") +
    text(170, 131, prod, "b" + (prod === NEW ? " hot" : ""));
  IDS.forEach((id, i) => {
    g += line(OX(i) + 45, 188, 170, 144, "wire faint");
    g +=
      rect(OX(i), 188, 90, 30, "box", 5) +
      text(OX(i) + 45, 208, "주문 " + id, "sm");
    if (s.names)
      g += text(
        OX(i) + 45,
        238,
        s.names[i],
        "sm b" + (s.names[i] === NEW ? " hot" : "")
      );
  });
  IDS.forEach((id, i) => {
    const bad = docs[i] === OLD && s.alert === i;
    g +=
      rect(
        356 + i * 104,
        120,
        96,
        60,
        docs[i] === NEW ? "cmp" : bad ? "off" : "box",
        6
      ) +
      text(404 + i * 104, 140, "주문 " + id, "sm mut") +
      text(
        404 + i * 104,
        166,
        docs[i],
        "sm b" + (docs[i] === NEW ? " hot" : "")
      );
  });
  (s.dots ?? []).forEach(p => (g += circle(p[0], p[1], 6, "bluebox")));
  if (s.chipL) g += chip(s.chipL);
  if (s.chipR) g += chip(s.chipR);
  if (s.lNote) g += text(170, 254, s.lNote, "b hot");
  if (s.rNote) g += text(510, 254, s.rNote, "b hot");
  return g;
}

const done = (steps: string[], caption: string): Scene => ({
  svg: steps[steps.length - 1],
  steps,
  stepMs: 130,
  caption,
});

export const viz: NetViz = {
  title: "상품 이름을 바꿀 때 정규화와 내장은 어떻게 다른가",
  label:
    "상품 이름 변경 시 정규화는 한 곳을 고치고 내장은 주문 문서마다 복사본을 고치는 과정과 주문 시점 이름 보존",
  W: 680,
  H: 270,
  scenes(): Scene[] {
    const none = [OLD, OLD, OLD];
    const read = tween(6, t =>
      draw({
        dots: [pt([OX(0) + 45, 186], PROD_B, t), pt([510, 60], [508, 120], t)],
      })
    );
    const readBack = tween(5, t =>
      draw({
        dots: [pt(PROD_B, [OX(0) + 45, 186], t)],
        lNote: "읽기: JOIN 1회",
        rNote: t === 1 ? "읽기: 문서 1개" : "",
      })
    );
    const rename: string[] = [];
    const targets = [DC(0), DC(1), DC(2)];
    const frames = (n: number, k: number) => {
      const from: Pt = k === 0 ? R0 : targets[k - 1];
      return tween(n, t => ({ p: pt(from, targets[k], t), k, arr: t === 1 }));
    };
    const flyR = [...frames(4, 0), ...frames(3, 1), ...frames(3, 2)];
    flyR.forEach((f, i) => {
      const lDone = i >= 3;
      const upd = (k: number) => f.k > k || (f.k === k && f.arr);
      rename.push(
        draw({
          prod: lDone ? NEW : OLD,
          chipL: i < 4 ? pt(L0, PROD_T, (i + 1) / 4) : undefined,
          chipR: f.arr && f.k === 2 ? undefined : f.p,
          docs: [0, 1, 2].map(k => (upd(k) ? NEW : OLD)),
          lNote: lDone ? "고칠 곳 " + updates.normalized + "곳" : "",
          rNote: "고칠 곳 " + [0, 1, 2].filter(upd).length + "곳",
        })
      );
    });
    rename.push(
      draw({
        prod: NEW,
        docs: [NEW, NEW, NEW],
        lNote: "고칠 곳 " + updates.normalized + "곳",
        rNote: "고칠 곳 " + updates.embedded + "곳",
      })
    );
    const miss = [
      ...frames(4, 0),
      ...frames(3, 1),
      ...tween(4, t => ({ p: pt(DC(1), [640, 50], t), k: 2, arr: false })),
    ].map((f, i) => {
      const upd = (k: number) => f.k > k || (f.k === k && f.arr);
      return draw({
        prod: NEW,
        docs: [0, 1, 2].map(k => (upd(k) && k < 2 ? NEW : OLD)),
        chipR: f.p,
        lNote: "고칠 곳 1곳",
        rNote: i > 9 ? "이름 갈림" : "",
        alert: i > 9 ? 2 : -1,
      });
    });
    miss[miss.length - 1] = draw({
      prod: NEW,
      docs: [NEW, NEW, OLD],
      lNote: "고칠 곳 1곳",
      rNote: "문서 3 은 이전 이름",
      alert: 2,
    });
    const hist = [
      ...tween(4, t =>
        draw({
          names: [OLD, OLD, OLD],
          chipL: pt(L0, PROD_T, t),
          chipR: pt(R0, DC(1), t),
        })
      ),
      ...tween(5, t =>
        draw({
          prod: NEW,
          names: [OLD, OLD, OLD].map(n => (t > 0.9 ? NEW : n)),
          dots: IDS.map((_, i) => pt(PROD_B, [OX(i) + 45, 186], t)),
          chipR: pt(DC(1), R0, t),
        })
      ),
      draw({
        prod: NEW,
        names: [NEW, NEW, NEW],
        lNote: "과거 주문도 새 이름",
        rNote: "주문 시점 이름 보존",
      }),
    ];
    return [
      done(
        [...read, ...readBack],
        "정규화는 JOIN 으로 products 를 따라가고, 내장은 문서 하나로 끝납니다."
      ),
      done(rename, "이름을 바꾸면 정규화는 한 곳, 내장은 문서마다 고칩니다."),
      done(miss, "문서 하나를 빠뜨리면 같은 상품의 이름이 갈립니다."),
      done(
        hist,
        "정규화는 과거 주문도 새 이름이 되지만, 내장 복사본은 주문 시점 이름을 지킵니다."
      ),
    ];
  },
};
