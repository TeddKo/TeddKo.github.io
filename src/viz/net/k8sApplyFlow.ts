import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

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

const mid = (k: string) => [B[k].x + B[k].w / 2, B[k].y + B[k].h / 2];

function link(a: string, b: string, cls: string) {
  const [ax, ay] = mid(a);
  const [bx, by] = mid(b);
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  const cut = (k: string, s: number) => {
    const bb = B[k];
    const t = Math.min(
      bb.w / 2 / Math.max(Math.abs(dx), 1e-6),
      bb.h / 2 / Math.max(Math.abs(dy), 1e-6)
    );
    return (t * len + 4) * s;
  };
  const sa = cut(a, 1) / len;
  const sb = 1 - cut(b, 1) / len;
  return arrow(ax + dx * sa, ay + dy * sa, ax + dx * sb, ay + dy * sb, cls);
}

function draw(
  hot: string[],
  links: [string, string, string][],
  note: string,
  podOn = false
): string {
  let g =
    rect(150, 6, 436, 192, "panel", 8) +
    text(160, 22, "컨트롤 플레인", "h", "start") +
    rect(170, 206, 490, 64, "panel", 8) +
    text(660, 200, "워커 노드", "h", "end");
  for (const k of Object.keys(B)) {
    const b = B[k];
    const on = hot.includes(k) || (k === "pod" && podOn);
    g += rect(
      b.x,
      b.y,
      b.w,
      b.h,
      k === "pod" && !podOn ? "off" : on ? "cmp" : "box",
      6
    );
    g += text(b.x + b.w / 2, b.y + 22, b.t, "b" + (on ? " hot" : ""));
  }
  for (const [a, b, c] of links) g += link(a, b, c);
  return g + text(340, 292, note, "b hot");
}

export const viz: NetViz = {
  title: "kubectl apply 한 번이 Pod 가 되기까지",
  label:
    "kubectl apply 가 kube-apiserver 와 etcd 에 저장되고 scheduler 가 노드를 배정하면 kubelet 이 컨테이너 런타임으로 Pod 를 띄우는 과정",
  W: 680,
  H: 310,
  scenes(): Scene[] {
    return [
      {
        svg: draw(
          ["kubectl", "api"],
          [["kubectl", "api", "wire hot"]],
          "모든 요청은 kube-apiserver 로"
        ),
        caption:
          "kubectl apply 로 선언을 보내면 요청은 Kubernetes HTTP API 를 노출하는 kube-apiserver 로 들어갑니다.",
      },
      {
        svg: draw(
          ["api", "etcd"],
          [["api", "etcd", "wire hot"]],
          "etcd 에는 apiserver 만 접근합니다"
        ),
        caption:
          "apiserver 가 오브젝트를 일관성 있는 키-값 저장소인 etcd 에 저장합니다.",
      },
      {
        svg: draw(
          ["api", "ctrl"],
          [["ctrl", "api", "wire blue"]],
          "controller-manager: Deployment 에서 ReplicaSet, Pod 생성"
        ),
        caption:
          "Deployment 로 배포하면 kube-controller-manager 의 컨트롤러가 ReplicaSet 과 Pod 오브젝트를 만들어 기록합니다. 이 Pod 는 아직 노드가 없습니다.",
      },
      {
        svg: draw(
          ["sched", "api"],
          [["sched", "api", "wire blue"]],
          "scheduler: 노드 없는 Pod 발견, 노드 배정"
        ),
        caption:
          "kube-scheduler 는 apiserver 를 감시하다가 노드에 배정되지 않은 Pod 를 발견하고 적절한 노드를 정해 기록합니다.",
      },
      {
        svg: draw(
          ["kubelet", "api"],
          [["kubelet", "api", "wire blue"]],
          "kubelet: 내 노드에 배정된 Pod 발견"
        ),
        caption:
          "배정된 노드의 kubelet 이 이 변화를 보고, 자기 노드에서 Pod 와 컨테이너가 실행되도록 맡습니다.",
      },
      {
        svg: draw(
          ["kubelet", "rt", "pod"],
          [
            ["kubelet", "rt", "wire hot"],
            ["rt", "pod", "wire hot"],
          ],
          "CRI 로 런타임에 요청, 컨테이너 시작",
          true
        ),
        caption:
          "kubelet 은 CRI 로 컨테이너 런타임에 요청해 컨테이너를 띄웁니다. containerd 나 CRI-O 처럼 CRI 를 구현한 런타임이면 꽂을 수 있습니다.",
      },
      {
        svg: draw(
          ["api", "ctrl", "proxy"],
          [
            ["ctrl", "api", "wire blue"],
            ["proxy", "api", "wire blue"],
          ],
          "컴포넌트끼리는 직접 대화하지 않고 apiserver 만 봅니다",
          true
        ),
        caption:
          "controller-manager 는 컨트롤러들을 실행하고, kube-proxy 는 Service 용 네트워크 규칙을 노드에 유지합니다. 모두 apiserver 하나만 바라봅니다.",
      },
    ];
  },
};
