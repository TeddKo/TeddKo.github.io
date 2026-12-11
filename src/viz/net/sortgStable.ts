import { lerp, rect, text, type NetViz, type Scene } from "./svg.ts";
import { fillOf, fit } from "./sortgKit.ts";

export const IDS = ["5a", "5b", "2"];
const val = (id: string) => parseInt(id, 10);

/** 선택 정렬(1 회전): 0 번 칸부터 훑어 엄격히 작은 값이 나올 때만 최솟값을 바꾸고, 0 번 칸과 교환한다. */
export function selectionOnce(ids: string[]): { min: number; out: string[] } {
  let min = 0;
  for (let j = 1; j < ids.length; j++) if (val(ids[j]) < val(ids[min])) min = j;
  const out = [...ids];
  [out[0], out[min]] = [out[min], out[0]];
  return { min, out };
}

/** 선택 정렬의 훑기: 칸을 하나씩 보며 엄격히 작을 때만 바뀌는 최솟값 후보의 위치를 칸마다 기록한다. */
export function scan(ids: string[]): number[] {
  let min = 0;
  return ids.map((_, j) => {
    if (j > 0 && val(ids[j]) < val(ids[min])) min = j;
    return min;
  });
}

/** 삽입 정렬: 키(마지막 값)보다 엄격히 큰 값만 한 칸씩 오른쪽으로 민다. */
export function insertionLast(ids: string[]): {
  shifted: string[];
  out: string[];
} {
  const k = ids.length - 1;
  const key = ids[k];
  const out = ids.slice(0, k);
  const shifted: string[] = [];
  let j = k - 1;
  while (j >= 0 && val(out[j]) > val(key)) {
    shifted.push(out[j]);
    j--;
  }
  out.splice(j + 1, 0, key);
  return { shifted, out };
}

const PW = 325;
const PH = 250;
const PY = 28;
const PX = [10, 345];
const CY = PY + 160;
const SX = [62, 162, 262];

type Chip = { id: string; x: number; dy: number };
type Side = {
  chips: Chip[];
  tag?: [number, string];
  ring?: number;
  note?: string;
};

const panel = (px: number, title: string, s: Side) =>
  rect(px, PY, PW, PH, "panel", 8) +
  text(px + PW / 2, PY + 22, title, "h") +
  SX.map(x => rect(px + x - 32, CY - 22, 64, 44, "soft", 6)).join("") +
  [...s.chips]
    .sort((a, b) => b.dy - a.dy)
    .map(c => {
      const x = Math.round(px + c.x);
      const y = Math.round(CY + c.dy);
      const a = c.id === "5a";
      return (
        fillOf(x - 32, y - 22, 64, 44, a ? "pivot" : "idle", 6) +
        text(x, y + 5, c.id, a ? "b inv" : "b")
      );
    })
    .join("") +
  (s.ring === undefined
    ? ""
    : `<rect x="${Math.round(px + s.ring - 36)}" y="${CY - 26}" width="72" height="52" rx="8" fill="none" style="stroke:var(--viz-accent);stroke-width:3" />`) +
  (s.tag
    ? text(
        px + s.tag[0],
        CY - 40 + Math.min(...s.chips.map(c => c.dy), 0) - 6,
        s.tag[1],
        "sm b"
      )
    : "") +
  (s.note
    ? text(
        px + PW / 2,
        PY + PH - 16,
        s.note,
        s.note.includes("뒤집힘") ? "b hot" : "b"
      )
    : "");

const draw = (a: Side, b: Side) =>
  text(340, 16, "같은 값 두 개: 5a, 5b", "b") +
  panel(PX[0], "선택 정렬", a) +
  panel(PX[1], "삽입 정렬", b) +
  text(
    340,
    292,
    "채운 상자 5a · 빈 상자 5b · 굵은 테두리 지금 보는 칸",
    "sm mut"
  );

const at = (ids: string[], dy = 0): Chip[] =>
  ids.map((id, k) => ({ id, x: SX[k], dy }));
const liftOf = (ids: string[], who: string, dy: number): Chip[] =>
  ids.map((id, k) => ({ id, x: SX[k], dy: id === who ? dy : 0 }));

