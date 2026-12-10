import { arrow, text } from "./svg.ts";
import { H, W, chip, clamp, head, lane, scene, uses } from "./kgenKit.ts";
import type { NetViz } from "./svg.ts";

export type Variance = "out" | "in" | "inv";

const sub = (a: string, b: string) =>
  a === b || (a === "Cat" && b === "Animal");

/** 변성 v 인 타입의 from 인자 값을 to 인자 자리에 대입할 수 있는가. */
export const assignable = (v: Variance, from: string, to: string) =>
  v === "out" ? sub(from, to) : v === "in" ? sub(to, from) : from === to;

const spec: [string, Variance, string, string][] = [
  ["Producer", "out", "Cat", "Animal"],
  ["Consumer", "in", "Animal", "Cat"],
  ["MutableList", "inv", "Cat", "Animal"],
];

export const CASES = spec.map(([gen, v, from, to]) => ({
  v,
  src: gen + "<" + from + ">",
  dst: gen + "<" + to + ">",
  ok: assignable(v, from, to),
}));

/** Cat 이 Animal 의 하위 타입이라는 기준선. flip 이면 방향이 뒤집힌다. */
const base = (flip: boolean) =>
  chip(250, 58, "Cat", "cat") +
  chip(430, 58, "Animal", "plain") +
  (flip
    ? arrow(395, 58, 285, 58, "wire hot")
    : arrow(285, 58, 395, 58, "wire")) +
  text(340, 44, flip ? "방향 뒤집힘" : "하위 타입 방향", "sm mut");

export const viz: NetViz = {
  title: "Kotlin 선언 지점 변성",
  label:
    "선언 지점에 out, in 을 한 번 붙이면 Producer 와 Consumer 는 대입이 되고 MutableList 는 막히는 과정",
  W,
  H,
  scenes: () => [
    scene(
      "선언에 붙인 out 하나가 사용처 세 곳으로 퍼집니다.",
      9,
      f => head("선언 지점") + uses(f, true)
    ),
    scene(
      "Producer<Cat> 칩이 Producer<Animal> 자리로 들어갑니다(공변, out).",
      9,
      f =>
        head("공변 · out") +
        base(false) +
        lane(f, 150, {
          src: "대입할 값",
          dst: CASES[0].dst,
          sub: "Animal 로 꺼냄",
          chip: CASES[0].src,
          kind: "plain",
          ok: CASES[0].ok,
        })
    ),
    scene(
      "화살표가 뒤집히고 Consumer<Animal> 칩이 Consumer<Cat> 자리로 들어갑니다(반공변, in).",
      9,
      f =>
        head("반공변 · in") +
        base(true) +
        lane(f, 150, {
          src: "대입할 값",
          dst: CASES[1].dst,
          sub: "Cat 도 받음",
          chip: CASES[1].src,
          kind: "plain",
          ok: CASES[1].ok,
        })
    ),
    scene(
      "MutableList<Cat> 칩은 튕기고, 들어간다면 Dog 이 섞입니다(무공변).",
      14,
      f =>
        head("무공변") +
        base(false) +
        (f <= 0.5
          ? lane(f * 2, 150, {
              src: "대입할 값",
              dst: CASES[2].dst,
              sub: "자리가 맞지 않음",
              chip: CASES[2].src,
              kind: "plain",
              ok: CASES[2].ok,
            })
          : lane(clamp((f - 0.5) * 2), 150, {
              src: "Animal 로 본 쪽",
              dst: CASES[2].src,
              sub: "Cat 목록에 Dog",
              chip: "Dog",
              kind: "dog",
              ok: true,
              end: "fail",
            }))
    ),
  ],
};
