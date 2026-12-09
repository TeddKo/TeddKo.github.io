---
title: "API 스타일은 무엇을 고르고, 로드 밸런서는 요청을 어떻게 나눌까"
description: "SOAP, REST, GraphQL, JSON-RPC, gRPC, tRPC, 웹훅, SSE, WebSocket, 메시지 브로커를 계약, 전송, 페이로드, 강점과 약점으로 비교하고 상황별 선택 기준을 정리합니다. 이어서 로드 밸런서가 L4 와 L7 에서 어떻게 요청을 나누는지, 라운드 로빈부터 일관된 해싱까지 분배 알고리즘이 어떤 한계를 하나씩 풀어 가는지, 헬스 체크와 장애 조치까지 애니메이션으로 따라갑니다."
pubDatetime: 2026-12-08T21:30:00+09:00
category: server
tags:
  - API
  - REST
  - GraphQL
  - gRPC
  - 로드 밸런서
  - 네트워크
---

클라이언트가 보낸 요청 하나가 서버에 닿기까지는 결정이 두 번 필요합니다. 첫 번째는 어떤 모양으로 주고받을지입니다. 같은 "내 프로필 보여 줘"를 URL 여러 개로 나눠 받을 수도 있고, 필요한 필드를 적은 질의 하나로 받을 수도 있고, 함수를 부르듯 바이너리 메시지로 받을 수도 있습니다. 두 번째는 그 요청을 어느 서버가 받을지입니다. 서버가 한 대일 때는 질문 자체가 없지만, 두 대가 되는 순간 누군가 "이번 요청은 저쪽으로"를 정해야 합니다.

이 글은 두 결정을 차례로 봅니다. 앞부분은 API 스타일 지도입니다. 전송 계층 쪽은 [이 글](/posts/client-server-protocols/)에서 이미 다뤘기 때문에, 여기서는 그 위에서 계약을 어떻게 맺고 어떤 상황에 무엇이 맞는지에 집중합니다. 뒷부분은 로드 밸런서입니다. 요청을 나누는 방법이 왜 그렇게 여러 가지인지, 각 방법이 앞 방법의 어떤 한계에서 나왔는지를 애니메이션으로 따라갑니다.

## API 스타일은 세 부류로 갈립니다

이름이 많아 보이지만 "누가 먼저 말을 거는가"로 나누면 세 부류로 정리됩니다. 클라이언트가 물으면 서버가 답하는 요청-응답, 서버(또는 외부 시스템)가 일이 생겼을 때 먼저 알려 주는 이벤트 전달, 그리고 둘 사이에 브로커를 두고 메시지를 주고받는 비동기 메시징입니다.

요청-응답에는 SOAP, REST, GraphQL, 그리고 RPC 계열(JSON-RPC, gRPC, tRPC)이 들어갑니다. 이벤트 전달에는 웹훅, SSE, WebSocket 이 있고, 비동기 메시징에는 RabbitMQ 같은 AMQP 브로커와 Kafka 가 있습니다. 비동기 쪽 계약은 OpenAPI 대신 AsyncAPI 로 적습니다.

| 스타일         | 계약(스키마)       | 전송                    | 페이로드         | 강점                                   | 약점                         | 잘 맞는 곳               |
| -------------- | ------------------ | ----------------------- | ---------------- | -------------------------------------- | ---------------------------- | ------------------------ |
| SOAP           | WSDL, XSD          | 주로 HTTP POST          | XML Envelope     | 표준화된 보안·트랜잭션 확장, 도구 지원 | 장황함, 캐시 어려움          | 금융·공공·레거시 연동    |
| REST           | OpenAPI(선택)      | HTTP                    | JSON 등          | 단순함, HTTP 캐시, 생태계              | 오버페칭·언더페칭, 왕복 증가 | 공개 API, 기본값         |
| GraphQL        | 스키마(SDL)        | 주로 HTTP POST          | JSON             | 필요한 필드만, 한 번의 왕복            | 캐시와 비용 관리가 어려움    | 화면이 다양한 클라이언트 |
| JSON-RPC       | 스펙은 형식만 정의 | HTTP 등                 | JSON             | 가장 단순한 RPC                        | 계약 도구가 약함             | 간단한 내부 호출         |
| gRPC           | .proto             | HTTP/2                  | Protobuf         | 타입 안전, 스트리밍, deadline          | 브라우저 직접 호출 불가      | 내부 서비스 간 호출      |
| tRPC           | TypeScript 타입    | HTTP                    | JSON             | 스키마 파일 없이 타입 공유             | TS 풀스택 한정               | TS 모노레포              |
| 웹훅           | 이벤트 명세(문서)  | HTTP POST               | JSON             | 폴링 없이 즉시 알림                    | 수신 측 책임이 큼            | 외부 시스템 이벤트 수신  |
| SSE, WebSocket | 약속(문서)         | HTTP, TCP               | 텍스트, 바이너리 | 실시간                                 | 연결 유지 비용               | 알림 피드, 채팅          |
| 메시지 브로커  | AsyncAPI           | AMQP, Kafka 프로토콜 등 | 바이너리, JSON   | 느슨한 결합, 버퍼링                    | 순서·중복·운영 복잡도        | 서비스 간 이벤트         |

표의 칸은 큰 경향일 뿐이어서 예외가 많습니다. 예를 들어 REST 에도 스키마가 있고(OpenAPI), GraphQL 에도 캐시 전략이 있습니다. 아래에서 하나씩 보면서 왜 이런 칸이 채워졌는지 이유를 같이 적겠습니다.

## SOAP 는 아직 은행과 관공서에 남아 있습니다

SOAP 는 XML 메시지를 Envelope 로 감싸서 주고받는 규약입니다. 헤더에는 인증이나 트랜잭션 같은 부가 정보를, 본문에는 실제 요청을 담고, 오류는 Fault 라는 정해진 구조로 돌려줍니다. SOAP 1.2 명세(W3C)에 나오는 예제의 헤더와 본문을 합치면 이런 모양입니다.

```xml
<env:Envelope xmlns:env="http://www.w3.org/2003/05/soap-envelope">
 <env:Header>
  <t:Transaction xmlns:t="http://example.org/2001/06/tx"
                 env:mustUnderstand="true">5</t:Transaction>
 </env:Header>
 <env:Body>
  <m:alert xmlns:m="http://example.org/alert">
   <m:msg>Pick up Mary at school at 2pm</m:msg>
  </m:alert>
 </env:Body>
</env:Envelope>
```

실패하면 같은 Envelope 의 Body 안에 Fault 가 들어옵니다. 명세는 Fault 코드로 VersionMismatch, MustUnderstand, DataEncodingUnknown, Sender, Receiver 다섯 가지를 정의합니다. Sender 는 메시지가 잘못 만들어졌으니 그대로 다시 보내면 안 된다는 뜻이고, Receiver 는 받는 쪽 사정이라 나중에 다시 보내면 성공할 수도 있다는 뜻입니다. REST 의 4xx 와 5xx 구분이 이미 여기에 들어 있는 셈입니다.

