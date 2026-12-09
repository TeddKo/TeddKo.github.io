import { arrow, rect, text, type NetViz, type Scene } from "./svg.ts";

type St = "idle" | "now" | "ok" | "fail";
const STEPS = [
  "1 수신",
  "2 시각 확인",
  "3 서명 검증",
  "4 이력 + outbox",
  "5 응답",
];
const BX = [16, 148, 280, 412, 544];
const CLS: Record<St, string> = {
  idle: "soft",
  now: "cmp",
  ok: "box",
  fail: "off",
};

function draw(st: St[], lines: string[], note: string, noteHot = true): string {
  let g = "";
  STEPS.forEach((s, i) => {
    g += rect(BX[i], 20, 120, 40, CLS[st[i]], 6);
    g += text(
      BX[i] + 60,
      45,
      s,
      "b" + (st[i] === "now" ? " hot" : st[i] === "idle" ? " mut" : "")
    );
    if (i < 4) g += arrow(BX[i] + 122, 40, BX[i + 1] - 2, 40, "wire");
  });
  lines.forEach((l, i) => (g += text(24, 96 + i * 26, l, "sm", "start")));
  return g + text(340, 232, note, noteHot ? "b hot" : "b");
}

export const viz: NetViz = {
  title: "웹훅 수신: 시각 확인, 서명 검증, 멱등 처리, 큐 전달",
  label:
    "웹훅 요청이 시각 확인, HMAC 서명 검증, 이력과 outbox 트랜잭션을 거쳐 200 으로 응답하고 재전송은 저장 없이 200 으로 넘어가는 과정",
  W: 680,
  H: 250,
  scenes(): Scene[] {
    return [
      {
        svg: draw(
          ["now", "idle", "idle", "idle", "idle"],
          [
            "POST /webhooks/payments",
            "webhook-id: evt_123",
            "webhook-timestamp: (발송 시각)",
            "webhook-signature: v1,(base64 서명)",
          ],
          "공개 주소라 누구나 POST 를 보낼 수 있습니다"
        ),
        caption:
          "Standard Webhooks 는 webhook-id, webhook-timestamp, webhook-signature 세 헤더를 씁니다. 결제사가 보낸 것이 맞는지 받는 쪽이 확인해야 합니다.",
      },
      {
        svg: draw(
          ["ok", "now", "idle", "idle", "idle"],
          [
            "현재 시각과 webhook-timestamp 의 차이가 허용 오차(예시 300초)를 넘으면 400",
            "서명이 맞아도 예전 요청을 그대로 다시 보내면 통과하기 때문입니다",
            "Standard Webhooks 는 허용 오차를 정하지 않았고, Stripe 라이브러리 기본값은 5분입니다",
            "Stripe 는 허용 오차를 0 으로 두면 최신성 검사가 꺼진다고 경고합니다",
          ],
          "재전송 공격 방지"
        ),
        caption:
          "서명 검증 전에 타임스탬프가 현재 시각 허용 오차 안에 있는지 봅니다. 그림 첫 줄의 300초는 이 장면의 예시 값입니다.",
      },
      {
        svg: draw(
          ["ok", "ok", "now", "idle", "idle"],
          [
            "서명 대상 = webhook-id.webhook-timestamp.본문 (보낸 바이트 그대로)",
            "HMAC-SHA256 (키: whsec_ 뒤를 base64 디코드한 바이트) → base64, 앞에 v1,",
            "헤더는 공백으로 구분된 목록: 키 교체 중에는 서명이 둘 이상 올 수 있습니다",
            "상수 시간 비교를 씁니다 (세 곳 모두 안내, 일반 문자열 == 금지)",
          ],
          "파싱했다 다시 직렬화하면 공백 하나만 달라도 검증이 실패합니다"
        ),
        caption:
          "GitHub 는 X-Hub-Signature-256 에 sha256= 헥스 값을, Stripe 는 Stripe-Signature 에 t=타임스탬프,v1=서명 을 보냅니다. Stripe 는 stripe-node 소스 기준으로 whsec_ 로 시작하는 문자열을 그대로 키로 씁니다.",
      },
      {
        svg: draw(
          ["ok", "fail", "fail", "idle", "idle"],
          [
            "시각 초과 → 400",
            "서명 불일치 → 401",
            "둘 다 이벤트를 처리하지 않고 요청을 끝냅니다",
          ],
          "검증에 실패한 요청은 여기서 멈춥니다"
        ),
        caption:
          "시각 확인이나 서명 검증에서 걸리면 이력도 outbox 도 남기지 않습니다. 위 장면의 400 과 401 이 각각 이 경우입니다.",
      },
      {
        svg: draw(
          ["ok", "ok", "ok", "now", "idle"],
          [
            "한 트랜잭션: processedEvents.insertIfAbsent(id) 가 성공하면 outbox.insert(id, 본문)",
            "id 에 유니크 제약: 같은 이벤트가 동시에 두 번 와도 삽입에 성공하는 쪽은 하나입니다",
            "확인 후 삽입으로 나누면 둘 다 통과하므로 삽입의 성공 여부로 판단합니다",
            "이력만 남고 큐 전달이 실패하면 재전송이 중복으로 버려져 이벤트가 사라집니다",
          ],
          "처리 이력과 작업 기록을 함께 커밋"
        ),
        caption:
          "트랜잭션이 실패하면 예외로 500 이 나가 결제사가 다시 보냅니다. 재시도 때도 이벤트 id 는 바뀌지 않아 처리한 id 를 저장해 두면 중복을 거를 수 있습니다.",
      },
      {
        svg: draw(
          ["ok", "ok", "ok", "ok", "now"],
          [
            "처음 도착: 저장 후 200",
            "재전송으로 같은 evt_123 이 또 도착: insertIfAbsent 가 실패 → 저장 없이 200",
            "Standard Webhooks: 2xx 가 아닌 모든 결과(시간 초과, 연결 끊김 포함)는 실패입니다",
            "재시도는 며칠에 걸친 지수 백오프를 권합니다. Stripe 는 라이브 모드에서 최대 3일입니다",
          ],
          "같은 이벤트가 여러 번 와도 한 번만 처리"
        ),
        caption:
          "보내는 쪽은 성공 응답을 못 받으면 다시 보내므로 받는 쪽은 같은 이벤트가 여러 번 온다고 가정해야 합니다.",
      },
      {
        svg: draw(
          ["ok", "ok", "ok", "ok", "ok"],
          [
            "요청 안에서는 검증과 기록까지만 하고 200 을 돌려줍니다",
            "별도 워커가 outbox 를 읽어 큐로 옮기고, 실제 처리는 큐 뒤에서 합니다",
            "Stripe 문서: 복잡한 로직 전에 먼저 2xx 를 돌려주라고 합니다",
            "Standard Webhooks: 보내는 쪽 요청 제한 시간은 15초에서 30초를 권합니다",
          ],
          "느리면 시간 초과 → 재전송 → 더 느려지는 악순환"
        ),
        caption:
          "받는 쪽이 느려 시간 초과가 나면 보내는 쪽에는 실패로 보이고 같은 이벤트가 다시 옵니다. 실제 처리는 큐로 넘기는 편이 안전합니다.",
      },
    ];
  },
};
