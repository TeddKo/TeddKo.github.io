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

const XS = [20, 240, 460];
const CW = 200;
const HW = (label: string) => box(20, 230, 640, 28, label, "off");

function vm(): string {
  let g = "";
  XS.forEach((x, i) => {
    g +=
      rect(x, 20, CW, 166, "soft", 6) +
      text(x + 12, 38, "VM " + (i + 1), "sm mut", "start");
    g += box(x + 30, 48, 140, 40, "앱");
    g += rect(x + 30, 96, 140, 80, "box", 6);
    g +=
      text(x + 100, 132, "게스트 OS", "b") +
      text(x + 100, 150, "자기 커널 포함", "sm mut");
  });
  return (
    g +
    box(20, 194, 640, 28, "하이퍼바이저 (하드웨어 가상화)", "cmp") +
    HW("하드웨어")
  );
}

function containers(
  cls: string,
  kernel: string,
  kcls: string,
  note: string,
  noteHot: boolean
): string {
  let g = "";
  XS.forEach((x, i) => {
    g +=
      rect(x, 36, CW, 94, cls, 6) +
      text(x + 12, 52, "컨테이너 " + (i + 1), "sm mut", "start");
    g += box(x + 30, 64, 140, 56, "앱");
  });
  g += box(20, 138, 640, 26, "Docker Engine", "box");
  g += box(20, 172, 640, 50, kernel, kcls, kcls === "act" ? "inv b" : "b");
  return g + HW("하드웨어") + text(340, 282, note, noteHot ? "b hot" : "b");
}

function desktop(): string {
  let g = "";
  XS.forEach((x, i) => {
    g +=
      rect(x, 36, CW, 94, "box", 6) +
      text(x + 12, 52, "컨테이너 " + (i + 1), "sm mut", "start");
    g += box(x + 30, 64, 140, 56, "앱");
  });
  g += box(20, 138, 640, 48, "리눅스 VM 의 리눅스 커널", "cmp");
  g += box(20, 192, 640, 30, "macOS / Windows", "box");
  return (
    g +
    HW("하드웨어") +
    text(340, 282, "리눅스 이미지는 리눅스 커널 위에서만 돕니다", "b hot")
  );
}

function pid(): string {
  let g =
    rect(20, 24, 290, 200, "soft", 6) +
    text(36, 44, "호스트에서 본 프로세스", "h", "start");
  const rows: [string, string][] = [
    ["systemd", "box"],
    ["dockerd", "box"],
    ["앱 (컨테이너 안에서 도는 프로세스)", "cmp"],
    ["다른 컨테이너의 앱", "box"],
  ];
  rows.forEach(
    ([l, c], i) =>
      (g += box(36, 58 + i * 42, 258, 32, l, c, c === "cmp" ? "b hot" : "b"))
  );
  g +=
    rect(380, 24, 280, 200, "soft", 6) +
    text(396, 44, "컨테이너 안에서 ps", "h", "start");
  g += box(396, 100, 248, 44, "PID 1   앱", "cmp", "mono b hot");
  g +=
    arrow(296, 148, 394, 124, "wire hot") +
    text(345, 112, "PID namespace", "sm hot");
  return (
    g +
    text(340, 262, "컨테이너 안에는 자기 namespace 의 프로세스만 보입니다", "b")
  );
}

function net(): string {
  let g = "";
  [40, 380].forEach((x, i) => {
    g +=
      rect(x, 24, 260, 170, "soft", 6) +
      text(
        x + 14,
        44,
        "컨테이너 " + (i + 1) + " 의 network namespace",
        "sm mut",
        "start"
      );
    g += box(x + 30, 60, 200, 40, "eth0 (자기 장치)", "box", "mono b");
    g += box(x + 30, 112, 200, 40, "포트 공간 :8080", "cmp", "mono b hot");
  });
  return (
    g +
    text(
      340,
      232,
      "같은 호스트 커널 위, 컨테이너마다 따로 나뉜 네트워크 자원",
      "b"
    )
  );
}