SOAP 의 무게중심은 계약입니다. WSDL 문서가 어떤 작업이 있고 메시지가 어떤 XSD 타입인지를 기계가 읽을 수 있게 적어 두고, 클라이언트와 서버 코드를 그 문서에서 생성합니다. 서명과 암호화 같은 메시지 수준 보안은 WS-Security 같은 확장으로 얹습니다. 전송 구간만 보호하는 TLS 와 달리, 중간 노드를 거쳐도 메시지 자체의 서명이 유지되기 때문에 금융·공공 시스템에서 오래 쓰였고, 그래서 지금도 기관 연동 명세서에 SOAP 가 적혀 있는 일이 많습니다. 새 시스템을 만들며 고를 이유는 거의 없지만 상대 기관이 SOAP 를 요구하면 맞춰야 합니다.

단점은 분명합니다. 같은 정보를 JSON 으로 보낼 때보다 훨씬 장황하고, 실무에서는 거의 모든 호출이 하나의 엔드포인트로 가는 POST 라서 HTTP 캐시와 URL 단위 모니터링 같은 웹 인프라의 이점을 거의 못 씁니다.

## REST 는 규칙이 몇 개 있는 설계 스타일입니다

REST 는 Roy Fielding 의 2000년 박사 논문에서 나온 아키텍처 스타일이고, 5장이 이 스타일을 제약의 합으로 정의합니다. 제약은 client-server, stateless, cache, uniform interface, layered system, 그리고 선택 사항인 code-on-demand 입니다. 아무 제약이 없는 상태에서 하나씩 더해 가며 설명하는 방식이라, 각 제약이 무엇을 얻고 무엇을 내주는지가 같이 적혀 있습니다.

실무에서 가장 크게 체감되는 건 stateless 와 uniform interface 입니다. 요청 하나에 서버가 처리에 필요한 정보가 다 들어 있어야 한다는 stateless 덕분에 서버를 몇 대든 늘려도 요청이 어느 서버에 닿든 상관없습니다. 로드 밸런서 얘기에서 이 성질이 다시 중요해집니다. uniform interface 는 논문에서 네 가지로 풀립니다. 자원의 식별, 표현을 통한 자원 조작, 자기 서술적 메시지, 그리고 HATEOAS(하이퍼미디어가 애플리케이션 상태의 엔진이라는 원칙)입니다.

HATEOAS 까지 지키는 API 는 드물어서, Richardson 성숙도 모델이 REST 에 얼마나 가까운지를 단계로 나눕니다. 엔드포인트 하나에 모든 걸 보내는 0단계, 자원마다 URL 을 나누는 1단계, HTTP 메서드와 상태 코드를 의미대로 쓰는 2단계, 응답에 다음에 할 수 있는 링크를 넣는 3단계입니다. 대부분의 "REST API"는 2단계이고, 그 정도로도 충분히 쓸 만합니다. 메서드별 멱등성과 안전성은 [앞선 글](/posts/client-server-protocols/)의 표를 그대로 보시면 됩니다.

계약은 OpenAPI 로 적는 것이 보통입니다. 경로, 메서드, 요청과 응답의 스키마를 YAML 이나 JSON 으로 적어 두면 문서, 클라이언트 SDK, 서버 뼈대, 검증을 거기서 생성할 수 있습니다. REST 자체는 스키마를 요구하지 않지만, 요즘은 OpenAPI 가 사실상 계약서 역할을 합니다.

HTTP 가 REST 에 주는 큰 선물은 캐시입니다. 응답에 `ETag` 를 달아 주면 클라이언트는 다음에 물을 때 그 값을 들고 와서 바뀌었는지만 확인합니다.

```http
GET /users/7 HTTP/1.1
Host: api.example.com
If-None-Match: "v42"
```

```http
HTTP/1.1 304 Not Modified
ETag: "v42"
```

바뀌지 않았다면 본문 없이 304 만 돌아오니 전송량이 줄고, 중간의 CDN 이나 프록시도 같은 규칙으로 캐시할 수 있습니다. 뒤에 나올 GraphQL 이 이 부분에서 불리한 이유가 여기서 보입니다.

REST 의 약점은 화면이 필요로 하는 모양과 자원의 모양이 어긋날 때 드러납니다. 프로필 화면 하나를 그리려고 사용자, 최근 글, 팔로워를 세 번 요청하고, 각 응답에는 화면이 쓰지 않는 필드가 따라옵니다. 쓰지 않는 필드를 받는 것이 오버페칭, 필요한 걸 얻으려고 요청을 더 보내는 것이 언더페칭입니다.

## GraphQL 은 화면이 필요한 모양을 클라이언트가 적습니다

GraphQL 은 서버가 타입으로 이루어진 스키마를 공개하고, 클라이언트가 그 스키마에서 필요한 필드만 골라 질의를 보내는 방식입니다. 프로필 화면에 해당하는 스키마는 이런 모양입니다.

```graphql
type User {
  name: String!
  posts(last: Int): [Post!]!
  followerCount: Int!
}

type Post {
  title: String!
  body: String!
}

type Query {
  user(id: ID!): User
}
```

화면이 쓰는 건 이름, 최근 글 제목 두 개, 팔로워 수뿐입니다. 질의도 정확히 그것만 적습니다.

```graphql
{
  user(id: 7) {
    name
    posts(last: 2) {
      title
    }
    followerCount
  }
}
```

아래 애니메이션은 같은 프로필 화면을 REST 로 채울 때와 GraphQL 로 채울 때를 나란히 보여 줍니다. REST 쪽은 요청이 세 번 나가고 응답마다 화면이 쓰지 않는 필드가 흐리게 남고, GraphQL 쪽은 요청 한 번에 질의와 같은 모양의 응답이 돌아옵니다. 애니메이션의 응답 크기는 설명을 위한 예시 값입니다. REST 도 세 요청을 병렬로 보낼 수는 있지만, 왕복 횟수와 쓰지 않는 필드가 남는다는 점은 달라지지 않습니다.

![휴대폰 프로필 화면(이름 Tedd, 최근 글 2개, 팔로워 128)을 REST 와 GraphQL 로 채우는 비교 애니메이션입니다. REST 는 GET /users/7, /users/7/posts?limit=2, /users/7/followers 를 차례로 보내며 응답 필드 대부분이 흐리게 남고 왕복이 3 으로 늘어납니다. GraphQL 은 POST /graphql 한 번에 질의와 같은 모양의 응답을 받아 왕복 1 로 끝납니다.](@/assets/images/api-rest-vs-graphql.gif)

그렇다고 GraphQL 이 서버를 편하게 만들어 주지는 않습니다. 질의는 필드 단위로 리졸버를 호출하는데, 글 목록을 가져온 뒤 글마다 작성자를 따로 조회하는 식으로 짜면 목록 하나에 쿼리 하나, 글마다 쿼리 하나씩 나갑니다. 이것이 N+1 문제이고, GraphQL 공식 문서도 같은 이름으로 설명합니다. 흔한 해법은 DataLoader 같은 배칭입니다. 한 번의 실행 동안 리졸버들이 요청한 키를 모았다가 한꺼번에 DB 에 묻는 방식입니다.

