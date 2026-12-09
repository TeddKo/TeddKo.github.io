import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

export const RF = 3;
export const MIN_ISR = 2;
/** acks=all 쓰기는 ISR 크기가 min.insync.replicas 이상일 때만 성공한다. */
export const writable = (isr: number) => isr >= MIN_ISR;

type B = { cls: string; label: string; recs: number; tag?: string };
const POS = [
  { x: 90, y: 100, w: 130, h: 80 },
  { x: 400, y: 40, w: 130, h: 70 },
  { x: 400, y: 160, w: 130, h: 70 },
];

function draw(
  bs: B[],
  extra: string,
  note: string,
  isr: number[] = []
): string {
  let g = "";
  bs.forEach((b, i) => {
    const p = POS[i];
    g += rect(p.x, p.y, p.w, p.h, b.cls, 6);
    g += text(
      p.x + p.w / 2,
      p.y + 22,
      b.label,
      "b" + (b.cls === "cmp" ? " hot" : "")
    );
    for (let n = 0; n < b.recs; n++)
      g += rect(
        p.x + 12 + n * 22,
        p.y + p.h - 28,
        18,
        16,
        n === 3 ? "cmp" : "box",
        3
      );
    if (b.tag) g += text(p.x + p.w / 2, p.y + p.h + 16, b.tag, "sm mut");
  });
  isr.forEach((i, k) => {
    const p = POS[i];
    g += rect(p.x - 5, p.y - 5, p.w + 10, p.h + 10, "soft", 8);
    if (k === 0) g += text(p.x - 5, p.y - 12, "ISR", "sm hot", "start");
  });
  return g + extra + text(340, 268, note, "b hot");
}

const pull = (cls = "wire blue") =>
  arrow(400, 85, 222, 125, cls) + arrow(400, 205, 222, 155, cls);
const prod =
  rect(95, 6, 120, 30, "box", 6) +
  text(155, 26, "프로듀서", "b") +
  arrow(155, 38, 155, 98, "wire hot");
const cons = (on: boolean) =>
  rect(95, 218, 120, 26, on ? "cmp" : "box", 6) +
  text(155, 236, "컨슈머", "b" + (on ? " hot" : "")) +
  (on ? arrow(155, 182, 155, 216, "wire hot") : "");

const lead = (recs: number, tag?: string): B => ({
  cls: "cmp",
  label: "leader",
  recs,
  tag,
});
const fol = (n: number, recs: number, cls = "box", tag?: string): B => ({
  cls,
  label: "follower " + n,
  recs,
  tag,
});

export const viz: NetViz = {
  title: "ISR 의 복제본이 모두 받아야 commit 되고, 컨슈머에게 보입니다",
  label:
    "leader 와 follower 의 복제, ISR 에서 빠지는 복제본, min.insync.replicas 로 쓰기가 거절되는 조건, leader 장애 시 ISR 안에서 새 leader 가 뽑히는 과정",
  W: 680,
  H: 280,
  scenes(): Scene[] {
    return [
      {
        svg: draw(
          [lead(3), fol(1, 3), fol(2, 3)],
          pull(),
          "읽기와 쓰기는 leader 로, follower 는 leader 를 pull 해서 따라갑니다",
          [0, 1, 2]
        ),
        caption:
          "파티션마다 leader 하나와 follower 들이 있습니다. 읽기와 쓰기는 모두 leader 로 가고, follower 가 leader 를 pull 해서 같은 로그를 따라갑니다.",
      },
      {
        svg: draw(
          [
            lead(4, "새 레코드"),
            fol(1, 3, "box", "아직 복제 전"),
            fol(2, 3, "box", "아직 복제 전"),
          ],
          prod + cons(false),
          "ISR 의 복제본이 모두 받기 전에는 commit 되지 않습니다",
          [0, 1, 2]
        ),
        caption:
          "새 레코드는 leader 에만 있는 동안 아직 commit 되지 않았고 컨슈머에게 보이지 않습니다.",
      },
      {
        svg: draw(
          [lead(4), fol(1, 4), fol(2, 4)],
          pull() + cons(true),
          "ISR 이 모두 받으면 commit 되고 컨슈머에게 보입니다",
          [0, 1, 2]
        ),
        caption:
          "ISR 의 복제본이 모두 받으면 레코드가 commit 되고, 그때부터 컨슈머가 읽을 수 있습니다.",
      },
      {
        svg: draw(
          [
            lead(4),
            fol(1, 4),
            fol(2, 2, "off", "replica.lag.time.max.ms 초과"),
          ],
          pull(),
          "ISR = leader 를 충분히 따라오는 복제본의 집합",
          [0, 1]
        ),
        caption:
          "follower 2 처럼 replica.lag.time.max.ms 를 넘겨 뒤처진 복제본은 ISR 에서 빠집니다.",
      },
      {
        svg: draw(
          [
            lead(4),
            fol(1, 4),
            { cls: "off", label: "follower 2", recs: 0, tag: "장애" },
          ],
          prod + arrow(400, 85, 222, 125, "wire blue"),
          "RF 3, min.insync.replicas=2: ISR 2 ≥ 2 이라 acks=all 쓰기 성공",
          [0, 1]
        ),
        caption:
          "replication factor 3, min.insync.replicas=2 일 때 브로커 한 대가 죽어도 ISR 이 2 라서 acks=all 쓰기는 계속됩니다.",
      },
      {
        svg: draw(
          [
            lead(3),
            { cls: "off", label: "follower 1", recs: 0, tag: "장애" },
            { cls: "off", label: "follower 2", recs: 0, tag: "장애" },
          ],
          prod + text(260, 60, "쓰기 거절", "b hot"),
          "ISR 1 < min.insync.replicas 2: 쓰기를 멈추는 대신 유실도 막습니다",
          [0]
        ),
        caption:
          "두 대가 죽으면 ISR 이 1 이라 acks=all 쓰기가 거절됩니다. 가용성보다 일관성을 고르는 조합입니다.",
      },
      {
        svg: draw(
          [
            { cls: "off", label: "leader", recs: 0, tag: "장애" },
            { cls: "cmp", label: "새 leader", recs: 4 },
            fol(2, 2, "off", "ISR 밖: 후보 아님"),
          ],
          rect(250, 100, 100, 50, "box", 6) +
            text(300, 120, "컨트롤러", "b") +
            text(300, 138, "ISR 안에서 선출", "sm mut") +
            arrow(350, 115, 398, 85, "wire hot"),
          "unclean.leader.election.enable 은 기본 false: ISR 밖은 뽑지 않습니다",
          [1]
        ),
        caption:
          "leader 가 죽으면 컨트롤러가 ISR 안에서 새 leader 를 뽑습니다. ISR 밖의 복제본을 뽑는 unclean election 은 기본으로 꺼져 있습니다.",
      },
    ];
  },
};
