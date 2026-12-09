import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

const PX = [330, 450, 570];

function pods(ips: string[], on = [true, true, true]): string {
  let g = "";
  PX.forEach((x, i) => {
    g += rect(x, 150, 90, 56, on[i] ? "box" : "off", 6);
    g += text(x + 45, 172, "Pod " + (i + 1), "b");
    g += text(x + 45, 190, ips[i], "sm mut");
    g += text(x + 45, 222, "app=orders-api", "sm mut");
  });
  return g;
}

function svc(hot: boolean) {
  return (
    rect(110, 64, 160, 44, hot ? "cmp" : "box", 6) +
    text(190, 83, "Service orders-api", "b" + (hot ? " hot" : "")) +
    text(190, 100, "가상 IP, 셀렉터 app=orders-api", "sm mut")
  );
}

const fan = PX.map(x => arrow(270, 100, x + 45, 148, "wire hot")).join("");

export const viz: NetViz = {
  title: "Service 가 바뀌는 Pod 앞에 고정 주소를 주는 방식",
  label:
    "Service 가 라벨 셀렉터로 Pod 를 묶어 고정된 이름과 가상 IP 를 주고, ClusterIP, NodePort, LoadBalancer 가 외부에 노출되는 범위가 다른 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    const ipA = ["IP A", "IP B", "IP C"];
    return [
      {
        svg:
          text(16, 24, "클러스터 내부 (ClusterIP)", "h", "start") +
          rect(16, 64, 70, 44, "box", 6) +
          text(51, 90, "호출자", "b") +
          arrow(88, 86, 108, 86, "wire hot") +
          svc(true) +
          fan +
          pods(ipA) +
          text(
            340,
            244,
            "라벨 셀렉터로 Pod 들을 묶어 이름과 가상 IP 하나를 준다",
            "b hot"
          ),
        caption:
          "Pod 의 IP 는 바뀌므로 앞단에 고정된 주소가 필요합니다. Service 가 라벨 셀렉터로 Pod 들을 묶어 하나의 안정된 이름과 가상 IP 를 줍니다.",
      },
      {
        svg:
          text(16, 24, "Pod 2 가 교체되면", "h", "start") +
          svc(false) +
          arrow(270, 100, 495, 148, "wire hot") +
          arrow(270, 100, 375, 148, "wire hot") +
          arrow(270, 100, 615, 148, "wire hot") +
          pods(["IP A", "IP D", "IP C"]) +
          text(340, 244, "Pod IP 는 바뀌어도 Service 주소는 그대로", "b hot"),
        caption:
          "Pod 는 언제든 죽고 교체되는 일회용이고 IP 도 바뀝니다. 호출하는 쪽은 Service 이름만 알면 됩니다.",
      },
      {
        svg:
          text(16, 24, "ClusterIP: 클러스터 내부", "h", "start") +
          rect(16, 64, 70, 44, "box", 6) +
          text(51, 90, "내부 서비스", "b") +
          arrow(88, 86, 108, 86, "wire hot") +
          svc(true) +
          rect(16, 140, 70, 44, "off", 6) +
          text(51, 166, "외부", "b mut") +
          pods(ipA) +
          fan +
          text(
            340,
            244,
            "orders-api.<네임스페이스> 같은 DNS 이름으로 호출",
            "b hot"
          ),
        caption:
          "ClusterIP 는 기본값이고 서비스끼리의 호출에 씁니다. 클러스터 안에서 서비스이름.네임스페이스 DNS 이름으로 부를 수 있습니다.",
      },
      {
        svg:
          text(16, 24, "NodePort: 각 노드의 고정 포트", "h", "start") +
          rect(16, 64, 70, 44, "cmp", 6) +
          text(51, 90, "외부", "b hot") +
          arrow(88, 86, 108, 86, "wire hot") +
          rect(110, 64, 160, 44, "cmp", 6) +
          text(190, 83, "노드 IP : 고정 포트", "b hot") +
          text(190, 100, "Service 로 전달", "sm mut") +
          fan +
          pods(ipA) +
          text(340, 244, "테스트나 외부 로드 밸런서를 직접 붙일 때", "b hot"),
        caption:
          "NodePort 는 각 노드의 고정 포트로 서비스를 노출합니다. 테스트나 외부 LB 를 직접 붙일 때 씁니다.",
      },
      {
        svg:
          text(16, 24, "LoadBalancer: 클라우드 로드 밸런서", "h", "start") +
          rect(16, 64, 70, 44, "cmp", 6) +
          text(51, 90, "외부", "b hot") +
          arrow(88, 86, 108, 86, "wire hot") +
          rect(110, 64, 160, 44, "cmp", 6) +
          text(190, 83, "클라우드 LB", "b hot") +
          text(190, 100, "외부에 바로 노출", "sm mut") +
          fan +
          pods(ipA) +
          text(340, 244, "외부에 바로 노출할 때 쓴다", "b hot"),
        caption:
          "LoadBalancer 는 클라우드 로드 밸런서를 붙여 외부에 바로 노출합니다.",
      },
    ];
  },
};
