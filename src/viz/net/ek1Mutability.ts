import { rect, text, type NetViz, type Scene } from "./svg.ts";

export type Cell = {
  kw: "val" | "var";
  type: "List" | "MutableList";
  reassign: boolean;
  mutate: boolean;
};

/** val 은 재할당을, 읽기 전용 List 는 내용 변경 메서드를 막는다. */
export const CELLS: Cell[] = (["val", "var"] as const).flatMap(kw =>
  (["List", "MutableList"] as const).map(type => ({
    kw,
    type,
    reassign: kw === "var",
    mutate: type === "MutableList",
  }))
);

export const changePaths = (c: Cell) => +c.reassign + +c.mutate;

const X0 = 100;
const GAP = 290;
const CW = 270;
const Y0 = 62;
const RG = 110;
const CH = 96;

function chip(x: number, y: number, ok: boolean): string {
  return (
    rect(x, y + 3, 84, 20, ok ? "cmp" : "off", 5) +
    text(
      x + 42,
      y + 17,
      ok ? "통과" : "컴파일 오류",
      ok ? "sm b hot" : "sm mut"
    )
  );
}

function grid(step: number): string {
  let g = text(X0 + CW / 2, 40, "List<Int>  (읽기 전용)", "h");
  g += text(X0 + GAP + CW / 2, 40, "MutableList<Int>", "h");
  CELLS.forEach((c, i) => {
    const r = Math.floor(i / 2);
    const col = i % 2;
    const x = X0 + col * GAP;
    const y = Y0 + r * RG;
    const best = step >= 4 && c.kw === "var" && c.type === "List";
    g += rect(x, y, CW, CH, best ? "cmp" : "panel", 8);
    if (col === 0)
      g += text(16, y + CH / 2 + 4, c.kw + " x", "h mono", "start");
    if (step >= 1) {
      g += rect(x + 8, y + 8, CW - 16, 26, "box", 5);
      g += text(
        x + 18,
        y + 25,
        c.type === "List" ? "x = listOf(9)" : "x = mutableListOf(9)",
        "mono sm",
        "start"
      );
      g += chip(x + CW - 100, y + 8, c.reassign);
    }
    if (step >= 2) {
      g += rect(x + 8, y + 42, CW - 16, 26, "box", 5);
      g += text(x + 18, y + 59, "x.add(4)", "mono sm", "start");
      g += chip(x + CW - 100, y + 42, c.mutate);
    }
    if (step >= 3)
      g += text(
        x + CW / 2,
        y + 87,
        "변경 경로 " + changePaths(c) + "개",
        best ? "sm b hot" : "sm b"
      );
  });
  return g;
}

export const viz: NetViz = {
  title: "val/var 와 List/MutableList 에 변경을 시도하면",
  label:
    "val 과 var, List 와 MutableList 네 조합에 재할당과 add 를 시도해 막히는 지점과 통과하는 지점을 보여 주는 애니메이션",
  W: 680,
  H: 300,
  scenes(): Scene[] {
    return [
      {
        svg: grid(0),
        caption:
          "val/var 와 List/MutableList 를 곱하면 변수 네 가지가 나옵니다. 각각에 변경을 시도합니다.",
      },
      {
        svg: grid(1),
        caption:
          "재할당은 val 이 막습니다. var 는 통과합니다. 리스트 타입은 상관없습니다.",
      },
      {
        svg: grid(2),
        caption:
          "내용 변경은 읽기 전용 List 에 add 가 없어서 막힙니다. MutableList 만 통과합니다.",
      },
      {
        svg: grid(3),
        caption:
          "허용된 변경 경로는 val+List 0개, val+MutableList 1개, var+List 1개, var+MutableList 2개입니다.",
      },
      {
        svg: grid(4),
        caption:
          "변경이 꼭 필요하면 var + List 가 낫습니다. 변경 지점이 재할당 한 곳으로 모입니다.",
      },
    ];
  },
};