캐싱과 비용 관리도 따로 챙겨야 합니다. 질의가 POST 본문에 들어 있으면 URL 로 캐시하는 REST 의 방식이 통하지 않고, 클라이언트가 얼마나 깊고 넓은 질의를 보낼지 서버가 통제하지 않으면 한 요청이 서버를 눌러 버릴 수 있습니다. 공식 보안 문서(Security)는 목록 필드의 페이지네이션, 질의 깊이와 너비 제한, 복잡도 분석 같은 수요 제어 장치를 안내합니다. 질의 본문 대신 해시를 보내는 persisted query 는 요청 크기를 줄이고 GET 요청에서 URL 길이 제한을 피하는 방법으로 성능 문서에 소개되어 있고, 보안 문서는 같은 발상을 허용 목록(trusted documents)으로 다루되 공개 API 에는 맞지 않는다고 덧붙입니다.

HTTP 상태 코드는 REST 와 다르게 읽어야 합니다. GraphQL over HTTP 는 아직 작업 초안 단계지만, 응답 미디어 타입으로 `application/graphql-response+json` 을 쓸 때의 규칙을 이렇게 정의합니다. 질의를 파싱하지 못했거나(400) 검증에 실패한(422) 것처럼 요청 자체가 잘못되어 data 가 없는 경우에는 4xx 나 5xx 를 돌려줍니다. 반면 실행 중 일부 필드에서 오류가 나면 data 와 errors 가 같이 담긴 응답이 오고, 이때 상태 코드는 200 번대입니다. 기존 `application/json` 응답은 같은 규칙을 따르되 Content-Type 만 다릅니다. 그래서 클라이언트는 상태 코드만 믿지 말고 본문의 `errors` 필드를 확인해야 합니다. 초안이라 서버 구현마다 차이가 있을 수 있다는 점도 기억해 둘 만합니다.

## RPC 계열은 URL 대신 함수 이름을 부릅니다

RPC 는 원격에 있는 함수를 로컬 함수처럼 부르는 스타일입니다. 자원 중심인 REST 와 달리 "주문 취소"를 `POST /orders/7/cancel` 로 우회하지 않고 `cancelOrder` 라는 이름으로 부릅니다. 이 계열은 계약을 얼마나 엄격히 다루는지로 갈립니다.

JSON-RPC 2.0 은 가장 가벼운 쪽입니다. 명세는 요청과 응답의 JSON 모양만 정하고, 전송은 HTTP 든 소켓이든 상관하지 않습니다.

```json
--> {"jsonrpc": "2.0", "method": "subtract", "params": [42, 23], "id": 1}
<-- {"jsonrpc": "2.0", "result": 19, "id": 1}
```

`id` 가 없는 요청은 notification 이라서 서버가 응답하지 않고, 요청 여러 개를 배열로 묶어 보낼 수도 있습니다. 오류는 `-32601`(Method not found) 같은 고정 코드로 돌려줍니다. 단순한 만큼 스키마와 코드 생성 도구는 따로 붙여야 합니다.

gRPC 는 같은 RPC 에 계약과 성능을 더한 쪽입니다. `.proto` 파일에 서비스와 메시지를 적고 코드를 생성하며, 호출 방식이 네 가지입니다.

```protobuf
service Demo {
  rpc GetUser(UserReq) returns (User);
  rpc ListOrders(OrderReq) returns (stream Order);
  rpc Upload(stream Chunk) returns (UploadSummary);
  rpc Chat(stream ChatMsg) returns (stream ChatMsg);
}
```

아래 애니메이션은 네 가지 호출이 클라이언트와 서버 사이에서 메시지를 어떻게 주고받는지 보여 줍니다. 단항은 요청 하나에 응답 하나, 서버 스트리밍은 요청 하나에 응답이 여러 개, 클라이언트 스트리밍은 반대, 양방향은 양쪽이 순서에 얽매이지 않고 보냅니다. 각 호출은 서버가 상태를 트레일러로 보내며 끝나고, 모두 HTTP/2 스트림 하나 위에서 일어납니다.

![gRPC 호출 네 가지를 보여 주는 애니메이션입니다. Unary, Server streaming, Client streaming, Bidirectional streaming 순서로 행마다 클라이언트에서 서버로 가는 보라색 메시지와 서버에서 클라이언트로 오는 파란색 메시지가 추가되고, 각 호출 끝에 서버가 grpc-status 0 트레일러를 보냅니다. 양방향 행에서는 메시지가 서로 교차하며, 마지막에는 모두 하나의 HTTP/2 스트림 위에서 동작한다는 요약이 나옵니다.](@/assets/images/api-grpc-call-types.gif)

gRPC 공식 문서는 클라이언트가 호출을 기다릴 시간을 deadline 으로 정할 수 있고, 시간이 지나면 호출이 `DEADLINE_EXCEEDED` 오류로 끝난다고 설명합니다. 어느 쪽이든 호출을 취소할 수 있는데, 취소 전에 이미 바뀐 상태는 되돌려지지 않는다는 점도 문서에 있습니다. 마이크로서비스처럼 호출이 여러 단계로 이어지는 구조에서는 deadline 이 단계마다 전파되어야 한쪽이 느릴 때 전체가 같이 매달리지 않습니다. 브라우저 쪽 제약인 gRPC-Web 은 [앞선 글](/posts/client-server-protocols/)에 정리해 두었습니다.

tRPC 는 계약을 다른 방식으로 풉니다. 공식 문서는 tRPC 를 TypeScript 모노레포를 염두에 둔 RPC 구현으로 소개하고, URL 이 아니라 함수를 부르는 것이 핵심이라고 설명합니다. 서버에 프로시저를 정의하면 그 타입이 그대로 클라이언트로 이어져서, `.proto` 같은 별도 정의 파일 없이 `api.users.getById({ id: 1 })` 형태로 호출하고 타입 검사를 받습니다. 대신 클라이언트와 서버가 모두 TypeScript 여야 하고 타입을 공유할 수 있는 구조(보통 모노레포)여야 합니다. 안드로이드 앱이나 외부 파트너에게 공개하는 API 에는 맞지 않습니다.

## 일이 생기면 알려 달라: 폴링과 웹훅

결제를 외부 결제사에 맡겼다고 해 봅시다. 사용자가 결제를 마치는 시점은 결제사만 압니다. 우리 서버가 알아내는 방법은 두 가지입니다. 계속 물어보거나(폴링), 결제사가 끝났을 때 우리 주소로 알려 주거나(웹훅)입니다.

아래 애니메이션은 두 방식을 같은 사건으로 비교합니다. 위쪽 폴링은 5초마다 `GET /payments/123` 을 보내며 PENDING 을 세 번 받고, 결제가 끝난 뒤 다음 폴링에서야 PAID 를 얻습니다. 아래쪽 웹훅은 결제가 끝나는 순간 결제사가 `POST /webhooks/payments` 를 보냅니다. 서명 검증 뒤에 우리 쪽 DB 장애로 500 이 나가고, 결제사가 백오프 후 다시 보내 200 을 받고, 같은 이벤트가 한 번 더 도착했지만(200 이 결제사에 닿기 전에 연결이 끊겨 결제사가 다시 보낸 경우입니다) 이미 처리한 id 라 저장 없이 200 으로 넘어가는 과정까지 이어집니다.

