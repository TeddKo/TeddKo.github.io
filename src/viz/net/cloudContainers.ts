import {
  arrow,
  lerp,
  rect,
  text,
  tween,
  type NetViz,
  type Scene,
} from "./svg.ts";
import { chip, dot, head, mix, mk, nb, type P } from "./cloudKit.ts";

const TY = [56, 120, 184];
const REG = ["ECR", "ACR", "Artifact Registry"];
const K8S = ["EKS", "AKS", "GKE"];
const MAN = ["ECS", "Container Apps", "Cloud Run"];
const CFG = ["task definition", "app", "service"];

const flow = (a: P, b: P, t: number) =>
  t > 0 && t < 1
    ? dot(mix(a, b, t)) + dot(mix(a, b, Math.max(0, t - 0.2)), "bluebox")
    : "";

const pipe = (a: number, b: number) =>
  head("레지스트리에서 클러스터로") +
  TY.map(
    y =>
      arrow(125, 120, 195, y, "wire faint") +
      arrow(345, y, 445, y, "wire faint")
  ).join("") +
  TY.map(y => flow([128, 120], [192, y], a) + flow([348, y], [442, y], b)).join(
    ""
  ) +
  nb(70, 120, 110, 50, "Docker 이미지") +
  REG.map((n, i) => nb(270, TY[i], 150, 40, n, a === 1 ? "cmp" : "box")).join(
    ""
  ) +
  K8S.map((n, i) => nb(500, TY[i], 110, 40, n, b === 1 ? "cmp" : "box")).join(
    ""
  );

const manifest = (t: number) =>
  head("클러스터에 이미지와 매니페스트") +
  TY.map(y => arrow(140, 120, 440, y, "wire faint")).join("") +
  TY.map(y => flow([145, 120], [436, y], t)).join("") +
  nb(80, 120, 120, 50, "매니페스트", "bluebox", "b inv") +
  K8S.map((n, i) =>
    nb(500, TY[i], 110, 40, n, t === 1 ? "act" : "cmp", t === 1 ? "b inv" : "b")
  ).join("") +
  TY.map(y => chip([610, y], "이미지")).join("");

const managed = (t: number, c: number) =>
  head("컨테이너만 올려 굴리기") +
  TY.map(y => arrow(150, 120, 400, y, "wire faint")).join("") +
  TY.map(y => flow([160, 120], [395, y], t)).join("") +
  nb(80, 120, 130, 50, "컨테이너 이미지") +
  MAN.map((n, i) => nb(520, TY[i], 190, 40, n, t === 1 ? "cmp" : "box")).join(
    ""
  ) +
  (c > 0
    ? CFG.map((n, i) =>
        chip(
          [lerp(220, 350, c), TY[i]],
          n,
          ["cmp", "bluebox", "act"][i],
          i ? "sm b inv" : "sm b hot"
        )
      ).join("")
    : "");

const MV = [
  ["컨테이너 이미지", true],
  ["쿠버네티스 매니페스트", true],
  ["관리형 실행 모델", false],
] as const;

const move = (t: number, back: number) =>
  head("다른 클라우드로 옮기면") +
  rect(20, 40, 200, 170, "panel", 8) +
  text(120, 58, "지금 클라우드", "sm mut") +
  rect(460, 40, 200, 170, "panel", 8) +
  text(560, 58, "옮길 클라우드", "sm mut") +
  MV.map(([n, ok], i) => {
    const y = 90 + i * 45;
    const reach = ok ? t : t * 0.45 * (1 - back);
    const x = 120 + 440 * reach;
    return chip([x, y], n, ok ? "cmp" : "off", ok ? "sm b hot" : "sm b mut");
  }).join("");

export const viz: NetViz = {
  title: "컨테이너 이미지는 이식되고 실행 모델은 갈립니다",
  label:
    "Docker 이미지를 ECR, ACR, Artifact Registry 어디로든 올리고 EKS, AKS, GKE 쿠버네티스나 ECS, Container Apps, Cloud Run 으로 굴리며, 이미지와 쿠버네티스 매니페스트까지만 이식되는 구조",
  W: 680,
  H: 230,
  scenes(): Scene[] {
    return [
      mk(
        "같은 Docker 이미지가 레지스트리를 거쳐 EKS, AKS, GKE 로 갑니다.",
        [...tween(5, t => pipe(t, 0)), ...tween(5, t => pipe(1, t))],
        200
      ),
      mk(
        "EKS, AKS, GKE 에는 이미지와 매니페스트가 그대로 갑니다.",
        tween(8, manifest),
        200
      ),
      mk(
        "컨테이너만 올리는 서비스는 서비스마다 다른 설정이 따라붙습니다.",
        [...tween(5, t => managed(t, 0)), ...tween(5, c => managed(1, c))],
        200
      ),
      mk(
        "이미지와 매니페스트는 따라가고 관리형 실행 모델은 남습니다.",
        [...tween(5, t => move(t, 0)), ...tween(3, t => move(1, t))],
        220
      ),
    ];
  },
};
