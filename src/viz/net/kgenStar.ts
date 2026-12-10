import { H, W, head, gate, rw, scene } from "./kgenKit.ts";
import type { NetViz } from "./svg.ts";

export const viz: NetViz = {
  title: "스타 프로젝션과 raw type",
  label:
    "MutableList<*> 는 읽기만 되고 null 도 못 넣으며 Java raw type 은 Kotlin 에서 스타 프로젝션처럼 취급되는 과정",
  W,
  H,
  scenes: () => [
    scene(
      "읽기 칩은 Any? 로 나오고 Int 쓰기 칩은 튕깁니다.",
      14,
      f =>
        head("MutableList<*>") +
        rw(f, {
          box: "MutableList<*>",
          inside: [
            ["?", "ghost"],
            ["?", "ghost"],
          ],
          read: { label: "Any? 로 읽기", chip: ["Any?", "ghost"] },
          write: { label: "쓰기", chip: ["Int", "num"], ok: false },
        })
    ),
    scene(
      "null 칩도 쓰기 문에서 튕깁니다.",
      10,
      f =>
        head("MutableList<*>") +
        rw(f, {
          box: "MutableList<*>",
          inside: [
            ["?", "ghost"],
            ["?", "ghost"],
          ],
          write: { label: "쓰기", chip: ["null", "ghost"], ok: false },
        })
    ),
    scene(
      "Java List<?> 에는 null 칩이 들어갑니다.",
      10,
      f =>
        head("Java List<?>") +
        rw(f, {
          box: "List<?>",
          inside: [
            ["?", "ghost"],
            ["?", "ghost"],
          ],
          write: { label: "쓰기", chip: ["null", "ghost"], ok: true },
        })
    ),
    scene(
      "raw List 칩이 경계를 지나며 List<*> 로 바뀝니다.",
      10,
      f =>
        head("raw type") +
        gate(
          f,
          [{ cy: 130, from: "List", to: "List<*>", kTo: "ghost" }],
          "Java raw type",
          "Kotlin 에서 본 타입",
          ""
        )
    ),
  ],
};
