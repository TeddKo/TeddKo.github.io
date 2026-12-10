import { H, W, chip, head, lane, gate, scene, tick, clamp } from "./kgenKit.ts";
import { lerp, text } from "./svg.ts";
import type { NetViz } from "./svg.ts";

const same = (f: number) => {
  const p = clamp(f / 0.6);
  const done = f >= 0.6;
  const lab = done ? "ArrayList" : "";
  return (
    chip(
      lerp(110, 270, p),
      lerp(85, 108, p),
      done ? lab : "ArrayList<String>",
      done ? "dog" : "plain"
    ) +
    chip(
      lerp(110, 270, p),
      lerp(165, 142, p),
      done ? lab : "ArrayList<Int>",
      done ? "dog" : "plain"
    ) +
    (done ? text(335, 130, "==", "b") : "") +
    (f >= 0.85 ? tick(385, 125) + text(412, 130, "true", "h hot", "start") : "")
  );
};

export const viz: NetViz = {
  title: "타입 소거: 컴파일이 끝나면 남는 것",
  label:
    "컴파일 후 List<String> 과 List<Int> 가 같은 List 가 되어 타입 인자 검사는 막히고 List<*> 검사만 통과하는 과정",
  W,
  H,
  scenes: () => [
    scene(
      "두 칩이 컴파일 선을 지나며 <String> 과 <Int> 가 떨어져 나갑니다.",
      9,
      f =>
        head("소거") +
        gate(
          f,
          [
            { cy: 85, from: "List<String>", to: "List", kTo: "dog" },
            { cy: 165, from: "List<Int>", to: "List", kTo: "dog" },
          ],
          "컴파일 전",
          "런타임",
          "컴파일"
        )
    ),
    scene(
      "List<String> 칩은 소거된 List 앞에서 튕기고 List<*> 칩은 통과합니다.",
      11,
      f =>
        head("is 검사") +
        lane(f, 75, {
          src: "타입 인자 검사",
          dst: "List",
          sub: "소거되어 확인 불가",
          chip: "List<String>",
          kind: "plain",
          ok: false,
        }) +
        lane(f, 175, {
          src: "껍데기만 검사",
          dst: "List",
          sub: "통과",
          chip: "List<*>",
          kind: "plain",
          ok: true,
        })
    ),
    scene(
      "as 칩은 List<String> 에 닿지만 경고 표시가 붙습니다.",
      9,
      f =>
        head("as 캐스트") +
        lane(f, 125, {
          src: "as 캐스트",
          dst: "List<String>",
          sub: "unchecked cast 경고",
          chip: "List",
          kind: "plain",
          ok: true,
          end: "warn",
        })
    ),
    scene(
      "두 칩이 같은 ArrayList 로 합쳐져 == 가 true 가 됩니다.",
      10,
      f => head("::class 비교") + same(f)
    ),
  ],
};