![결제 완료를 알아내는 두 방식을 비교하는 애니메이션입니다. 위쪽 폴링 타임라인은 5초마다 GET /payments/123 을 보내 PENDING 을 세 번 받고 결제 완료 뒤 다음 폴링에서 PAID 를 받아 요청 4번과 3초 지연이 생깁니다. 아래쪽 웹훅 타임라인은 결제 완료 즉시 결제사가 POST /webhooks/payments 를 보내고, 서명 검증 뒤 500 으로 실패하면 재시도로 200 을 받으며, 200 이 결제사에 닿기 전에 연결이 끊겨 같은 이벤트 evt_123 이 다시 오면 이미 처리한 id 라 저장 없이 200 으로 응답합니다.](@/assets/images/api-polling-vs-webhook.gif)

폴링은 단순합니다. 받는 쪽이 공개 엔드포인트를 열 필요가 없고 방화벽도 건드리지 않습니다. 대신 요청 수와 지연이 간격에 묶입니다. 간격을 줄이면 빨라지지만 빈 요청이 늘고, 늘리면 반대가 됩니다. 웹훅은 이 묶음이 풀리는 대신 책임이 받는 쪽으로 넘어옵니다. 받는 쪽이 인터넷에 열린 주소를 갖고, 보낸 사람이 진짜인지 확인하고, 같은 이벤트가 여러 번 와도 한 번만 처리해야 합니다.

서명 검증은 그 책임의 첫 번째입니다. 공개된 주소로 누구나 POST 를 보낼 수 있으니 결제사가 보낸 게 맞는지 확인해야 하는데, 방식은 대체로 같습니다. 양쪽이 비밀 키를 공유하고, 보내는 쪽이 본문에 HMAC 서명을 붙여 헤더로 보냅니다. 업계 표준을 만들려는 Standard Webhooks 명세는 `webhook-id`, `webhook-timestamp`, `webhook-signature` 세 헤더를 쓰고, 서명 대상은 `메시지id.타임스탬프.본문` 을 이어 붙인 문자열의 HMAC-SHA256 을 base64 로 인코딩한 값이며 헤더에는 `v1,` 접두어가 붙습니다. 값이 공백으로 구분된 목록인 이유는 키를 교체하는 동안 서명이 둘 이상 올 수 있어서입니다. GitHub 는 `X-Hub-Signature-256` 헤더에 `sha256=` 로 시작하는 HMAC 헥스 값을 담아 보내고, Stripe 는 `Stripe-Signature` 헤더에 `t=타임스탬프,v1=서명` 형식으로 보냅니다. 형식은 달라도 세 곳 모두 일반 문자열 비교(`==`)를 쓰지 말고 상수 시간 비교를 쓰라고 안내합니다. 키 처리는 명세마다 다릅니다. Standard Webhooks 는 비밀 값에서 `whsec_` 접두어를 뗀 나머지를 base64 디코드한 바이트를 키로 쓰고, Stripe 는 stripe-node 소스에서 확인되는 대로 `whsec_` 로 시작하는 문자열을 그대로 HMAC 키로 씁니다. 서명 대상은 보낸 바이트 그대로여야 해서, JSON 을 파싱했다가 다시 직렬화한 값으로 계산하면 공백 하나만 달라도 검증이 실패합니다.

두 번째는 재전송 방지입니다. 서명이 맞더라도 공격자가 예전 요청을 그대로 다시 보내면 통과하기 때문에, 타임스탬프가 현재 시각과 허용 오차 안에 있는지 같이 확인합니다. Standard Webhooks 는 구체적인 허용 오차를 정해 두지 않았고, Stripe 의 공식 라이브러리는 기본값이 5분입니다. Stripe 문서는 허용 오차를 0 으로 두면 최신성 검사가 아예 꺼진다는 경고도 달아 두었습니다.

세 번째는 멱등 처리입니다. 웹훅은 보내는 쪽이 성공 응답을 못 받으면 다시 보내는 구조라서, 받는 쪽은 같은 이벤트를 여러 번 받을 수 있다고 가정해야 합니다. Standard Webhooks 는 2xx 가 아닌 모든 결과(타임아웃, 연결 끊김 포함)를 실패로 보고, 재시도 간격은 며칠에 걸친 지수 백오프를 권합니다. Stripe 는 라이브 모드에서 최대 3일 동안 지수 백오프로 재전송합니다. 이벤트 id 는 재시도 때도 바뀌지 않기 때문에, 처리한 id 를 저장해 두고 이미 있으면 건너뛰면 됩니다.

```kotlin
fun verify(secret: String, id: String, ts: String, body: ByteArray, signature: String): Boolean {
    val key = Base64.getDecoder().decode(secret.removePrefix("whsec_"))   // 키는 whsec_ 뒤를 base64 디코드한 바이트
    val mac = Mac.getInstance("HmacSHA256").apply { init(SecretKeySpec(key, "HmacSHA256")) }
    val expected = Base64.getEncoder().encodeToString(mac.doFinal("$id.$ts.".toByteArray() + body))
    return signature.split(" ").any {
        it.startsWith("v1,") &&
            MessageDigest.isEqual(it.removePrefix("v1,").toByteArray(), expected.toByteArray())
    }
}

fun handleWebhook(id: String, ts: String, signature: String, body: ByteArray): Int {
    val sent = ts.toLongOrNull() ?: return 400
    if (abs(Instant.now().epochSecond - sent) > 300) return 400
    if (!verify(secret, id, ts, body, signature)) return 401
    db.transaction {
        if (processedEvents.insertIfAbsent(id)) outbox.insert(id, body)   // 처리 이력과 작업 기록이 함께 커밋
    }
    return 200   // 별도 워커가 outbox 를 읽어 큐로 보낸다
}
```

예시 코드에서 `insertIfAbsent` 는 이벤트 id 에 유니크 제약을 건 테이블이라고 생각하시면 됩니다. 확인-후-삽입을 두 단계로 나누면 같은 이벤트가 동시에 두 번 들어왔을 때 둘 다 통과하니, 삽입의 성공 여부로 판단해야 합니다. 처리 이력과 작업 기록(outbox)은 한 트랜잭션으로 묶습니다. 이력만 남고 큐 전달이 실패하면 재전송된 이벤트가 중복으로 버려져 이벤트가 사라지기 때문입니다. 트랜잭션이 실패하면 예외로 500 이 나가 결제사가 다시 보내고, 커밋된 뒤에는 별도 워커가 outbox 를 큐로 옮깁니다. 이렇게 큐로 넘기는 구조도 중요합니다. Stripe 문서는 복잡한 로직에 들어가기 전에 먼저 2xx 를 돌려주라고 하고, Standard Webhooks 는 보내는 쪽의 요청 제한 시간을 15초에서 30초 사이로 권합니다. 받는 쪽이 느려서 시간 초과가 나면 보내는 쪽에는 실패로 보이고, 같은 이벤트가 다시 오는 악순환이 시작됩니다. 검증과 기록까지만 요청 안에서 하고 실제 처리는 큐로 넘기는 편이 안전합니다.

서버에서 클라이언트로 계속 흘려 보내는 SSE 와 WebSocket 은 연결을 유지한다는 점에서 웹훅과 성격이 다릅니다. 두 방식의 핸드셰이크와 모바일에서의 비용은 [이 글](/posts/client-server-protocols/)에서 다뤘습니다.

## 비동기 메시징은 호출 대신 사실을 발행합니다

