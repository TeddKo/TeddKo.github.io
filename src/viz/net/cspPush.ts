import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

function draw(app: string, appCls: string, body: string, note: string): string {
  return (
    rect(30, 40, 150, 90, appCls, 6) +
    text(105, 70, "앱", "b") +
    text(105, 100, app, "sm") +
    rect(500, 40, 150, 90, "box", 6) +
    text(575, 70, "서버", "b") +
    body +
    text(340, 190, note, "b hot")
  );
}

export const viz: NetViz = {
  title: "백그라운드에서는 푸시로 깨우고 WorkManager 로 가져온다",
  label:
    "앱이 보일 때만 실시간 연결을 유지하고, 백그라운드에서는 FCM 이나 APNs 푸시로 깨운 뒤 WorkManager 로 동기화하는 구성",
  W: 680,
  H: 212,
  scenes(): Scene[] {
    return [
      {
        svg: draw(
          "화면에 보임",
          "cmp",
          arrow(182, 85, 498, 85, "wire hot") +
            arrow(498, 105, 182, 105, "wire hot"),
          "앱이 보이는 동안만 WebSocket 이나 SSE 연결을 유지"
        ),
        caption: "앱이 보이는 동안에는 실시간 연결을 유지합니다.",
      },
      {
        svg: draw(
          "백그라운드",
          "off",
          arrow(182, 95, 498, 95, "wire dash"),
          "연결이 유지되지 않을 수 있다고 보고 설계"
        ),
        caption:
          "화면이 꺼지고 앱이 백그라운드로 가면 연결은 유지되지 않을 수 있다고 생각하고 설계하는 편이 맞습니다.",
      },
      {
        svg: draw(
          "OS 가 깨움",
          "cmp",
          arrow(498, 95, 182, 95, "wire blue") +
            text(340, 85, "FCM / APNs (OS 하나의 연결)", "sm mono"),
          "푸시: OS 가 하나의 연결로 대신 받아서 깨워 줍니다"
        ),
        caption:
          "푸시는 프로토콜이라기보다 OS 벤더가 운영하는 서비스(안드로이드 FCM, iOS APNs)이고, 소켓을 계속 열어 두지 않아도 되어 배터리 면에서 이길 수 없습니다.",
      },
      {
        svg: draw(
          "onMessageReceived",
          "cmp",
          arrow(182, 95, 498, 95, "wire hot") +
            text(340, 85, "WorkManager 로 동기화", "sm mono"),
          "몇 초 안에 끝나지 않는 작업은 WorkManager 에 넘깁니다"
        ),
        caption:
          "Android 문서는 변경을 폴링하는 대신 FCM 으로 알리고 그때 WorkManager 로 동기화하라고 권합니다. onMessageReceived 는 실행 시간이 짧습니다.",
      },
    ];
  },
};
