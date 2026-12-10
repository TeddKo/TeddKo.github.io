import { line, rect, text, type NetViz } from "./svg.ts";
import { at, box, dot, lerp, sc, seg } from "./dockerKit.ts";

function proj(app: string, db: string, extra = ""): string {
  return (
    rect(20, 30, 640, 170, "soft", 6) +
    text(644, 50, "Compose 프로젝트 네트워크", "sm mut", "end") +
    extra +
    box(60, 70, 200, 56, "app 컨테이너", app, app === "cmp" ? "b hot" : "b") +
    box(420, 70, 200, 56, "db 컨테이너", db, db === "cmp" ? "b hot" : "b") +
    box(420, 144, 200, 40, "볼륨 db-data", "box", "mono b")
  );
}

function byName(t: number): string {
  let g = text(340, 60, "jdbc:postgresql://db:5432/app", "mono sm hot");
  g += line(262, 98, 418, 98, "wire faint");
  [0, 1].forEach(k => {
    const u = seg(t, k * 0.3, k * 0.3 + 0.7);
    if (u > 0) g += dot(lerp(262, 418, u), 98);
  });
  return proj("cmp", t >= 1 ? "cmp" : "box", g);
}

function local(t: number): string {
  const [x, y] = at(
    [
      [264, 98],
      [322, 98],
      [264, 98],
      [322, 98],
      [264, 98],
    ],
    t
  );
  let g =
    line(326, 82, 326, 114, "wire hot") +
    dot(x, y, "act") +
    text(160, 60, "localhost:5432", "mono sm b hot");
  g = proj("cmp", "off", g);
  return (
    g + (t >= 0.9 ? box(60, 146, 200, 32, "연결 실패", "act", "inv b sm") : "")
  );
}

function ready(title: string, appFrom: number, ok: boolean) {
  return (t: number): string => {
    const f = seg(t, 0, 0.7);
    const up = ok ? seg(t, 0.72, 0.95) : seg(t, 0.2, 0.45);
    const back = ok ? 0 : seg(t, 0.45, 0.6);
    const run = t >= appFrom;
    let g =
      text(20, 24, title, "h", "start") +
      text(20, 62, "db", "mono b", "start") +
      rect(70, 40, 570, 30, "panel", 6);
    if (f > 0) g += rect(70, 40, 570 * f, 30, f >= 1 ? "cmp" : "bluebox", 6);
    g += text(
      640,
      34,
      f >= 1 ? "연결 받을 준비" : "Postgres 초기화",
      "sm b",
      "end"
    );
    if (up > 0)
      g += dot(
        140,
        lerp(130, 72, back ? 1 - back : up),
        ok ? "bluebox" : "act"
      );
    g += text(20, 152, "app", "mono b", "start");
    g += box(
      70,
      130,
      140,
      36,
      run ? "app 시작" : "app 대기",
      run ? "cmp" : "off",
      run ? "b hot" : "mut"
    );
    if (!ok && back > 0.5) g += text(226, 153, "접속 실패", "b hot", "start");
    if (ok && up >= 1) g += text(226, 153, "연결 성공", "b hot", "start");
    if (ok)
      g += text(20, 214, "pg_isready · 5초 · 10회", "mono sm mut", "start");
    return g;
  };
}

function down(t: number): string {
  let g = "";
  const rows: [string, number, boolean][] = [
    ["docker compose down", 40, false],
    ["docker compose down -v", 140, true],
  ];
  rows.forEach(([label, y, v], r) => {
    const s = lerp(20, 640, seg(t, r * 0.5, r * 0.5 + 0.45));
    const swept = (x: number) => s >= x && (r === 0 || t >= 0.5);
    g += text(20, y - 6, label, "mono b", "start");
    const items: [string, number, number, boolean][] = [
      ["app", 20, 190, false],
      ["db", 230, 190, false],
      ["볼륨 db-data", 440, 200, true],
    ];
    items.forEach(([n, x, w, vol]) => {
      const gone = swept(x + w / 2) && (!vol || v);
      g += box(
        x,
        y,
        w,
        36,
        gone ? n + " (삭제)" : vol && swept(x + w / 2) ? n + " (남음)" : n,
        gone ? "off" : vol && swept(x + w / 2) ? "cmp" : "box",
        gone ? "mut" : vol && swept(x + w / 2) ? "mono sm b hot" : "b"
      );
    });
    if (s > 20 && s < 640 && t > r * 0.5 - 0.001)
      g += line(s, y - 4, s, y + 40, "wire hot");
  });
  return g;
}

export const viz: NetViz = {
  title: "Compose 에서 서비스는 이름으로 서로를 찾는다",
  label:
    "Compose 서비스가 서비스 이름으로 서로를 찾고 localhost 접속이 실패하며, depends_on 과 healthcheck 의 차이와 down 과 down -v 의 볼륨 차이",
  W: 680,
  H: 250,
  scenes: () => [
    sc(
      "앱은 JDBC URL 의 호스트 이름 db 로 같은 프로젝트의 db 컨테이너를 찾아 붙습니다.",
      byName,
      8
    ),
    sc(
      "앱이 localhost:5432 로 붙으면 요청이 컨테이너 자신에게 돌아와 연결이 실패합니다.",
      local,
      8
    ),
    sc(
      "depends_on 만 쓰면 db 가 준비되기 전에 앱이 시작되어 접속이 실패할 수 있습니다.",
      ready("depends_on 만", 0.15, false),
      10
    ),
    sc(
      "healthcheck 와 service_healthy 를 쓰면 db 가 준비된 뒤에 앱이 시작됩니다.",
      ready("healthcheck + service_healthy", 0.7, true),
      10
    ),
    sc("down 은 볼륨을 남기고 down -v 는 볼륨까지 지웁니다.", down, 10),
  ],
};
