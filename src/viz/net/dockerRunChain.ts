import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  tc = "b"
) => rect(x, y, w, h, cls, 6) + text(x + w / 2, y + h / 2 + 4, label, tc);

const NAMES = [
  "docker CLI",
  "dockerd",
  "containerd",
  "runc",
  "컨테이너 프로세스",
];
const BX = (i: number) => 20 + i * 135;

function chain(hot: number, detail: string[], arrows: number): string {
  let g = "";
  NAMES.forEach((n, i) => {
    const last = i === 4;
    g += box(
      BX(i),
      40,
      110,
      56,
      n,
      i === hot ? "cmp" : last && hot === 4 ? "act" : "box",
      i === hot ? "b hot" : "b"
    );
    if (i < 4)
      g += arrow(
        BX(i) + 112,
        68,
        BX(i + 1) - 2,
        68,
        i < arrows ? "wire hot" : "wire faint"
      );
  });
  detail.forEach(
    (d, i) => (g += text(340, 150 + i * 24, d, i === 0 ? "b hot" : "sm"))
  );
  return g;
}

function registry(): string {
  let g =
    rect(20, 40, 200, 110, "cmp", 6) + text(120, 66, "레지스트리", "b hot");
  g +=
    text(120, 92, "Docker Hub", "sm") +
    text(120, 110, "GitHub Container Registry", "sm") +
    text(120, 128, "클라우드 사업자의 레지스트리", "sm");
  ["Docker", "Podman", "쿠버네티스"].forEach((n, i) => {
    g +=
      box(440, 30 + i * 52, 200, 40, n, "box") +
      arrow(222, 95, 438, 50 + i * 52, "wire blue");
  });
  g += text(330, 22, "docker push / pull (OCI 이미지)", "sm blue");
  return (
    g + text(340, 232, "같은 OCI 이미지를 어디서든 그대로 돌립니다", "b hot")
  );
}

export const viz: NetViz = {
  title: "docker run 한 줄은 dockerd, containerd, runc 를 거쳐 프로세스가 된다",
  label:
    "docker CLI 요청이 dockerd, containerd, runc 를 거쳐 컨테이너 프로세스가 되고, OCI 표준 덕에 같은 이미지를 Docker, Podman, 쿠버네티스가 돌리는 과정",
  W: 680,
  H: 260,
  scenes(): Scene[] {
    return [
      {
        svg: chain(-1, ["docker run 한 줄 뒤에는 여러 단계가 있습니다"], 0),
        caption: "docker run 한 줄 뒤에는 여러 단계가 있습니다.",
      },
      {
        svg: chain(1, ["CLI 가 dockerd 에 요청을 보냅니다"], 1),
        caption: "CLI 는 dockerd 에 요청을 보냅니다.",
      },
      {
        svg: chain(
          2,
          [
            "dockerd 는 이미지와 컨테이너 수명 관리를 containerd 에 맡깁니다",
            "containerd: OCI 스펙을 지원하는 데몬, 2019년 2월 28일 CNCF graduated",
          ],
          2
        ),
        caption:
          "dockerd 는 이미지와 컨테이너 수명 관리를 containerd 에 맡깁니다. containerd 는 2019년 2월 28일에 CNCF graduated 프로젝트가 되었고 GKE, EKS, AKS 같은 쿠버네티스 서비스들이 채택한 것으로 소개됩니다.",
      },
      {
        svg: chain(
          3,
          [
            "containerd 가 프로세스를 만드는 일을 runc 같은 OCI 런타임에 넘깁니다",
            "runc 는 OCI 런타임 스펙을 구현한 런타임",
          ],
          3
        ),
        caption:
          "containerd 는 실제 컨테이너 프로세스를 만드는 일을 runc 같은 OCI 런타임에 넘깁니다.",
      },
      {
        svg: chain(
          4,
          [
            "번들 설정을 읽어 프로세스를 만듭니다",
            "실행할 프로세스 · 마운트 · namespace · cgroup",
          ],
          4
        ),
        caption:
          "OCI 런타임 스펙은 번들에 어떤 설정(실행할 프로세스, 마운트, namespace, cgroup 등)이 들어가는지를 규정하고, runc 는 그 스펙을 구현합니다.",
      },
      {
        svg: registry(),
        caption:
          "Open Container Initiative 가 이미지 포맷과 런타임 스펙을 정의하기 때문에 Docker 로 만든 이미지를 Podman 이나 쿠버네티스에서 그대로 돌립니다. 이미지는 레지스트리에 push 하고 pull 합니다.",
      },
    ];
  },
};
