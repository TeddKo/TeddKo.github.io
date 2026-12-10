import {
  circle,
  line,
  path,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { along, chip, scene, solid } from "./k8sKit.ts";

const PODX = 505;
const PODY = [30, 80, 130, 180];
const podMid = (i: number): [number, number] => [PODX + 75, PODY[i] + 20];
const SVC: [number, number] = [380, 125];
const OUT: [number, number] = [45, 125];
const ENTRY: [number, number] = [272, 125];
const LBP: [number, number] = [150, 125];
const INNER: [number, number] = [268, 195];

type Pod = { s: number; ip: string };
type O = {
  pods?: Pod[];
  wires?: number[];
  under?: string;
  entry?: string;
  lb?: string;
  out?: boolean;
  inner?: boolean;
  hot?: boolean;
};

const normal: Pod[] = [
  { s: 1, ip: "IP A" },
  { s: 1, ip: "IP B" },
  { s: 1, ip: "IP C" },
];

function draw(o: O): string {
  const pods = o.pods ?? normal;
  let g =
    rect(215, 10, 455, 226, "panel", 8) +
    text(228, 28, "클러스터", "h", "start");
  for (const i of o.wires ?? [])
    g += line(430, 125, PODX, podMid(i)[1], "wire hot");
  if (o.entry)
    g +=
      line(80, 125, 222, 125, "wire hot") +
      line(322, 125, 330, 125, "wire hot");
  if (o.inner) g += line(310, 195, 360, 142, "wire hot");
  g += o.under ?? "";
  if (o.out) g += solid(10, 103, 70, 44, "box") + text(45, 130, "외부", "b");
  if (o.lb)
    g += solid(100, 103, 100, 44, "cmp") + text(150, 130, o.lb, "b hot");
  if (o.entry)
    g += solid(222, 103, 100, 44, "cmp") + text(272, 130, o.entry, "b hot");
  if (o.inner)
    g += solid(228, 177, 80, 36, "box") + text(268, 200, "내부 서비스", "b");
  g +=
    solid(330, 103, 100, 44, o.hot ? "cmp" : "box") +
    text(380, 123, "Service", "b" + (o.hot ? " hot" : "")) +
    text(380, 139, "가상 IP", "sm mut");
  pods.forEach((p, i) => {
    if (p.s <= 0.02) return;
    const h = 40 * p.s;
    g += solid(PODX, PODY[i] + (40 - h) / 2, 150, h, "box");
    if (p.s > 0.6)
      g +=
        text(PODX + 10, PODY[i] + 17, "Pod " + (i + 1), "b", "start") +
        text(PODX + 140, PODY[i] + 17, p.ip, "sm mut", "end") +
        text(PODX + 10, PODY[i] + 32, "app=orders-api", "sm mut", "start");
  });
  g +=
    rect(PODX, PODY[3], 150, 40, "off", 6) +
    text(PODX + 10, PODY[3] + 17, "Pod 4", "b mut", "start") +
    text(PODX + 140, PODY[3] + 17, "IP E", "sm mut", "end") +
    text(PODX + 10, PODY[3] + 32, "app=batch", "sm mut", "start");
  return g;
}

const dot = (p: [number, number], cls = "act") => circle(p[0], p[1], 6, cls);

/** 요청 점들이 경로를 시차를 두고 지난다. u 는 전체 진행도. */
function stream(
  n: number,
  routes: [number, number][][],
  o: (u: number) => O,
  lag = 0.3
) {
  return tween(n, t => {
    let under = "";
    routes.forEach((r, i) => {
      const u = t * (1 + lag * (routes.length - 1)) - i * lag;
      if (u > 0 && u < 1) under += dot(along(r, u));
    });
    const base = o(t);
    return draw({ ...base, under: under + (base.under ?? "") });
  });
}

export const viz: NetViz = {
  title: "Service 가 바뀌는 Pod 앞에 고정 주소를 주는 방식",
  label:
    "Service 가 라벨 셀렉터로 Pod 를 묶어 가상 IP 를 주고, Pod 가 교체되어도 주소가 같으며, ClusterIP 는 클러스터 안에서만 NodePort 와 LoadBalancer 는 외부에서 들어오는 과정",
  W: 680,
  H: 246,
  scenes(): Scene[] {
    const toPod = (i: number): [number, number][] => [SVC, podMid(i)];
    const s1 = tween(9, t => {
      let under = "";
      for (const i of [0, 1, 2])
        under += dot(along(toPod(i), Math.min(1, t * 1.2)), "bluebox");
      under += dot(along(toPod(3), 0.5 * Math.sin(Math.PI * t)), "off");
      return draw({ wires: t >= 0.85 ? [0, 1, 2] : [], under, hot: true });
    });
    const calls = [0, 1, 2].map(
      i => [INNER, SVC, podMid(i)] as [number, number][]
    );
    const s2 = stream(9, calls, () => ({
      wires: [0, 1, 2],
      hot: true,
      inner: true,
    }));
    const swap = (s: number, ip: string): Pod[] => [
      { s: 1, ip: "IP A" },
      { s, ip },
      { s: 1, ip: "IP C" },
    ];
    const s3 = [
      ...tween(4, t =>
        draw({
          pods: swap(1 - t, "IP B"),
          wires: [0, 2],
          hot: true,
          inner: true,
        })
      ),
      ...tween(4, t =>
        draw({
          pods: swap(t, "IP D"),
          wires: [0, 1, 2],
          hot: true,
          inner: true,
        })
      ),
      ...stream(6, [[INNER, SVC, podMid(1)]], () => ({
        pods: swap(1, "IP D"),
        wires: [0, 1, 2],
        hot: true,
        inner: true,
      })),
    ];
    const s4 = [
      ...tween(6, t =>
        draw({
          wires: [0, 1, 2],
          hot: true,
          inner: true,
          out: true,
          under:
            dot(along([INNER, SVC, podMid(2)], t)) +
            dot(along([OUT, [205, 125]], Math.min(1, t * 1.2)), "bluebox"),
        })
      ),
      ...tween(5, t =>
        draw({
          wires: [0, 1, 2],
          hot: true,
          inner: true,
          out: true,
          under:
            dot(along([[205, 125], OUT], t), "bluebox") +
            text(205, 118, "✕", "b hot"),
        })
      ),
    ];
    const enter = (label: string, lb?: string) => {
      const head: [number, number][] = lb
        ? [OUT, LBP, ENTRY, SVC]
        : [OUT, ENTRY, SVC];
      return stream(
        8,
        [0, 1, 2].map(i => [...head, podMid(i)]),
        () => ({ wires: [0, 1, 2], hot: true, out: true, entry: label, lb }),
        0.2
      );
    };
    return [
      scene(
        s1,
        "Service 는 라벨 셀렉터로 Pod 들을 묶어 가상 IP 를 줍니다.",
        100
      ),
      scene(s2, "호출은 Service 로 들어가 묶인 Pod 중 하나에 닿습니다.", 85),
      scene(
        s3,
        "Pod 가 교체되어 IP 가 바뀌어도 호출하는 주소는 그대로입니다.",
        100
      ),
      scene(s4, "ClusterIP 는 클러스터 안의 호출만 받고 외부는 막힙니다.", 85),
      scene(
        enter("노드 고정 포트"),
        "NodePort 는 각 노드의 고정 포트로 외부 요청을 받습니다.",
        100
      ),
      scene(
        enter("노드 고정 포트", "클라우드 LB"),
        "LoadBalancer 는 클라우드 로드 밸런서를 앞에 붙입니다.",
        100
      ),
    ];
  },
};
