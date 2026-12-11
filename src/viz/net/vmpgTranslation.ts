import { line, moveAlong, rect, text, type NetViz, type Scene } from "./svg.ts";
import { chip, hex, hold, type Chip } from "./vmpgKit.ts";

export const ADDR = 0x00403a10;
export const VPN = ADDR >>> 12;
export const OFFSET = ADDR & 0xfff;
export const PFN = 0x1f2;
export const PADDR = ((PFN << 12) | OFFSET) >>> 0;

type St = {
  chips: Chip[];
  tlb: boolean;
  tlbHl: boolean;
  ptHl: boolean;
  ptDim: boolean;
  memHl: boolean;
  flag: "" | "miss" | "hit";
};

const mid = 135;
const OY = 153;
const addr = (): Chip => ({
  x: 150,
  y: mid,
  w: 96,
  label: hex(ADDR, 8),
  tag: "가상 주소",
});
const off = (x: number, y = OY): Chip => ({
  x,
  y,
  w: 52,
  label: hex(OFFSET, 3),
  tag: "오프셋",
});
const vpn = (x: number, y: number): Chip => ({
  x,
  y,
  w: 64,
  label: hex(VPN, 5),
  tag: "VPN",
});
const pfn = (x: number, y: number): Chip => ({
  x,
  y,
  w: 52,
  label: hex(PFN, 3),
  kind: "act",
  tag: "PFN",
});
const phys = (x: number): Chip => ({
  x,
  y: mid,
  w: 104,
  label: hex(PADDR, 6),
  kind: "act",
  tag: "물리 주소",
});

const cells = (y: number, kind: "box" | "off", valid = false) =>
  rect(258, y, 62, 24, kind, 4) +
  rect(322, y, 40, 24, kind, 4) +
  text(289, y + 16, hex(VPN, 5), "mono sm" + (kind === "off" ? " mut" : "")) +
  text(342, y + 16, hex(PFN, 3), "mono sm" + (kind === "off" ? " mut" : "")) +
  (valid
    ? rect(364, y, 34, 24, kind, 4) +
      text(381, y - 4, "valid", "sm mut") +
      text(381, y + 16, "1", "mono sm" + (kind === "off" ? " mut" : ""))
    : "");

function draw(s: Partial<St>): string {
  const st: St = {
    chips: [],
    tlb: false,
    tlbHl: false,
    ptHl: false,
    ptDim: false,
    memHl: false,
    flag: "",
    ...s,
  };
  let g =
    line(90, mid, 236, mid, "wire") +
    rect(20, 105, 70, 60, "box", 8) +
    text(55, 140, "CPU", "b") +
    rect(236, 18, 176, 106, "soft", 10) +
    text(246, 32, "MMU", "sm mut", "start") +
    rect(250, 40, 150, 72, st.tlbHl ? "cmp" : "panel", 8) +
    text(325, 58, "TLB", "h") +
    (st.tlb ? cells(72, "box") : rect(258, 72, 140, 24, "off", 4)) +
    rect(236, 166, 176, 112, "soft", 10) +
    text(246, 178, "메모리", "sm mut", "start") +
    rect(250, 180, 150, 90, st.ptHl ? "cmp" : "panel", 8) +
    text(325, 198, "페이지 테이블", "h") +
    cells(214, st.ptDim ? "off" : "box", true) +
    (st.ptDim ? text(325, 262, "읽지 않음", "sm mut") : "") +
    rect(560, 105, 100, 60, st.memHl ? "cmp" : "panel", 8) +
    text(610, 123, "물리 메모리", "h") +
    rect(572, 132, 76, 24, st.memHl ? "cmp" : "box", 4) +
    text(610, 148, "프레임 " + hex(PFN, 3), "mono sm");
  if (st.flag)
    g += text(404, 32, st.flag, st.flag === "hit" ? "b blue" : "b mut", "end");
  return g + st.chips.map(chip).join("");
}

const TLB_L = 216;
const MX = 440;

