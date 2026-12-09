import { arrow, line, rect, text, type NetViz, type Scene } from "./svg.ts";

const CX = 100;
const SX = 580;

function base(note: string): string {
  return (
    rect(CX - 60, 12, 120, 30, "box", 6) +
    text(CX, 32, "클라이언트", "b") +
    rect(SX - 60, 12, 120, 30, "box", 6) +
    text(SX, 32, "서버", "b") +
    line(CX, 44, CX, 200, "wire faint") +
    line(SX, 44, SX, 200, "wire faint") +
    text(340, 232, note, "b hot")
  );
}
const down = (y: number, label: string, cls = "wire blue") =>
  arrow(SX - 6, y, CX + 6, y, cls) + text(340, y - 6, label, "sm mono");

export const viz: NetViz = {
  title: "SSE 는 재연결과 이어받기가 규격에 들어 있다",
  label:
    "text/event-stream 으로 이벤트를 내려 주고, keep-alive 주석을 보내며, 끊기면 Last-Event-ID 로 이어받는 과정",
  W: 680,
  H: 252,
  scenes(): Scene[] {
    return [
      {
        svg:
          base("응답을 끊지 않고 계속 내려 줍니다") +
          arrow(CX + 6, 70, SX - 6, 70, "wire hot") +
          text(340, 64, "GET /events", "sm mono") +
          down(110, "Content-Type: text/event-stream"),
        caption:
          "서버가 text/event-stream 으로 응답을 끊지 않고 계속 내려 줍니다. 형식은 UTF-8 텍스트입니다.",
      },
      {
        svg:
          base("빈 줄이 이벤트 하나의 끝") +
          down(80, "id: 42") +
          down(106, "event: orderStatus") +
          down(132, "data: {...}") +
          down(158, "(빈 줄)", "wire faint"),
        caption:
          "data, event, id 필드로 이뤄지고 빈 줄이 하나의 이벤트의 끝입니다.",
      },
      {
        svg:
          base("콜론으로 시작하는 줄은 주석") +
          down(100, ": keep-alive", "wire dash"),
        caption:
          "중간에서 유휴 연결을 끊는 프록시를 막으려고 15초 정도마다 주석을 하나씩 보내라고 표준이 권합니다.",
      },
      {
        svg:
          base("끊기면 클라이언트가 자동 재연결") +
          rect(220, 64, 240, 34, "off", 6) +
          text(340, 86, "연결 끊김", "b") +
          arrow(CX + 6, 130, SX - 6, 130, "wire hot") +
          text(340, 124, "Last-Event-ID: 42", "sm mono") +
          down(170, "끊긴 뒤 이벤트부터 이어서"),
        caption:
          "마지막 이벤트 ID 를 Last-Event-ID 헤더로 보내고, retry 로 재연결 간격도 정할 수 있습니다. WebSocket 에서 직접 만들던 재연결과 이어받기가 규격에 있는 셈입니다.",
      },
    ];
  },
};