지금까지의 방식은 누군가 누군가를 직접 부릅니다. 비동기 메시징은 호출하는 대신 "주문이 생성되었다"는 사실을 브로커에 발행하고, 관심 있는 쪽이 알아서 가져가게 합니다. 발행하는 쪽은 누가 읽는지 몰라도 되고, 읽는 쪽이 잠시 죽어 있어도 메시지는 브로커에 남아 있습니다.

브로커는 크게 큐와 로그로 갈립니다. RabbitMQ 같은 AMQP 브로커는 소비자가 메시지를 가져가고 확인하면 큐에서 사라지는 쪽이고, Kafka 는 메시지를 로그로 남겨 두고 소비자가 자기 위치(오프셋)를 들고 읽는 쪽이라 같은 이벤트를 여러 소비자가 서로 다른 시점에 다시 읽을 수 있습니다. Kafka 의 구조는 [Kafka 글](/posts/apache-kafka/)에서, 이벤트를 저장소로 삼는 설계는 [CQRS 와 이벤트 소싱 글](/posts/cqrs-event-sourcing/)에서 다뤘습니다.

계약은 AsyncAPI 로 적습니다. AsyncAPI 문서는 이벤트 기반 시스템에서 송신자와 수신자 사이의 통신 계약으로, 송신자가 보내야 하는 페이로드와 수신자가 기대할 수 있는 메시지 속성을 기술합니다. OpenAPI 가 요청-응답 API 의 명세서라면, AsyncAPI 는 채널과 메시지 쪽의 명세서입니다.

## 무엇을 고를까

공개 API 라면 REST 와 OpenAPI 입니다. 어떤 언어의 클라이언트든 curl 한 줄로 시험해 볼 수 있고, 캐시와 인증, 모니터링 도구가 이미 갖춰져 있습니다. 모바일, 웹, 워치처럼 화면마다 필요한 데이터가 크게 다른 클라이언트가 한 백엔드를 공유한다면 GraphQL 이 왕복과 오버페칭을 줄여 줍니다. 대신 N+1, 캐시, 질의 비용을 서버가 책임져야 합니다.

내부 서비스끼리 높은 빈도로 호출하는 구간이라면 gRPC 가 맞습니다. 타입 안전한 코드 생성과 deadline, 스트리밍이 기본으로 들어 있습니다. 프론트엔드와 백엔드가 모두 TypeScript 이고 한 저장소에 있다면 tRPC 는 스키마 관리 자체를 없애 줍니다. 외부 시스템의 이벤트를 받아야 한다면(결제, 배송, 코드 저장소) 웹훅이고, 서명 검증과 멱등 처리를 같이 설계해야 합니다. 화면에 실시간으로 밀어 줘야 한다면 SSE 나 WebSocket 을 쓰고, 서비스 사이에서 이벤트를 느슨하게 전달하려면 브로커를 둡니다. 거래 상대인 기관이 SOAP 를 요구한다면 따릅니다. 그 연동만 어댑터로 감싸 두면 나머지 시스템으로 XML 이 번지지 않습니다.

저는 대부분 REST 와 OpenAPI 로 시작하고, 왕복이나 타입 안전성, 실시간성이 실제로 문제가 되는 구간에만 다른 스타일을 하나씩 추가하는 편을 권합니다. 스타일이 늘어날수록 인증, 에러 규약, 관측, 문서가 스타일 수만큼 따로 필요해지기 때문입니다.

## 요청은 어느 서버가 받을까

API 모양을 정했으면 두 번째 질문입니다. 서버를 한 대에서 여러 대로 늘리는 이유는 보통 세 가지입니다. 트래픽이 한 대의 한계를 넘는 수평 확장, 한 대가 죽어도 서비스가 이어지는 장애 격리, 서버를 하나씩 바꿔 가며 배포하는 무중단 배포입니다. 그런데 클라이언트는 서버 주소를 하나만 압니다. 그 하나가 여러 서버 앞에 서서 요청을 나눠 주는 것이 로드 밸런서입니다.

요청 경로에서 로드 밸런서는 보통 여러 겹입니다. 도메인 이름을 IP 로 바꾸는 DNS 단계에서 지역별로 다른 주소를 돌려주는 전역 분산(GSLB)이 먼저 있고, 그 주소가 가리키는 L4 나 L7 로드 밸런서가 서버 풀로 요청을 나눕니다. 서비스 메시를 쓰는 환경에서는 서비스마다 옆에 붙은 프록시가 또 한 번 나누고, gRPC 처럼 클라이언트 라이브러리가 서버 목록을 알고 호출마다 직접 서버를 고르는 클라이언트 측 로드 밸런싱도 있습니다. gRPC 문서는 이 방식을 프록시가 데이터 경로에 끼지 않아 추가 홉이 없다는 점에서 고성능에 유리하지만, 그만큼 클라이언트가 복잡해지고 신뢰할 수 있어야 한다고 설명합니다.

## L4 는 연결을, L7 은 요청을 봅니다

같은 로드 밸런서라도 어느 계층을 보느냐에 따라 동작이 다릅니다. L4 는 TCP 연결 단위로 서버를 고릅니다. 출발지와 목적지의 IP, 포트만 보고, 연결이 맺어지는 순간 서버 하나를 골라 그 연결의 모든 패킷을 그쪽으로 보냅니다. 그 연결 위로 요청이 몇 개가 오든 같은 서버가 받습니다. TLS 를 종료하지 않는 L4 라면 암호화된 안쪽을 읽을 수 없으니 그대로 통과시킵니다. L4 라고 해서 TLS 를 못 끝내는 것은 아니어서, AWS NLB 의 TLS 리스너처럼 L4 에서 TLS 를 종료하는 제품도 있습니다.

L7 은 TLS 를 자기가 끝내고(종료) HTTP 요청을 읽습니다. 그래서 요청마다 경로, 헤더, 쿠키를 보고 서버를 고를 수 있습니다. `/api/*` 는 API 서버 풀로, `/img/*` 는 정적 파일 풀로 보내는 식입니다. 원래 클라이언트의 IP 는 연결의 출발지가 로드 밸런서로 바뀌어 사라지므로, `X-Forwarded-For` 같은 헤더에 적어서 서버에 넘깁니다.

아래 애니메이션은 같은 요청 세 개(주문 조회, 로고 이미지, 결제)가 L4 와 L7 에서 어떻게 달라지는지 보여 줍니다. 위쪽 L4 에서는 연결 하나를 서버 B 가 받으니 요청 세 개가 모두 B 로 가고, 아래쪽 L7 에서는 요청마다 경로를 읽어 API 풀과 정적 풀로 갈라집니다.

