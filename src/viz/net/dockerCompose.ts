import { arrow, path, rect, text, type NetViz, type Scene } from "./svg.ts";

const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  cls = "box",
  tc = "b"
) => rect(x, y, w, h, cls, 6) + text(x + w / 2, y + h / 2 + 4, label, tc);

function proj(app: string, db: string, vol: string, extra = ""): string {
  let g =
    rect(20, 30, 640, 170, "soft", 6) +
    text(644, 50, "Compose 프로젝트 네트워크", "sm mut", "end");
  g += box(
    60,
    70,
    200,
    56,
    "app 컨테이너",
    app === "off" ? "off" : app,
    app === "cmp" ? "b hot" : "b"
  );
  g += box(420, 70, 200, 56, "db 컨테이너", db, db === "cmp" ? "b hot" : "b");
  g += box(
    420,
    144,
    200,
    40,
    "볼륨 db-data",
    vol,
    vol === "cmp" ? "mono b hot" : "mono b"
  );
  return g + extra;
}

function lane(
  db: string,
  app: string,
  appX: number,
  appNote: string,
  ok: boolean
): string {
  let g =
    text(20, 50, "db", "mono b", "start") +
    text(20, 124, "app", "mono b", "start");
  g += box(60, 34, 180, 32, "컨테이너 시작", "cmp", "sm b hot");
  g += box(240, 34, 300, 32, db, "off", "sm mut");
  g += box(540, 34, 100, 32, "연결 받을 준비", "cmp", "sm b hot");
  g += box(
    appX,
    108,
    640 - appX,
    32,
    app,
    ok ? "cmp" : "act",
    ok ? "sm b hot" : "sm inv b"
  );
  g += text(
    appX > 400 ? 640 : appX,
    164,
    appNote,
    "sm b " + (ok ? "hot" : ""),
    appX > 400 ? "end" : "start"
  );
  return g;
}

export const viz: NetViz = {
  title: "Compose 에서 서비스는 이름으로 서로를 찾는다",
  label:
    "Compose 서비스가 서비스 이름으로 서로를 찾고, localhost 접속이 실패하며, depends_on 과 healthcheck 의 차이와 볼륨이 남는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      {
        svg: proj(
          "box",
          "box",
          "box",
          text(340, 232, "compose.yaml 한 파일: 서비스, 네트워크, 볼륨", "b")
        ),
        caption:
          "Compose 는 서비스, 네트워크, 볼륨을 한 파일에 선언하는 도구이고 기본 파일명은 compose.yaml 입니다.",
      },
      {
        svg: proj(
          "cmp",
          "cmp",
          "box",
          arrow(262, 98, 418, 98, "wire hot") +
            text(340, 60, "jdbc:postgresql://db:5432/app", "mono sm hot") +
            text(
              340,
              232,
              "같은 프로젝트의 서비스는 서비스 이름으로 서로를 찾습니다",
              "b"
            )
        ),
        caption:
          "같은 Compose 프로젝트의 서비스는 서비스 이름으로 서로를 찾습니다. JDBC URL 의 호스트가 db 인 이유입니다.",
      },
      {
        svg:
          proj(
            "cmp",
            "off",
            "box",
            path("M 120 70 C 120 36, 200 36, 200 70", "wire hot") +
              text(160, 24, "localhost:5432", "mono sm hot") +
              text(
                340,
                232,
                "컨테이너 안의 localhost 는 그 컨테이너 자신입니다",
                "b hot"
              )
          ) + box(60, 146, 200, 32, "연결 실패", "act", "inv b sm"),
        caption:
          "컨테이너 안의 localhost 는 그 컨테이너 자신이라서 앱이 localhost:5432 로 붙으려 하면 연결 실패가 납니다. 처음 Compose 를 쓰는 사람이 가장 많이 겪는 일입니다.",
      },
      {
        svg: lane(
          "Postgres 초기화 중, 아직 연결 불가",
          "app 시작: 접속 시도",
          240,
          "depends_on 만: 시작됐다까지만 보장 → 접속 실패",
          false
        ),
        caption:
          "depends_on 만으로는 컨테이너가 시작됐다까지만 보장하고 Postgres 가 연결을 받을 준비가 됐다는 보장은 없습니다.",
      },
      {
        svg: lane(
          "pg_isready 5초 간격, 10번 연속 실패 시 unhealthy",
          "app 시작",
          540,
          "condition: service_healthy → healthy 가 된 뒤에 시작",
          true
        ),
        caption:
          "healthcheck 와 condition: service_healthy 를 같이 두면 db 가 연결을 받을 수 있게 된 뒤에 앱이 시작됩니다.",
      },
      {
        svg:
          text(20, 34, "docker compose down", "mono b", "start") +
          box(20, 44, 190, 36, "app (삭제)", "off", "mut") +
          box(230, 44, 190, 36, "db (삭제)", "off", "mut") +
          box(440, 44, 200, 36, "볼륨 db-data (남음)", "cmp", "mono sm b hot") +
          text(20, 134, "docker compose down -v", "mono b", "start") +
          box(20, 144, 190, 36, "app (삭제)", "off", "mut") +
          box(230, 144, 190, 36, "db (삭제)", "off", "mut") +
          box(440, 144, 200, 36, "볼륨 db-data (삭제)", "off", "mono sm mut") +
          text(340, 232, "DB 를 초기화하고 싶을 때만 -v 를 씁니다", "b"),
        caption:
          "db-data 는 named volume 이라 docker compose down 을 해도 남고, DB 를 초기화하고 싶으면 docker compose down -v 를 씁니다.",
      },
    ];
  },
};
