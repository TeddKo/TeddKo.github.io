import {
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, fly, scene, type Pt } from "./kdcKit.ts";

type U = { name: string; age: number; memo: string };
export const user = (name: string, age: number, memo = ""): U => ({
  name,
  age,
  memo,
});
/** equals 는 주 생성자 프로퍼티만 비교한다. */
export const equalsUser = (a: U, b: U) => a.name === b.name && a.age === b.age;
/** copy 는 주 생성자를 다시 호출하므로 본문 프로퍼티는 초기값이 된다. */
export const copyUser = (a: U) => user(a.name, a.age);

const a0 = user("Kim", 30, "A");
const b0 = user("Kim", 30, "B");
const NAME = "name = " + a0.name;
const AGE = "age = " + a0.age;
const MEMO_A = "memo = " + JSON.stringify(a0.memo);
const MEMO_B = "memo = " + JSON.stringify(b0.memo);
const MEMO_0 = "memo = " + JSON.stringify(copyUser(a0).memo);
const EQ = String(equalsUser(a0, b0));

const A = 30;
const B = 480;
type Cell = [string, string] | null;

function card(x: number, title: string, name: Cell, age: Cell, memo: Cell) {
  const row = (y: number, c: Cell, ph: string) =>
    c ? chip(x + 85, y, 140, c[0], c[1]) : chip(x + 85, y, 140, ph, "soft");
  return (
    rect(x, 30, 170, 200, "panel", 8) +
    text(x + 85, 52, title, "h") +
    line(x + 10, 150, x + 160, 150, "wire faint") +
    text(x + 12, 166, "본문", "sm mut", "start") +
    row(88, name, "name") +
    row(124, age, "age") +
    row(194, memo, "memo")
  );
}

const pair = (n: string, a: string, m: string, extra = "", ax = A, bx = B) =>
  card(ax, "a", [NAME, n], [AGE, a], [MEMO_A, m]) +
  card(bx, "b", [NAME, n], [AGE, a], [MEMO_B, m]) +
  extra;

const probe = (p: Pt, cls = "act") => circle(p[0], p[1], 6, cls);
const rows = (n: number) =>
  (n >= 1 ? line(200, 88, 480, 88, "wire hot") : "") +
  (n >= 2 ? line(200, 124, 480, 124, "wire hot") : "");

export const viz: NetViz = {
  title: "equals 는 name, age 만 비교하고 copy 본의 memo 는 초기값입니다",
  label:
    "name, age 가 같고 본문 프로퍼티 memo 만 다른 두 User 가 equals 로 같게 판정되고, copy 한 객체의 memo 는 초기값으로 돌아가는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const sweep = (y: number) =>
      fly([200, y], [480, y], 4).map(p =>
        y === 88
          ? pair("box", "box", "box", probe(p))
          : pair("cmp", "box", "box", rows(1) + probe(p))
      );
    const s1 = tween(5, f => {
      const ax = A + 90 * (1 - f);
      const bx = B - 90 * (1 - f);
      return (
        card(ax, "a", [NAME, "box"], [AGE, "box"], [MEMO_A, "box"]) +
        card(bx, "b", [NAME, "box"], [AGE, "box"], [MEMO_B, "box"])
      );
    });
    const out = fly([200, 194], [320, 194], 3);
    const back = fly([320, 194], [200, 194], 3);
    const ex = line(326, 180, 326, 208, "wire hot");
    const drop = tween(5, f => 40 + (106 - 40) * f);
    const base = "cmp";
    const s3 = [
      ...out.map(p => pair(base, base, "box", rows(2) + probe(p, "act"))),
      ...back.map(p => pair(base, base, "box", rows(2) + probe(p, "off") + ex)),
      ...drop.map(y =>
        pair(base, base, "off", rows(2) + chip(340, y, 70, EQ, "cmp"))
      ),
      pair(
        base,
        base,
        "off",
        rows(2) +
          chip(340, 106, 70, EQ, "cmp") +
          text(340, 224, "비교 제외", "sm mut")
      ),
    ];
    const c = (n: Cell, a: Cell, m: Cell) => card(B, "c = a.copy()", n, a, m);
    const left = card(A, "a", [NAME, "box"], [AGE, "box"], [MEMO_A, "box"]);
    const f1 = fly([200, 88], [480, 88], 4);
    const f2 = fly([200, 124], [480, 124], 4);
    const s4 = [
      left + c(null, null, null),
      ...f1.map(
        (p, i) =>
          left + c(null, null, null) + probe(p) + probe(f2[i], "bluebox")
      ),
      left + c([NAME, "cmp"], [AGE, "cmp"], null),
      left + c([NAME, "cmp"], [AGE, "cmp"], [MEMO_0, "box"]),
    ];
    return [
      scene("name, age 가 같고 memo 만 다른 두 User 가 만들어집니다.", [...s1]),
      scene(
        "equals 가 name, age 를 차례로 맞춰 보고 둘 다 같다고 확인합니다.",
        [
          pair("box", "box", "box"),
          ...sweep(88),
          pair("cmp", "box", "box", rows(1)),
          ...sweep(124),
          pair("cmp", "cmp", "box", rows(2)),
        ]
      ),
      scene("memo 는 비교 대상이 아니어서 달라도 a == b 는 true 입니다.", s3),
      scene("a.copy() 로 만든 c 의 memo 는 빈 문자열로 돌아옵니다.", s4),
    ];
  },
};