function cgroup(): string {
  let g = text(
    20,
    36,
    "docker run --memory=512m --cpus=1.5",
    "mono b",
    "start"
  );
  g += arrow(150, 46, 150, 76, "wire hot");
  g +=
    rect(20, 80, 290, 96, "cmp", 6) +
    text(36, 100, "호스트에 있는 그 컨테이너의 cgroup 값", "sm b hot", "start");
  g +=
    text(36, 130, "memory 한도 = 512m", "mono b", "start") +
    text(36, 156, "cpu 한도 = 1.5 코어", "mono b", "start");
  g += arrow(312, 128, 388, 128, "wire hot");
  g +=
    rect(390, 80, 270, 96, "box", 6) + text(525, 112, "컨테이너 프로세스", "b");
  g +=
    text(525, 136, "쓸 수 있는 양이 제한됨", "sm mut") +
    text(525, 156, "(보이는 범위는 namespace 몫)", "sm mut");
  return g + text(340, 232, "cgroup 은 쓸 수 있는 양을 제한합니다", "b");
}

function oom(): string {
  let g = text(20, 40, "호스트 메모리가 부족합니다", "h", "start");
  g += box(20, 60, 100, 44, "dockerd", "off");
  g += box(120, 60, 180, 44, "컨테이너 A", "cmp", "b hot");
  g += box(300, 60, 180, 44, "컨테이너 B", "cmp", "b hot");
  g += box(480, 60, 180, 44, "컨테이너 C", "act", "inv b");
  g += text(70, 124, "OOM 우선순위", "sm mut") + text(70, 140, "낮춤", "sm b");
  g +=
    text(300, 124, "컨테이너의 OOM 우선순위", "sm mut") +
    text(300, 140, "낮추지 않음", "sm b");
  g +=
    arrow(570, 190, 570, 110, "wire hot") +
    text(570, 208, "커널이 OOM 으로 종료", "sm b hot");
  return (
    g +
    text(
      20,
      262,
      "JVM 앱은 컨테이너 메모리 제한과 힙 설정을 같이 봅니다",
      "b",
      "start"
    )
  );
}

export const viz: NetViz = {
  title:
    "컨테이너는 호스트 커널을 공유하는 프로세스에 namespace 와 cgroup 을 붙인 것",
  label:
    "VM 은 게스트 커널을 따로 갖고 컨테이너는 호스트 커널을 공유하며, namespace 로 보이는 범위를, cgroup 으로 자원 양을 제한하는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      {
        svg: vm(),
        caption:
          "VM 은 하이퍼바이저가 하드웨어를 가상화하고 그 위에 게스트 OS 를 통째로 올립니다.",
      },
      {
        svg: containers(
          "box",
          "호스트 OS 커널 (하나를 공유)",
          "cmp",
          "게스트 커널이 없어 가볍고 빨리 뜹니다",
          false
        ),
        caption:
          "컨테이너에는 게스트 커널이 없습니다. 호스트 커널 위에서 격리된 프로세스로 돕니다.",
      },
      {
        svg: containers(
          "cmp",
          "커널 취약점 하나",
          "act",
          "커널이 하나라서 격리 경계가 VM 보다 얇습니다",
          true
        ),
        caption:
          "대가는 분명합니다. 커널 취약점은 모든 컨테이너에 걸치고, 격리 경계가 VM 보다 얇습니다.",
      },
      {
        svg: desktop(),
        caption:
          "리눅스 이미지는 리눅스 커널 위에서만 돕니다. Mac 이나 Windows 에서 Docker 를 쓰면 내부에 리눅스 VM 이 하나 떠 있는 이유가 이것입니다.",
      },
      {
        svg: pid(),
        caption:
          "컨테이너 안에서 ps 를 치면 몇 개 안 보입니다. 앱은 호스트 커널이 스케줄링하는 일반 프로세스이고, PID namespace 때문에 PID 1 로 보입니다.",
      },
      {
        svg: net(),
        caption:
          "컨테이너마다 자기만의 eth0 와 포트 공간을 갖는 것은 network namespace 덕분입니다.",
      },
      {
        svg: cgroup(),
        caption:
          "docker run 의 --memory, --cpus 옵션은 호스트에 있는 그 컨테이너의 cgroup 값을 고칩니다.",
      },
      {
        svg: oom(),
        caption:
          "메모리가 부족하면 커널이 OOM 으로 프로세스를 죽입니다. Docker 는 데몬의 우선순위만 낮추므로 컨테이너가 먼저 죽을 수 있습니다.",
      },
    ];
  },
};
