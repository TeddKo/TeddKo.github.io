import {
  circle,
  line,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, chip, scene, solid } from "./k8sKit.ts";

export const TARGET = 70;
export const MIN = 2;
export const MAX = 6;
/** desiredReplicas = ceil[currentReplicas × (현재 지표값 / 목표 지표값)], 정수 연산으로 부동소수 오차를 피한다. */
export const desired = (replicas: number, current: number, target = TARGET) =>
  Math.min(MAX, Math.max(MIN, Math.ceil((replicas * current) / target)));

const GY = 222;
const SC = 0.9;
const px = (i: number) => 40 + i * 90;
const MS: [number, number] = [76, 34];
const HPA: [number, number] = [250, 34];
const DEP: [number, number] = [419, 34];

type Pod = { s: number; cpu: number; off?: boolean };
type O = {
  pods: Pod[];
  under?: string;
  hpa?: boolean;
  head: string;
  calc?: string;
  off?: boolean;
};

function draw(o: O): string {
  let g = text(664, 24, o.head, "b hot", "end");
  g += o.under ?? "";
  g +=
    solid(16, 16, 120, 36, "box") +
    text(76, 39, "Metrics Server", "b") +
    line(136, 34, 210, 34, "wire") +
    text(173, 28, "15초", "sm mut") +
    solid(210, 16, 80, 36, o.hpa ? "cmp" : o.off ? "off" : "box") +
    text(250, 39, "HPA", "b" + (o.hpa ? " hot" : "")) +
    line(290, 34, 364, 34, "wire") +
    solid(364, 16, 110, 36, "box") +
    text(419, 39, "Deployment", "b");
  if (o.calc) g += text(340, 84, o.calc, "b hot");
  for (let i = 0; i < MAX; i++) g += rect(px(i), GY - 108, 64, 108, "soft", 6);
  const tY = GY - TARGET * SC;
  g +=
    line(px(0) - 12, tY, px(MAX - 1) + 76, tY, "wire dash hot") +
    text(px(MAX - 1) + 80, tY + 4, "목표 " + TARGET + "%", "sm hot", "start");
  o.pods.forEach((p, i) => {
    if (p.s <= 0.02) return;
    const h = Math.min(108, p.cpu * SC) * p.s;
    g += solid(px(i), GY - 108, 64, 108, p.off ? "off" : "box");
    if (!p.off)
      g += rect(
        px(i) + 6,
        GY - h,
        52,
        h,
        p.cpu > TARGET ? "act" : "bluebox",
        3
      );
    g += text(
      px(i) + 32,
      GY + 16,
      p.off ? "requests 없음" : Math.round(p.cpu) + "%",
      "b" + (p.off ? " mut" : "")
    );
  });
  g += text(664, GY + 16, "최소 " + MIN + " · 최대 " + MAX, "sm mut", "end");
  return g;
}

const pods = (n: number, cpu: number | number[]): Pod[] =>
  Array.from({ length: n }, (_, i) => ({
    s: 1,
    cpu: Array.isArray(cpu) ? cpu[i] : cpu,
  }));
const msToHpa = (t: number) => circle(...along([MS, HPA], t), 6, "act");

export const viz: NetViz = {
  title: "HPA 가 복제본 수를 계산하는 방식",
  label:
    "Metrics Server 의 CPU 지표를 HPA 가 15초 간격으로 읽고 desiredReplicas 공식으로 복제본을 늘리고 줄이며, 최소 2 아래로는 줄이지 않고 requests 없는 컨테이너가 있으면 CPU 사용률 지표로 동작하지 않는 과정",
  W: 680,
  H: 248,
  scenes(): Scene[] {
    const head1 = "예시: 평균 CPU 105%";
    const s1 = tween(9, t =>
      draw({
        pods: pods(2, 105 * t),
        under: msToHpa(t),
        head: head1,
        hpa: t > 0.8,
      })
    );
    const s2 = [
      ...tween(5, t => {
        const [x, y] = along([HPA, DEP], t);
        return draw({
          pods: pods(2, 105),
          under: chip(x, y, "3"),
          hpa: true,
          head: head1,
          calc: "ceil(2 × 105/70) = " + desired(2, 105),
        });
      }),
      ...tween(5, t =>
        draw({
          pods: [
            { s: 1, cpu: 105 - 35 * t },
            { s: 1, cpu: 105 - 35 * t },
            { s: t, cpu: 105 - 35 * t },
          ],
          head: head1,
          calc: "ceil(2 × 105/70) = " + desired(2, 105),
        })
      ),
    ];
    const three = (c: number) => pods(3, c);
    const s3 = tween(7, t =>
      draw({
        pods: three(70),
        under: msToHpa(t),
        hpa: t > 0.8,
        head: "평균 CPU 70%",
        calc: "ceil(3 × 70/70) = " + desired(3, 70),
      })
    );
    const s4 = [
      ...tween(5, t =>
        draw({
          pods: three(70 - 35 * t),
          under: msToHpa(t),
          head: "예시: 평균 CPU 35%",
        })
      ),
      ...tween(5, t =>
        draw({
          pods: [
            { s: 1, cpu: 35 + 17.5 * t },
            { s: 1, cpu: 35 + 17.5 * t },
            { s: 1 - t, cpu: 35 },
          ],
          hpa: true,
          head: "예시: 평균 CPU 35%",
          calc: "ceil(3 × 35/70) = " + desired(3, 35),
        })
      ),
    ];
    const s5 = [
      ...tween(5, t =>
        draw({
          pods: pods(2, 52.5 - 42.5 * t),
          under: msToHpa(t),
          head: "평균 CPU 10%",
        })
      ),
      ...tween(5, t => {
        const raw = Math.ceil((2 * 10) / TARGET);
        const [x, y] = along([HPA, [HPA[0] + 90, 60]], t);
        return draw({
          pods: pods(2, 10),
          hpa: true,
          under: chip(
            x,
            y,
            t < 0.7 ? String(raw) : String(desired(2, 10)),
            "hot"
          ),
          head: "평균 CPU 10%",
          calc: "ceil(2 × 10/70) = " + raw + " → 최소 " + MIN,
        });
      }),
    ];
    const bare: Pod[] = [
      { s: 1, cpu: 0, off: true },
      { s: 1, cpu: 0, off: true },
    ];
    const s6 = [
      ...tween(6, t =>
        draw({ pods: bare, under: msToHpa(t), head: "requests 없음" })
      ),
      ...tween(5, t => {
        const [x, y] = along([HPA, [HPA[0], 84]], t);
        return draw({
          pods: bare,
          off: true,
          under: chip(x, y, "÷ requests ?", "mut"),
          head: "requests 없음",
        });
      }),
    ];
    return [
      scene(
        s1,
        "Metrics Server 의 CPU 지표를 HPA 가 15초 간격으로 읽습니다.",
        100
      ),
      scene(s2, "계산값 3 으로 복제본이 늘어 사용률이 내려갑니다.", 100),
      scene(
        s3,
        "사용률이 목표와 같으면 계산값 3 이라 복제본은 그대로입니다.",
        100
      ),
      scene(s4, "부하가 줄면 같은 식으로 복제본도 줄어듭니다.", 100),
      scene(s5, "계산값이 1 이어도 minReplicas 2 에서 멈춥니다.", 100),
      scene(
        s6,
        "requests 없는 컨테이너가 있으면 HPA 는 CPU 사용률 지표로 동작하지 않습니다.",
        100
      ),
    ];
  },
};
