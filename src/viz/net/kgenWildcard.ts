import { H, W, head, lane, rw, scene, uses } from "./kgenKit.ts";
import type { NetViz } from "./svg.ts";

export const viz: NetViz = {
  title: "Java 와일드카드: 꺼내는 쪽과 넣는 쪽",
  label:
    "? extends 는 꺼내기만, ? super 는 넣을 수 있고 꺼내면 Object 이며 와일드카드는 사용 지점마다 붙이는 과정",
  W,
  H,
  scenes: () => [
    scene(
      "Cat 칩은 ? extends 목록에서 Animal 로 꺼내지지만 쓰기 칩은 튕깁니다.",
      12,
      f =>
        head("? extends Animal") +
        rw(f, {
          box: "List<? extends Animal>",
          inside: [
            ["Cat", "cat"],
            ["Cat", "cat"],
          ],
          read: { label: "Animal 로 읽기", chip: ["Cat", "cat"] },
          write: { label: "쓰기", chip: ["Cat", "cat"], ok: false },
        })
    ),
    scene(
      "Cat 칩은 ? super 목록에 들어가고 꺼낸 칩은 Object 가 됩니다.",
      12,
      f =>
        head("? super Cat") +
        rw(f, {
          box: "List<? super Cat>",
          inside: [
            ["Animal", "plain"],
            ["Animal", "plain"],
          ],
          read: { label: "꺼내기", chip: ["Object", "ghost"] },
          write: { label: "쓰기", chip: ["Cat", "cat"], ok: true },
        })
    ),
    scene(
      "Cat 칩이 생산자 목록에서 나와 소비자 목록으로 들어갑니다.",
      9,
      f =>
        head("PECS") +
        lane(f, 125, {
          src: "List<? extends Cat>",
          dst: "List<? super Cat>",
          sub: "생산자 → 소비자",
          chip: "Cat",
          kind: "cat",
          ok: true,
        })
    ),
    scene(
      "와일드카드 칩이 사용처 세 곳에 하나씩 따로 붙습니다.",
      12,
      f => head("사용 지점") + uses(f, false)
    ),
  ],
};
