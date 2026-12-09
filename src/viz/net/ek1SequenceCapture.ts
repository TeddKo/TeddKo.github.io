import { rect, text, type NetViz, type Scene } from "./svg.ts";

export const ITEMS = [1, 2, 3, 4];
export const isEven = (n: number) => n % 2 === 0;

/** filter 람다는 소비할 때마다 원소마다 한 번 돌고 count++ 를 실행한다. */
export function consume(count: number) {
  return { count: count + ITEMS.length, result: ITEMS.filter(isEven) };
}
export const AFTER_FIRST = consume(0).count;
export const AFTER_SECOND = consume(AFTER_FIRST).count;

const colX = (i: number) => 140 + i * 80;

function row(y: number, label: string, ran: boolean, count: number): string {
  let g = text(16, y + 20, label, "mono sm b", "start");
  ITEMS.forEach((n, i) => {
    const even = ran && isEven(n);
    g +=
      rect(colX(i), y, 52, 30, even ? "cmp" : "box", 5) +
      text(colX(i) + 26, y + 20, n, even ? "b hot" : "b");
    if (ran) g += text(colX(i) + 26, y + 48, "count++", "sm mut");
  });
  g += text(
    480,
    y + 20,
    ran ? "→ [" + consume(0).result.join(", ") + "]" : "(실행 전)",
    "mono sm",
    "start"
  );
  g += text(
    580,
    y + 20,
    "count = " + count,
    "h" + (ran ? " hot" : ""),
    "start"
  );
  return g;
}

function frame(step: number): string {
  let g = text(16, 20, "var count = 0", "mono sm", "start");
  g += text(
    16,
    38,
    "val evens = sequenceOf(1, 2, 3, 4).filter { count++; it % 2 == 0 }",
    "mono sm",
    "start"
  );
  g += row(52, "evens.toList()", step >= 1, step >= 1 ? AFTER_FIRST : 0);
  if (step >= 2) g += row(132, "evens.toList()", true, AFTER_SECOND);
  return g;
}

export const viz: NetViz = {
  title: "시퀀스가 var 를 캡처하면",
  label:
    "지연 평가되는 시퀀스의 filter 람다가 var count 를 캡처해 toList 를 두 번 호출할 때 count 가 4 에서 8 이 되는 과정",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    return [
      {
        svg: frame(0),
        caption:
          "시퀀스는 지연 평가라서 선언만으로는 filter 람다가 실행되지 않습니다. count 는 0 입니다.",
      },
      {
        svg: frame(1),
        caption:
          "toList() 를 부르면 원소 4개에 람다가 돌고 결과는 [2, 4], count 는 " +
          AFTER_FIRST +
          " 입니다.",
      },
      {
        svg: frame(2),
        caption:
          "한 번 더 부르면 람다가 처음부터 다시 돌아 count 는 " +
          AFTER_SECOND +
          " 이 됩니다.",
      },
      {
        svg: frame(2),
        caption:
          "캡처한 var 가 소비 횟수만큼 바뀝니다. 스코프를 좁히고 var 를 피하는 이유입니다.",
      },
    ];
  },
};