![L4 와 L7 로드 밸런서의 차이를 보여 주는 애니메이션입니다. 위쪽 L4 는 클라이언트의 연결 하나를 서버 B 에 고정해 그 위의 GET /api/orders, GET /img/logo.png, POST /api/pay 가 모두 B 로 가며 TLS 는 암호화된 채 통과합니다. 아래쪽 L7 은 TLS 를 종료한 뒤 요청마다 경로를 읽어 /api/* 는 api-1 과 api-2 에 번갈아, /img/* 는 static-1 로 보내고 X-Forwarded-For 헤더를 추가합니다.](@/assets/images/lb-l4-vs-l7.gif)

L4 는 읽을 게 적어서 빠르고 HTTP 가 아닌 프로토콜도 다룹니다. L7 은 경로·헤더·쿠키 기반 라우팅, TLS 종료, 실패한 요청의 재시도 같은 일을 할 수 있는 대신 요청을 파싱하는 비용을 치릅니다. gRPC 문서도 이 균형을 짚습니다. L3/L4 는 처리가 적어 지연과 비용이 낮고, L7 은 HTTP/2 에서 한 클라이언트의 스트림을 여러 백엔드로 나눌 수 있어 연결마다 부하가 크게 다를 때 유리하다고 합니다. gRPC 처럼 오래 유지되는 연결에서 호출이 많이 오가는 서비스를 L4 뒤에 두면, 연결 단위로 고정되는 탓에 호출이 한 서버로 쏠릴 수 있다는 뜻입니다.

## 분배 알고리즘은 앞 방식의 한계를 하나씩 메웁니다

서버를 어떻게 고르느냐에는 이름이 붙은 방식이 여럿 있는데, 따로 외우기보다 앞 방식이 어디서 깨지는지로 이어서 보면 흐름이 잡힙니다.

가장 단순한 것이 라운드 로빈입니다. 서버를 차례대로 한 번씩 돌립니다. 상태가 필요 없고, 요청 처리 시간이 비슷하고 서버 사양이 같다면 충분합니다. nginx 의 기본 방식도 가중치가 붙은 라운드 로빈이고, AWS ALB 의 기본 라우팅 알고리즘도 라운드 로빈입니다. 서버 사양이 다르면 첫 번째 한계가 나옵니다. 코어가 두 배인 서버도 같은 몫을 받으니 가중 라운드 로빈으로 서버마다 가중치를 줘서 몫을 비례하게 합니다. nginx 에서는 `weight` 이고 기본값은 1 입니다.

```nginx
upstream api {
    server 10.0.0.11 weight=3;   # 코어가 세 배인 서버
    server 10.0.0.12;
    server 10.0.0.13;
}
```

가중치로도 못 푸는 문제는 요청의 길이가 제각각인 경우입니다. 대부분은 1ms 에 끝나는 조회인데 가끔 파일 업로드나 긴 스트리밍이 섞인다면, 순서대로 돌리다가 긴 요청이 한 서버에 몰릴 수 있습니다. 그 서버는 느려지는데 라운드 로빈은 모르는 척 다음 요청을 또 보냅니다. 그래서 지금 처리 중인 연결이 가장 적은 서버를 고르는 최소 연결(least connections)이 나옵니다. 아래 애니메이션은 동일한 서버 세 대에 같은 요청 아홉 개가 도착할 때 두 방식이 어떻게 갈라지는지 보여 줍니다. R1, R4, R7 은 오래 걸리는 요청입니다.

![동일한 서버 S1, S2, S3 에 요청 R1 부터 R9 가 하나씩 도착하는 것을 라운드 로빈(왼쪽)과 최소 연결(오른쪽)로 나누는 애니메이션입니다. R1, R4, R7 은 7틱이 걸리는 긴 요청이고 나머지는 1틱입니다. 라운드 로빈은 순서대로 배정하다 보니 긴 요청 셋이 모두 S1 에 몰려 S1 의 활성 요청 수가 가장 커지고, 최소 연결은 활성 연결이 가장 적은 서버를 고르므로 긴 요청이 서버들에 흩어집니다. 마지막에는 가중치를 붙이면 서버 사양 차이도 반영할 수 있다는 한 줄이 나옵니다.](@/assets/images/lb-round-robin-vs-least-connections.gif)

라운드 로빈은 R1, R4, R7 이 모두 S1 에 배정되어 S1 의 피크 활성 수가 3 까지 올라갑니다. 최소 연결은 긴 요청이 서버마다 하나씩 흩어져 세 서버 모두 피크가 1 입니다. 서버 사양이 다르면 여기에도 가중치가 붙습니다. nginx 의 `least_conn` 은 서버 가중치를 고려해서 활성 연결이 가장 적은 서버를 고르고, 같은 값이 여럿이면 가중 라운드 로빈으로 정합니다.

```nginx
upstream api {
    least_conn;
    server 10.0.0.11 weight=3 max_fails=3 fail_timeout=30s;
    server 10.0.0.12;
    server 10.0.0.13 backup;     # 위 서버들이 모두 불가능할 때만 사용
}
```

HAProxy 의 문서는 `leastconn` 을 LDAP, SQL 처럼 세션이 아주 긴 프로토콜에 권하고 짧은 HTTP 세션에는 잘 맞지 않는다고 적어 두었습니다. 반면 AWS ALB 는 라우팅 알고리즘으로 `least_outstanding_requests` 를 제공하며, 요청의 복잡도나 대상 서버의 처리 능력이 서로 다를 때 쓰라고 안내합니다. 같은 방식이라도 연결을 세는지 진행 중인 요청을 세는지, 그리고 프로토콜이 무엇인지에 따라 권장이 달라집니다.

활성 연결 수도 서버의 상태를 완벽히 말해 주지는 못합니다. 연결 수는 같아도 한 서버가 더 느릴 수 있고, 이를 반영하려는 것이 응답 시간이 짧은 서버를 고르는 방식입니다. nginx 의 `least_time` 이 평균 응답 시간과 활성 연결 수를 함께 봅니다. 이 지시어는 오랫동안 상용 구독 기능이었고 문서에는 1.31.0 이후 오픈소스에도 포함된다는 표기가 있으므로, 쓰기 전에 사용 중인 버전의 문서를 확인하는 편이 안전합니다.

문제는 로드 밸런서도 여러 대일 수 있다는 점입니다. 모든 로드 밸런서가 "지금 가장 한가한 서버"를 똑같이 고르면 그 서버로 요청이 한꺼번에 몰립니다. 서버 상태를 로드 밸런서끼리 항상 정확히 공유하기도 어렵습니다. 그래서 서버를 무작위로 둘만 뽑아서 둘 중 더 한가한 쪽을 고르는 Power of Two Choices 가 쓰입니다. 전체를 훑지 않아도 되고 한쪽으로 몰리지도 않습니다. nginx 에서는 `random two least_conn;` 으로 쓰고, Envoy 의 least request 는 기본 선택 수가 2 라서 서버 둘을 무작위로 뽑아 활성 요청이 적은 쪽을 고르는 P2C 로 동작합니다. Envoy 는 서버 가중치가 서로 다르면 가중 라운드 로빈 스케줄로 바뀌어 요청 수에 반비례하게 가중치를 조정한다고 문서에 적혀 있습니다.

여기까지는 어느 서버든 상관없는 요청을 나누는 이야기였습니다. 같은 사용자나 같은 키는 같은 서버로 가야 하는 경우도 있습니다. 서버 로컬 캐시에 그 사용자의 데이터가 있을 때가 그렇습니다. 가장 단순한 방법은 클라이언트 IP 를 해시해서 서버를 고르는 IP 해시입니다. nginx 의 `ip_hash` 는 IPv4 주소의 앞 세 옥텟(IPv6 는 전체)을 해시 키로 씁니다.

```nginx
upstream api {
    ip_hash;
    server 10.0.0.11;
    server 10.0.0.12;
    server 10.0.0.13;
}
```

문제는 서버 수가 바뀔 때입니다. 해시를 서버 수로 나눈 나머지로 서버를 정하는 방식(hash mod N)에서는 N 이 바뀌면 거의 모든 키의 담당 서버가 바뀝니다. 캐시 서버 앞이라면 거의 모든 캐시가 한꺼번에 무효가 됩니다. 아래 애니메이션은 열두 개 키가 서버 셋에서 넷으로 늘 때 hash mod N 은 대부분의 키가 옮겨 가는 반면, 링 위에 서버와 키를 올려 시계 방향 첫 서버를 담당으로 정하는 일관된 해싱(consistent hashing)은 새 서버와 바로 앞 서버 사이의 키만 옮겨 간다는 것을 보여 줍니다.

![키 12개가 서버 3대에서 4대로 늘 때 얼마나 옮겨 가는지 보여 주는 애니메이션입니다. 1부에서는 표로 hash mod 3 과 hash mod 4 의 담당 서버를 비교해 서버가 바뀐 키를 강조하며 대부분의 키가 옮겨 갑니다. 2부에서는 0 부터 359 까지의 원형 링에 서버 S1, S2, S3 와 키를 놓고 시계 방향 첫 서버로 담당을 정한 뒤, 서버 S4 를 추가하면 S4 와 바로 앞 서버 사이의 키만 S4 로 이동합니다. 마지막에는 가상 노드와 nginx 의 hash 지시어에 consistent 를 붙이는 설정을 언급합니다.](@/assets/images/lb-modulo-vs-consistent-hash.gif)

서버가 셋에서 넷으로 늘 때 hash mod N 은 열두 개 키 중 9개가 다른 서버로 옮겨 갑니다. 링에서는 S4 를 위치 210 에 추가했을 때 k6, k7, k8 세 개만 S3 에서 S4 로 옮겨 갑니다.

nginx 의 `hash` 지시어에 `consistent` 를 붙이면 이 방식이 됩니다. 문서는 ketama 방식을 쓰고, 서버를 추가하거나 제거해도 소수의 키만 다른 서버로 옮겨 간다고 설명합니다. 붙이지 않으면 서버 수가 바뀔 때 대부분의 키가 다시 배치될 수 있다고 경고합니다.

```nginx
upstream cache {
    hash $request_uri consistent;
    server 10.0.0.21;
    server 10.0.0.22;
    server 10.0.0.23;
}
```

HAProxy 는 `hash-type consistent` 로 같은 효과를 냅니다. 문서에는 서버가 올라가거나 내려갈 때 그 서버에 연결되어 있던 키만 이동하고, 서버를 추가해도 일부 매핑만 재배치되므로 캐시에 이상적이라고 적혀 있습니다. 다만 원리상 분포가 아주 고르지는 않아서 서버의 가중치나 ID 를 조절해야 할 수 있다는 점도 같이 적혀 있습니다. 서버가 링 위에 한 점씩만 있으면 간격이 들쭉날쭉해 어떤 서버는 훨씬 넓은 구간을 맡는데, 서버 하나를 링 위 여러 지점에 흩어 놓는 가상 노드가 이 편차를 줄입니다. 트리를 서버의 여러 복사본으로 채운다는 문서의 설명이 이 가상 노드에 해당하고, nginx 의 ketama 도 서버마다 여러 점을 둡니다.

Envoy 도 같은 계열을 제공합니다. ring hash 는 호스트를 원 위에 해시해 놓고 요청 해시에서 시계 방향으로 가장 가까운 호스트를 고르고, Maglev 는 고정 크기 조회 테이블을 만들어 호스트가 바뀔 때의 변동을 줄이는 쪽입니다. 이쪽은 요청이 해시할 값(헤더, 쿠키 등)을 라우팅 설정에서 지정해 주어야 동작합니다.

## 헬스 체크는 죽은 서버를 풀에서 뺍니다

어떤 알고리즘을 쓰든 죽은 서버로 요청을 보내면 소용이 없습니다. 로드 밸런서는 서버의 상태를 계속 확인해서 정상인 서버에게만 요청을 보냅니다. 방식은 두 가지입니다. 능동(active) 방식은 로드 밸런서가 주기적으로 `GET /healthz` 같은 요청을 보내 확인하고, 수동(passive) 방식은 실제 요청이 실패한 횟수를 보고 판단합니다.

nginx 오픈소스는 수동 방식입니다. `max_fails`(기본값 1)번 실패하면 `fail_timeout`(기본값 10초) 동안 그 서버를 쓸 수 없는 것으로 취급합니다. 주기적인 헬스 체크를 하는 동적 구성 그룹은 문서에 상용 구독의 기능으로 적혀 있습니다. 수동 방식의 단점은 첫 실패를 실제 사용자 요청이 맞는다는 점이고, 능동 방식은 사용자와 무관하게 미리 알아낸다는 점입니다.

AWS ALB 는 능동 방식이고 설정값이 명확합니다. 문서의 대상 그룹 헬스 체크 기본값은 확인 간격 30초, 응답 제한 시간 5초, 비정상 판정까지 연속 실패 2회, 정상 복귀까지 연속 성공 5회, 성공 코드 200 입니다(인스턴스나 IP 대상 기준). 문서에 따르면 연속 실패가 임계값을 넘으면 서버를 서비스에서 빼고, 연속 성공이 임계값을 넘으면 다시 넣습니다. 한 가지 눈여겨볼 점은 대상 그룹의 모든 서버가 비정상이면 ALB 가 상태와 무관하게 모든 대상으로 요청을 보내는 fail-open 입니다. 전부 거절하는 것보다는 일부라도 성공하길 기대하는 선택입니다.

아래 애니메이션은 이 과정을 체크 주기 단위로 따라갑니다. 설정은 확인 간격 5초, 비정상 판정 연속 3회 실패, 정상 복귀 연속 2회 성공이라는 예시 값입니다. 서버 S2 가 고장 나면 실패 횟수가 1/3, 2/3 로 쌓이는 동안은 S2 도 요청을 받아서 일부 사용자 요청이 실패하고, 3/3 이 되는 순간 풀에서 빠져 요청이 S1 과 S3 로만 갑니다. 복구된 뒤에는 성공이 1/2, 2/2 로 쌓이고 다시 풀로 돌아옵니다.

![로드 밸런서가 S1, S2, S3 에 GET /healthz 를 주기적으로 보내는 헬스 체크 애니메이션입니다. 설정은 interval 5초, unhealthy 3회, healthy 2회입니다. S2 가 장애가 나면 실패 횟수가 1/3, 2/3 로 쌓이는 동안 S2 로 가는 일부 사용자 요청이 실패하고, 3/3 이 되면 S2 가 회색 점선 박스의 DOWN 상태가 되어 요청이 S1 과 S3 로만 갑니다. S2 가 복구되면 성공이 1/2, 2/2 로 쌓여 UP 으로 돌아오고 트래픽이 복귀합니다. 이어지는 배포 장면에서는 S3 가 DRAINING 상태가 되어 새 요청은 받지 않고 진행 중인 요청만 마저 처리한 뒤 제외됩니다.](@/assets/images/lb-health-check-failover.gif)

체크 6번을 따라가 보면 S2 는 #2 에서 503, #3 에서 timeout, #4 에서 503 으로 연속 세 번 실패하고 #4 에서 DOWN 이 됩니다. #5 와 #6 에서 연속 두 번 성공해 #6 에 다시 UP 이 됩니다. 풀에서 빠지기 전인 #2 와 #3 주기에는 S2 로 간 사용자 요청이 2개씩 실패하고, #4 와 #5 에는 요청이 S1 과 S3 로만 갑니다.

임계값은 트레이드오프입니다. 실패 횟수를 작게 잡으면 빨리 빼지만 순간적인 흔들림에도 서버가 풀에서 빠집니다. 크게 잡으면 흔들림에는 강하지만 고장 난 서버로 가는 요청이 그만큼 늘어납니다. 복귀 임계값을 크게 두는 것은, 막 살아난 서버에 요청이 한꺼번에 몰려 다시 죽는 일을 피하려는 장치로 볼 수 있습니다.

배포할 때는 헬스 체크가 감지하기를 기다리지 않고 서버를 직접 뺍니다. 그냥 끄면 처리 중이던 요청이 끊기므로, 새 요청 전달만 멈추고 진행 중인 요청이 끝나기를 기다리는 연결 드레이닝(connection draining)을 씁니다. ALB 에서는 이를 deregistration delay 라고 부르고 기본 대기 시간이 300초입니다. 문서에 따르면 처리 중인 요청과 활성 연결이 없으면 지연 시간이 지나기를 기다리지 않고 바로 등록 해제가 끝납니다. 반대로 대기 시간 안에 대상 서버가 연결을 먼저 끊으면 클라이언트는 500번대 오류를 받습니다. 서버를 종료할 때는 요청을 끝낸 뒤에 연결을 닫도록 만들어야 한다는 뜻입니다.

## 상태를 서버에 두지 마세요, 그리고 로드 밸런서도 이중화합니다

REST 의 stateless 제약이 여기서 실리를 얻습니다. 로그인 세션을 서버 메모리에 두면 사용자가 다음 요청에서 다른 서버로 갔을 때 세션이 없습니다. 이를 피하려는 장치가 세션 고정(sticky session)입니다. 로드 밸런서가 쿠키를 발급해 같은 사용자를 같은 서버로 보냅니다. ALB 의 문서도 이를 켜면 첫 선택에만 라우팅 알고리즘이 쓰이고 이후 요청은 알고리즘을 거치지 않고 같은 서버로 간다고 설명합니다. 하지만 그 서버가 죽거나 배포로 내려가면 세션도 같이 사라지고, 한 서버에 사용자가 쏠려도 분산이 안 됩니다. 저는 상태를 Redis 같은 공유 저장소로 빼서 어느 서버로 가도 같은 세션을 읽게 만드는 쪽을 먼저 택합니다. 서버를 상태 없이 만들면 앞에서 본 모든 알고리즘과 드레이닝이 부담 없이 돌아갑니다. 세션 방식의 선택은 [JWT 와 세션 글](/posts/jwt-vs-session/)에서 다뤘습니다.

TLS 는 로드 밸런서가 끝내는 편이 일반적입니다. 인증서를 한곳에서 관리하고 서버는 평문이나 사설망 안의 가벼운 암호화로 받으며, L7 라우팅을 하려면 어차피 내용을 읽어야 합니다. 로드 밸런서에서 서버까지도 암호화해야 한다면 다시 암호화(재암호화)해서 보냅니다. 앞에서 본 것처럼 TLS 를 종료하지 않는 L4 는 암호화된 채로 통과시켜 서버가 TLS 를 끝냅니다.

로드 밸런서 자체가 죽으면 모든 게 멈추니 이중화가 필요합니다. 자체 운영한다면 keepalived 와 VRRP 로 두 대가 가상 IP 하나를 공유하는 방식이 흔합니다. 한 대가 활성이고 다른 한 대가 대기하다가, 활성이 응답하지 않으면 대기 쪽이 가상 IP 를 넘겨받는 active-passive 입니다. 둘 다 트래픽을 받는 active-active 는 용량이 늘지만 앞단에서 어떻게 나눌지를 따로 정해야 합니다. 클라우드의 관리형 로드 밸런서(ALB 등)는 이 이중화를 서비스가 맡아 줍니다. 지역을 넘는 분산은 앞에서 말한 DNS 기반 GSLB 가 지역별로 다른 주소를 돌려주거나, 같은 IP 를 여러 지역에서 광고해서 가장 가까운 곳으로 가게 하는 Anycast 로 합니다.

## 마무리하며

API 스타일은 호출이 어떤 모양이어야 하는지에서, 로드 밸런서는 요청이 어떤 성질이어야 나눌 수 있는지에서 출발해 고르면 후회가 적습니다. 요청 사이에 상태가 없으면 아무 서버나 받아도 되니 단순한 라운드 로빈과 REST 로 충분하고, 요청이 길거나 상태가 있으면 그 사정에 맞는 알고리즘과 스타일을 필요한 구간에만 더하면 됩니다.

## 참고 자료

- [Fielding, Architectural Styles and the Design of Network-based Software Architectures (2000), Chapter 5](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm)
- [SOAP Version 1.2 Part 1: Messaging Framework (W3C)](https://www.w3.org/TR/soap12-part1/)
- [OpenAPI Specification](https://spec.openapis.org/oas/latest.html)
- [GraphQL: Performance](https://graphql.org/learn/performance/)
- [GraphQL: Security](https://graphql.org/learn/security/)
- [GraphQL over HTTP (Working Draft)](http://http-spec.graphql.org/draft/)
- [JSON-RPC 2.0 Specification](https://www.jsonrpc.org/specification)
- [gRPC: Core concepts](https://grpc.io/docs/what-is-grpc/core-concepts/)
- [gRPC Load Balancing](https://grpc.io/blog/grpc-load-balancing/)
- [tRPC: Concepts](https://trpc.io/docs/concepts)
- [AsyncAPI: AsyncAPI document](https://www.asyncapi.com/docs/concepts/asyncapi-document)
- [Standard Webhooks specification](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md)
- [GitHub Docs: Validating webhook deliveries](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries)
- [Stripe Docs: Receive Stripe events in your webhook endpoint](https://docs.stripe.com/webhooks)
- [nginx: ngx_http_upstream_module](https://nginx.org/en/docs/http/ngx_http_upstream_module.html)
- [Envoy: Load balancers](https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/load_balancers)
- [HAProxy Configuration Manual (3.0)](https://docs.haproxy.org/3.0/configuration.html)
- [AWS: Health checks for Application Load Balancer target groups](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html)
- [AWS: Edit target group attributes for your Application Load Balancer](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html)
- [AlgoMaster: How Load Balancers Actually Distribute Traffic](https://blog.algomaster.io/p/how-load-balancers-actually-distribute-traffic)
- [AlgoMaster: Load Balancing Algorithms Explained with Code](https://blog.algomaster.io/p/load-balancing-algorithms-explained-with-code)
- [AlgoMaster: Real-Time Communication Patterns](https://blog.algomaster.io/p/real-time-communication-patterns)
