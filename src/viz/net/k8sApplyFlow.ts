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

type Box = { x: number; y: number; w: number; h: number; t: string };
const B: Record<string, Box> = {
  kubectl: { x: 16, y: 110, w: 90, h: 36, t: "kubectl" },
  api: { x: 170, y: 110, w: 130, h: 36, t: "kube-apiserver" },
  etcd: { x: 400, y: 30, w: 90, h: 36, t: "etcd" },
  sched: { x: 400, y: 90, w: 130, h: 36, t: "kube-scheduler" },
  ctrl: { x: 400, y: 150, w: 170, h: 36, t: "kube-controller-manager" },
  proxy: { x: 190, y: 226, w: 100, h: 36, t: "kube-proxy" },
  kubelet: { x: 304, y: 226, w: 100, h: 36, t: "kubelet" },
  rt: { x: 418, y: 226, w: 120, h: 36, t: "컨테이너 런타임" },
  pod: { x: 556, y: 226, w: 90, h: 36, t: "Pod" },
};

const mid = (k: string): [number, number] => [
  B[k].x + B[k].w / 2,
  B[k].y + B[k].h / 2,
];

function link(a: string, b: string) {
  const [ax, ay] = mid(a);
  const [bx, by] = mid(b);
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  const cut = (k: string) => {
    const bb = B[k];
    const t = Math.min(
      bb.w / 2 / Math.max(Math.abs(dx), 1e-6),
      bb.h / 2 / Math.max(Math.abs(dy), 1e-6)
    );
    return (t * len + 4) / len;
  };
  const sa = cut(a);
  const sb = 1 - cut(b);
  return line(
    ax + dx * sa,
    ay + dy * sa,
    ax + dx * sb,
    ay + dy * sb,
    "wire faint"
  );
}

type O = {
  hot?: string[];
  under?: string;
  depl?: boolean;
  pod?: "" | "pending" | "assigned";
  podOn?: boolean;
};

function draw(o: O): string {
  const hot = o.hot ?? [];
  let g =
    rect(150, 6, 436, 192, "panel", 8) +
    text(160, 22, "컨트롤 플레인", "h", "start") +
    rect(170, 206, 490, 64, "panel", 8) +
    text(660, 200, "워커 노드", "h", "end");
  for (const [a, b] of [
    ["kubectl", "api"],
    ["api", "etcd"],
    ["api", "sched"],
    ["api", "ctrl"],
    ["api", "kubelet"],
    ["api", "proxy"],
    ["kubelet", "rt"],
    ["rt", "pod"],
  ])
    g += link(a, b);
  g += o.under ?? "";
  if (o.depl) g += chip(538, 48, "Deployment");
  if (o.pod === "pending") g += chip(528, 78, "Pod · 노드 없음", "mut");
  if (o.pod === "assigned") g += chip(528, 78, "Pod · 노드 1");
  for (const k of Object.keys(B)) {
    const b = B[k];
    const on = hot.includes(k) || (k === "pod" && o.podOn);
    g += solid(
      b.x,
      b.y,
      b.w,
      b.h,
      k === "pod" && !o.podOn ? "off" : on ? "cmp" : "box",
      6
    );
    g += text(b.x + b.w / 2, b.y + 22, b.t, "b" + (on ? " hot" : ""));
  }
  return g;
}

const path = (...k: (string | [number, number])[]): [number, number][] =>
  k.map(x => (typeof x === "string" ? mid(x) : x));

const travel = (
  n: number,
  p: [number, number][],
  label: string,
  o: O,
  kind: "hot" | "blue" = "hot"
) =>
  tween(n, t => {
    const [x, y] = along(p, t);
    return draw({ ...o, under: chip(x, y, label, kind) });
  });

export const viz: NetViz = {
  title: "kubectl apply 한 번이 Pod 가 되기까지",
  label:
    "kubectl apply 로 보낸 선언이 kube-apiserver 를 거쳐 etcd 에 저장되고, controller-manager 가 만든 Pod 에 scheduler 가 노드를 배정하면 kubelet 이 CRI 로 런타임을 불러 컨테이너를 띄우는 과정",
  W: 680,
  H: 284,
  scenes(): Scene[] {
    const s1 = [
      ...travel(5, path("kubectl", "api"), "Deployment", {
        hot: ["kubectl", "api"],
      }),
      ...travel(6, path("api", [445, 48], [538, 48]), "Deployment", {
        hot: ["api", "etcd"],
      }),
    ];
    const s2 = travel(7, path("ctrl", "api", [445, 78], [528, 78]), "Pod", {
      hot: ["ctrl", "api"],
      depl: true,
    });
    const s3 = [
      ...travel(
        5,
        path("sched", "api"),
        "노드 1",
        { hot: ["sched", "api"], depl: true, pod: "pending" },
        "blue"
      ),
      draw({ hot: ["sched", "api"], depl: true, pod: "assigned" }),
    ];
    const s4 = travel(6, path("api", "kubelet"), "Pod · 노드 1", {
      hot: ["api", "kubelet"],
      depl: true,
      pod: "assigned",
    });
    const base: O = { depl: true, pod: "assigned" };
    const s5 = [
      ...travel(4, path("kubelet", "rt"), "CRI", {
        ...base,
        hot: ["kubelet", "rt"],
      }),
      ...travel(4, path("rt", "pod"), "컨테이너", {
        ...base,
        hot: ["rt", "pod"],
      }),
      draw({ ...base, hot: ["rt", "pod"], podOn: true }),
    ];
    const watchers = ["ctrl", "sched", "kubelet", "proxy"];
    const s6 = tween(8, t => {
      const u = t < 0.5 ? t * 2 : 2 - t * 2;
      let under = "";
      for (const k of watchers) {
        const [x, y] = along(path(k, "api"), u);
        under += circle(x, y, 5, "bluebox");
      }
      const [x, y] = along(path("api", [445, 48]), u);
      under += circle(x, y, 5, "act");
      return draw({ ...base, hot: ["api"], podOn: true, under });
    });
    return [
      scene(
        s1,
        "kubectl apply 로 보낸 선언이 apiserver 를 거쳐 etcd 에 저장됩니다."
      ),
      scene(
        s2,
        "controller-manager 가 ReplicaSet 을 거쳐 Pod 를 만들어 기록하지만 아직 노드가 없습니다."
      ),
      scene(
        s3,
        "scheduler 가 노드 없는 Pod 를 찾아 노드 1 을 정해 기록합니다."
      ),
      scene(s4, "그 노드의 kubelet 이 변화를 보고 Pod 를 넘겨받습니다."),
      scene(s5, "kubelet 이 CRI 로 런타임에 요청해 컨테이너를 띄웁니다."),
      scene(s6, "컴포넌트는 서로 부르지 않고 모두 apiserver 만 바라봅니다."),
    ];
  },
};