export const viz: NetViz = {
  title: "값이 같은 5a, 5b 의 순서는 어떻게 되나",
  label: "[5a, 5b, 2] 를 선택 정렬과 삽입 정렬로 정렬할 때 5a 와 5b 의 순서",
  W: 680,
  H: 300,
  scenes() {
    const sel = selectionOnce(IDS);
    const ins = insertionLast(IDS);
    const cand = scan(IDS);
    const lift = -52;
    const sc: Scene[] = [];
    const ramp = (i: number, a: number, b: number) =>
      Math.min(1, Math.max(0, (i - a) / (b - a)));

    const s1: string[] = [];
    for (let i = 0; i < 14; i++) {
      const dy = lerp(0, lift, ramp(i, 0, 4)) + lerp(0, -lift, ramp(i, 9, 13));
      s1.push(
        draw(
          {
            chips: at(IDS),
            ring: lerp(SX[0], SX[1], ramp(i, 0, 4)),
            tag: [SX[cand[1]], "최솟값 후보"],
          },
          {
            chips: liftOf(IDS, IDS[1], dy),
            ring: i >= 5 && i <= 9 ? SX[0] : undefined,
            tag: dy < -1 ? [SX[1], "키"] : undefined,
          }
        )
      );
    }
    sc.push({
      svg: s1[s1.length - 1],
      steps: s1,
      caption:
        "후보 태그는 5a 에 머물고, 삽입 정렬의 5b 는 5a 를 넘지 않고 제자리에 내려앉습니다",
    });

    const s2: string[] = [];
    for (let i = 0; i < 12; i++) {
      s2.push(
        draw(
          {
            chips: at(IDS),
            ring: lerp(SX[1], SX[2], ramp(i, 0, 5)),
            tag: [
              lerp(SX[cand[1]], SX[cand[2]], ramp(i, 6, 11)),
              "최솟값 후보",
            ],
          },
          {
            chips: liftOf(IDS, IDS[2], lerp(0, lift, ramp(i, 0, 5))),
            tag: [SX[2], "키"],
          }
        )
      );
    }
    sc.push({
      svg: s2[s2.length - 1],
      steps: s2,
      caption:
        "훑는 칸이 2 에 닿으면 후보 태그가 2 로 옮겨 가고, 삽입 정렬은 2 를 키로 듭니다",
    });

    const N = 24;
    const [a, b, c] = [9, 9, 6];
    const s3: string[] = [];
    const left = (t: number): Chip[] => {
      const s = Math.sin(Math.PI * t);
      return IDS.map((id, k) => {
        if (k === 0)
          return {
            id,
            x: lerp(SX[0], SX[sel.min], t),
            dy: -Math.round(56 * s),
          };
        if (k === sel.min)
          return {
            id,
            x: lerp(SX[sel.min], SX[0], t),
            dy: -Math.round(108 * s),
          };
        return { id, x: SX[k], dy: 0 };
      });
    };
    const key = IDS[2];
    const [n1, n2] = ins.shifted;
    const right = (i: number): Chip[] => {
      const p1 = Math.min(1, i / a);
      const p2 = Math.min(1, Math.max(0, (i - a) / b));
      const p3 = Math.min(1, Math.max(0, (i - a - b) / c));
      const pos: Record<string, number> = {
        [n1]: lerp(SX[1], SX[2], p1),
        [n2]: lerp(SX[0], SX[1], p2),
      };
      const kx = p2 > 0 ? lerp(SX[1], SX[0], p2) : lerp(SX[2], SX[1], p1);
      return [
        { id: n1, x: pos[n1], dy: 0 },
        { id: n2, x: pos[n2], dy: 0 },
        { id: key, x: kx, dy: lerp(lift, 0, p3) },
      ];
    };
    for (let i = 1; i <= N; i++) {
      s3.push(
        draw(
          { chips: left(i / N) },
          {
            chips: right(i),
            tag: i <= a + b ? [right(i)[2].x, "키"] : undefined,
          }
        )
      );
    }
    sc.push({
      svg: s3[s3.length - 1],
      steps: s3,
      caption:
        "선택 정렬은 5a 가 5b 를 건너뛰어 2 와 자리를 바꾸고, 삽입 정렬은 5b, 5a 를 한 칸씩 밀어냅니다",
    });

    sc.push({
      svg: draw(
        { chips: at(sel.out), note: "5b 가 5a 앞: 순서 뒤집힘" },
        { chips: at(ins.out), note: "5a 가 5b 앞: 순서 유지" }
      ),
      caption: "결과에서 5a 와 5b 의 앞뒤는 선택 정렬에서만 바뀌었습니다",
    });
    return fit(sc);
  },
};
