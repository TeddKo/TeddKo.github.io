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

type Row = [label: string, cls: string];
const PX = [20, 240, 460];

function panel(i: number, title: string, rows: Row[], cls = "soft"): string {
  let g =
    rect(PX[i], 30, 200, 176, cls, 6) +
    text(PX[i] + 12, 50, title, "h", "start");
  rows.forEach(
    ([l, c], j) => (g += box(PX[i] + 14, 62 + j * 44, 172, 34, l, c, "mono b"))
  );
  return g;
}

function dirs(
  lower: Row[],
  upper: Row[],
  merged: Row[],
  note: string,
  hot = true
): string {
  return (
    panel(0, "lowerdir (읽기 전용)", lower) +
    panel(1, "upperdir (쓰기 가능)", upper) +
    panel(2, "merged (컨테이너 루트)", merged) +
    text(340, 252, note, hot ? "b hot" : "b")
  );
}

const L: Row = ["app.conf  v1", "box"];
const LOG: Row = ["b.log", "box"];
const LIB: Row = ["lib.so", "box"];

function stack(): string {
  const rows = ["ADD", "COPY", "RUN", "FROM 베이스"];
  let g =
    text(20, 36, "Dockerfile 명령", "sm mut", "start") +
    text(330, 36, "이미지", "sm mut", "start");
  rows.forEach((r, i) => {
    const y = 52 + i * 48;
    g += text(20, y + 24, r, "mono b", "start");
    g += box(
      190,
      y,
      260,
      38,
      i === 3 ? "베이스 레이어" : "레이어",
      i === 3 ? "off" : "box"
    );
  });
  g += text(470, 124, "읽기 전용", "b hot", "start");
  return (
    g +
    text(
      340,
      266,
      "파일 시스템을 바꾸는 명령이 대체로 레이어 하나를 만듭니다",
      "b"
    )
  );
}

function share(): string {
  let g = "";
  ["앱 A", "앱 B", "앱 C … 열 개"].forEach((l, i) => {
    g +=
      box(PX[i], 40, 200, 44, l + " 전용 레이어") +
      arrow(PX[i] + 100, 88, PX[i] + 100, 118, "wire");
  });
  g += box(
    20,
    122,
    640,
    52,
    "같은 베이스 레이어 (한 번만 저장)",
    "cmp",
    "b hot"
  );
  return (
    g + text(340, 226, "베이스를 공유하는 이미지끼리 레이어가 공유됩니다", "b")
  );
}

function size(): string {
  let g =
    text(20, 40, "RUN  파일 받기", "mono b", "start") +
    box(220, 24, 420, 30, "레이어 1: 받은 파일이 들어 있음", "cmp", "b hot");
  g +=
    text(20, 100, "RUN  받은 파일 삭제", "mono b", "start") +
    box(220, 84, 40, 30, "", "off");
  g += text(272, 104, "레이어 2: 가림 표시만 (whiteout)", "sm mut", "start");
  g += text(
    430,
    170,
    "이미지 크기 = 레이어 크기의 합, 레이어 1 은 그대로",
    "b hot"
  );
  return g + text(340, 252, "그래서 멀티 스테이지 빌드를 씁니다", "b");
}

export const viz: NetViz = {
  title: "이미지는 읽기 전용 레이어, 컨테이너는 그 위의 쓰기 층",
  label:
    "Dockerfile 명령이 읽기 전용 레이어를 쌓고, overlayfs 가 lowerdir 와 upperdir 를 merged 로 합치며 copy-on-write 와 whiteout 이 일어나는 과정",
  W: 680,
  H: 290,
  scenes(): Scene[] {
    return [
      {
        svg: stack(),
        caption:
          "이미지는 읽기 전용 레이어를 쌓은 것입니다. RUN, COPY, ADD 가 대체로 레이어 하나를 만듭니다.",
      },
      {
        svg: share(),
        caption:
          "같은 베이스 이미지를 쓰는 앱 열 개를 받아도 베이스 레이어는 한 번만 저장됩니다.",
      },
      {
        svg: dirs(
          [L, LOG, LIB],
          [],
          [L, LOG, LIB],
          "읽기 전용 lowerdir 에 쓰기 층 upperdir 가 붙고, 합친 merged 가 루트가 됩니다"
        ),
        caption:
          "컨테이너를 띄우면 쓰기 가능한 레이어가 붙습니다. overlayfs 가 lowerdir 와 upperdir 를 합쳐 merged 하나로 보여 줍니다.",
      },
      {
        svg:
          dirs(
            [L, LOG, LIB],
            [["app.conf  v2", "cmp"]],
            [["app.conf  v2", "cmp"], LOG, LIB],
            "처음 수정하면 파일이 통째로 upper 로 복사된 뒤 수정됩니다"
          ) + arrow(206, 79, 254, 79, "wire hot"),
        caption:
          "파일을 처음 수정하면 lower 의 파일이 통째로 upper 로 복사된 뒤 수정됩니다(copy-on-write).",
      },
      {
        svg: dirs(
          [L, LOG, LIB],
          [["b.log 가림 표시", "off"]],
          [L, LIB],
          "삭제는 지우는 게 아니라 upper 에 가림 표시를 남깁니다"
        ),
        caption:
          "삭제는 실제로 지우는 게 아니라 upper 에 가림 표시(whiteout)를 남깁니다. lower 의 파일은 그대로입니다.",
      },
      {
        svg:
          panel(0, "lowerdir (읽기 전용)", [L, LOG, LIB]) +
          panel(
            1,
            "upperdir (쓰기 가능)",
            [["컨테이너와 함께 삭제", "off"]],
            "panel"
          ) +
          box(240, 214, 200, 30, "볼륨 db-data (남음)", "cmp", "mono b hot") +
          text(340, 272, "남겨야 하는 데이터는 볼륨에 둡니다", "b hot"),
        caption:
          "컨테이너가 사라지면 upper 도 사라집니다. DB 파일처럼 남겨야 하는 데이터는 볼륨에 둬야 합니다.",
      },
      {
        svg: size(),
        caption:
          "한 RUN 에서 받은 파일을 다음 RUN 에서 지워도 앞 레이어에는 파일이 있어 크기가 줄지 않습니다. 멀티 스테이지 빌드가 나온 이유입니다.",
      },
    ];
  },
};