/** 오프셋이 병합 자리로 가고, PFN 이 내려와 붙어 물리 주소가 되어 프레임으로 간다. */
function merge(base: Partial<St>, from: Chip, offFrom: number): string[] {
  const steps: string[] = [];
  const b = { ...base, tlb: true };
  steps.push(
    ...moveAlong(
      [
        [offFrom, OY],
        [MX + 52, OY],
      ],
      6,
      (x, y) => draw({ ...b, chips: [from, off(x, y)] })
    )
  );
  steps.push(
    ...moveAlong(
      [
        [from.x, from.y],
        [MX, mid],
      ],
      3,
      (x, y) => draw({ ...b, chips: [{ ...from, x, y }, off(MX + 52)] })
    )
  );
  steps.push(...hold(2, draw({ ...b, chips: [phys(MX + 26)] })));
  steps.push(
    ...moveAlong(
      [
        [MX + 26, mid],
        [510, mid],
      ],
      4,
      x => draw({ ...b, chips: [phys(x)] })
    )
  );
  steps.push(...hold(3, draw({ ...b, chips: [phys(510)], memHl: true })));
  return steps;
}

export const viz: NetViz = {
  title: "가상 주소가 물리 주소로 바뀌는 과정",
  label:
    "가상 주소를 VPN 과 오프셋으로 나눠 MMU 안의 TLB 와 메모리의 페이지 테이블(valid=1)로 PFN 을 찾고 물리 주소를 만드는 과정",
  W: 680,
  H: 285,
  scenes(): Scene[] {
    const scenes: Scene[] = [];
    const S = (steps: string[], caption: string) =>
      scenes.push({ svg: steps[steps.length - 1], steps, stepMs: 90, caption });

    const split = (extra: Partial<St>) => [
      ...hold(3, draw({ ...extra, chips: [addr()] })),
      ...moveAlong(
        [
          [150, mid],
          [TLB_L, 83],
        ],
        6,
        (x, y) => draw({ ...extra, chips: [vpn(x, y), off(130)] })
      ),
      ...hold(2, draw({ ...extra, chips: [vpn(TLB_L, 83), off(130)] })),
    ];

    S(split({}), "가상 주소가 VPN 과 오프셋으로 나뉩니다.");

    const s2: string[] = [];
    const at = { chips: [vpn(TLB_L, 83), off(130)] };
    s2.push(...hold(3, draw({ ...at, tlbHl: true, flag: "miss" })));
    s2.push(
      ...moveAlong(
        [
          [TLB_L, 83],
          [TLB_L, 226],
        ],
        7,
        (x, y) => draw({ chips: [vpn(x, y), off(130)], flag: "miss" })
      )
    );
    s2.push(
      ...hold(
        3,
        draw({ chips: [vpn(TLB_L, 226), off(130)], ptHl: true, flag: "miss" })
      )
    );
    s2.push(
      ...moveAlong(
        [
          [342, 226],
          [430, 226],
          [430, 83],
        ],
        10,
        (x, y) =>
          draw({
            chips: [vpn(TLB_L, 226), pfn(x, y), off(130)],
            flag: "miss",
          })
      )
    );
    s2.push(
      ...hold(
        3,
        draw({
          chips: [pfn(430, 83), off(130)],
          tlb: true,
          tlbHl: true,
          flag: "miss",
        })
      )
    );
    S(s2, "TLB miss 면 페이지 테이블에서 PFN 을 찾아 채웁니다.");

    S(
      merge({}, pfn(430, 83), 130),
      "PFN 과 오프셋을 이어 붙여 물리 주소를 만듭니다."
    );

    const s4 = split({ tlb: true });
    const hit = { tlb: true, tlbHl: true, ptDim: true, flag: "hit" as const };
    s4.push(...hold(3, draw({ ...hit, chips: [vpn(TLB_L, 83), off(130)] })));
    s4.push(...hold(2, draw({ ...hit, chips: [pfn(430, 83), off(130)] })));
    s4.push(...merge({ ...hit, flag: "hit" }, pfn(430, 83), 130));
    S(s4, "TLB hit 이면 페이지 테이블을 읽지 않습니다.");
    return scenes;
  },
};
