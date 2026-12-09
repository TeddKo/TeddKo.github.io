---
title: "서버 응답은 왜 XML 에서 JSON 으로 넘어왔을까"
description: "SOAP 과 XSD 가 중심이던 XML 시대에서 REST 와 JSON 으로 옮겨 온 이유를 데이터 모델, 용량, 파싱 보안, 도구 측면에서 같은 payload 로 비교하고, XML 이 지금도 쓰이는 곳과 JSON 의 약점, 바이너리 포맷까지 정리했습니다."
pubDatetime: 2026-11-15T21:20:00+09:00
category: server
tags:
  - XML
  - JSON
  - API
  - SOAP
  - REST
---

Android 앱을 만들다 보면 XML 은 매일 봅니다. 레이아웃도 XML 이고 `AndroidManifest.xml` 도 XML 입니다. 그런데 서버와 주고받는 응답은 언제부터인가 전부 JSON 입니다. 서버 쪽 일을 같이 하면서 오래된 연동 문서를 열어 보면 SOAP 이나 WSDL 이 나오는데, 그때마다 "이게 왜 이렇게 됐지" 싶은 순간이 있습니다. XML 이 나빠서 밀려난 것은 아닙니다. 서버와 클라이언트가 주고받는 데이터가 **문서가 아니라 객체**가 되면서 맞는 도구가 바뀐 쪽에 가깝습니다. 이 글에서는 그 과정을 같은 데이터를 두 형식으로 써 보면서 따라가겠습니다.

## XML 이 중심이던 시절

XML 1.0 은 문서를 다루는 SGML 의 후계로 출발해 용량보다 명확함을 택했고, 그 위에 XSD, XSLT, SOAP, WSDL 같은 도구가 층층이 쌓였습니다. 계약이 엄격하고 도구가 다 해 준다는 장점이 분명해서, 엔터프라이즈 환경에서는 합리적인 조합이었습니다.

![XML 1.0 이 1998년 W3C 권고안이 된 뒤 SOAP 1.2, RFC 4627, XML 5판, Twitter API v1.1 의 JSON 전환, RFC 8259 로 이어지는 연표와 XML 위에 쌓인 도구 목록](@/assets/images/xml-to-json-timeline.gif)

> 1998년 XML 1.0 이후 2003년 SOAP 1.2, 2006년 RFC 4627, 2008년 XML 5판, 2013년 Twitter API v1.1 JSON 전용 보도(InfoQ), 2017년 RFC 8259 순서로 이어집니다.
> XML 위에는 XSD, XSLT, XML-RPC, SOAP, WSDL, WS-* 가 쌓였고, WSDL 로 스텁을 생성하고 XSD 로 검증했습니다.

## JSON 이 올라온 경로

JSON 은 JavaScript 객체 리터럴에서 파생된 표기입니다. 지금은 RFC 8259(STD 90)가 정본이고, 같은 문법을 ECMA-404 도 정의합니다.

브라우저에서 비동기 호출이 퍼지던 시기에 이 포맷이 유리했던 이유는 단순합니다. 응답 본문을 `JSON.parse` 에 넘기면 곧바로 자바스크립트 값이 됩니다. XML 은 DOM 을 만들고 노드를 타고 내려가며 값을 꺼내야 했습니다. 재미있는 점은 AJAX 라는 이름입니다. Asynchronous JavaScript and **XML** 의 약자인데, MDN 설명대로 이름은 원래 구현이 `XMLHttpRequest` 를 썼다는 데서 왔을 뿐이고 데이터 형식을 XML 로 제한한 적은 없습니다. 이름에는 XML 이 남았는데 실제 응답은 점점 JSON 이 차지했습니다. SPA 가 서버에서 JSON 만 받아 화면을 갱신하는 구조는 [SPA 설명](/posts/what-is-spa/)에서 다뤘습니다.

API 제공자가 형식을 정리한 사례도 있습니다. Twitter API v1.1 은 JSON 만 지원하고 XML, Atom, RSS 를 없앴습니다. XML 응답에 맞춰 만든 클라이언트는 이때 파서를 갈아 끼워야 했습니다.

## 같은 데이터를 두 가지로 써 보기

주문을 가진 사용자 한 명으로 비교해 보겠습니다. 먼저 XML 입니다. 값을 모두 자식 요소로 둔 형태입니다.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<user>
  <id>42</id>
  <name>Kim Teddy</name>
  <active>true</active>
  <orders>
    <order>
      <id>1001</id>
      <status>PAID</status>
      <totalPrice>43000</totalPrice>
      <items>
        <item>
          <sku>A-100</sku>
          <quantity>2</quantity>
          <unitPrice>15000</unitPrice>
        </item>
        <item>
          <sku>B-200</sku>
          <quantity>1</quantity>
          <unitPrice>13000</unitPrice>
        </item>
      </items>
    </order>
    <order>
      <id>1002</id>
      <status>SHIPPED</status>
      <totalPrice>9900</totalPrice>
      <items>
        <item>
          <sku>C-300</sku>
          <quantity>1</quantity>
          <unitPrice>9900</unitPrice>
        </item>
      </items>
    </order>
  </orders>
</user>
```

같은 내용을 속성을 적극 활용해서 쓰면 이렇게 줄어듭니다.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<user id="42" active="true">
  <name>Kim Teddy</name>
  <orders>
    <order id="1001" status="PAID" totalPrice="43000">
      <item sku="A-100" quantity="2" unitPrice="15000"/>
      <item sku="B-200" quantity="1" unitPrice="13000"/>
    </order>
    <order id="1002" status="SHIPPED" totalPrice="9900">
      <item sku="C-300" quantity="1" unitPrice="9900"/>
    </order>
  </orders>
</user>
```

JSON 은 이렇습니다.

```json
{
  "id": 42,
  "name": "Kim Teddy",
  "active": true,
  "orders": [
    {
      "id": 1001,
      "status": "PAID",
      "totalPrice": 43000,
      "items": [
        { "sku": "A-100", "quantity": 2, "unitPrice": 15000 },
        { "sku": "B-200", "quantity": 1, "unitPrice": 13000 }
      ]
    },
    {
      "id": 1002,
      "status": "SHIPPED",
      "totalPrice": 9900,
      "items": [{ "sku": "C-300", "quantity": 1, "unitPrice": 9900 }]
    }
  ]
}
```

![같은 주문 payload 의 바이트 수를 요소만 쓴 XML, 속성을 쓴 XML, JSON 으로 나눠 들여쓰기 포함, 공백 제거, 공백 제거 후 gzip 상태에서 비교한 막대 그래프. 공백 제거 548, 379, 309 B](@/assets/images/xml-to-json-structure.gif)

> 공백을 걷어 낸 payload 는 요소만 쓴 XML 548 B, 속성 XML 379 B, JSON 309 B 로 1.77배, 1.23배이고, 들여쓰기를 켜면 속성 XML(432 B)이 JSON(476 B)보다 작습니다.
> gzip 후에는 250 B 대 188 B 입니다.

그러니 "XML 은 무조건 뚱뚱하다"는 말은 정확하지 않습니다. 짚어야 할 것은 오히려 **같은 데이터를 쓰는 방법이 둘 이상이라는 점**입니다. 모바일 네트워크라면 용량 차이는 압축을 켠 순간 대부분 의미가 없어지고, 남는 것은 파싱과 모델링의 차이입니다.

## 데이터 모델이 코드와 맞았다

XML 은 처음부터 **문서 모델**입니다. 텍스트 사이에 태그가 섞이는 혼합 콘텐츠를 지원합니다.

```xml
<p>주문은 <b>1001</b>번이 <i>결제 완료</i> 상태입니다.</p>
```

문서라면 당연한 구조이지만 주문 데이터에는 필요 없습니다. 그런데 이 기능이 있기 때문에 XML 파서는 요소 안의 텍스트가 어디서 끊기고 이어지는지를 신경 써야 합니다. 값 하나를 읽으려고 텍스트 노드를 모으는 코드를 여러 번 써 본 분이라면 무슨 말인지 아실 겁니다.

![XML 은 id 를 요소와 속성 중 어디에 둘지 문법이 정하지 않고 혼합 콘텐츠와 타입 없는 텍스트를 가진 문서 모델이며, JSON 은 객체, 배열, 문자열, 숫자, 불리언, null 로 Map 과 List 에 대응하는 모습](@/assets/images/xml-to-json-model.gif)

> id 를 요소로 쓸지 속성으로 쓸지는 문법이 정하지 않고 관행만 있어서, 연동 상대가 정한 방식을 문서로 확인해야 파서를 짤 수 있습니다.
> 숫자 2 도 XML 에서는 텍스트라 타입은 XSD 가 있어야 생기지만, JSON 은 객체·배열·문자열·숫자·불리언·null 만이라 Map 과 List 에 거의 일대일로 대응합니다.

## 파싱 비용과 보안

XML 은 DTD, 엔티티 선언, 외부 엔티티 참조, 네임스페이스, 스키마 검증이 모두 파서의 몫이라 XML 에만 있는 공격 유형이 나옵니다.

**XXE(XML External Entity)** 는 신뢰할 수 없는 입력에 담긴 외부 엔티티를 파서가 풀어 버릴 때 생깁니다. 엔티티 참조를 겹겹이 중첩해서 작은 문서가 메모리를 폭발시키는 **billion laughs** 도 같은 계열의 DoS 입니다.

```xml
<!DOCTYPE lolz [
  <!ENTITY a "ha">
  <!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;">
  <!ENTITY c "&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;">
]>
<lolz>&c;</lolz>
```

![XML 파서가 외부 엔티티를 풀면 로컬 파일 노출, SSRF, 서비스 거부가 생기고 엔티티를 중첩하면 billion laughs 가 되며, DTD 를 끄는 것이 방어이고 엔티티가 없는 JSON 은 이 공격 유형이 없는 과정](@/assets/images/xml-to-json-xxe.gif)

> OWASP 는 XXE 의 결과로 서버 로컬 파일 노출, SSRF, 자원 고갈에 따른 서비스 거부를 듭니다.
> 방어 지침은 가능하면 DTD 를 끄라는 것인데, XXE 만 막아서는 XML 의 모든 서비스 거부 공격을 막을 수 없습니다.

JSON 에는 엔티티도, 외부 참조도 없어서 XXE 같은 공격 유형 자체가 존재하지 않습니다. 물론 JSON 도 깊게 중첩된 입력이나 거대한 숫자로 파서를 괴롭힐 수는 있으니 크기와 깊이 제한은 걸어야 합니다.

도구도 달라졌습니다. 자바스크립트는 `JSON.parse` 가 내장이고, Kotlin 이나 Swift, Go 는 기본 라이브러리나 표준에 가까운 라이브러리가 있습니다. 직렬화 코드를 컴파일 타임에 생성하는 방식도 흔합니다. XML 이 어려웠던 것은 DOM, SAX, StAX, XPath, XSLT 가운데 무엇을 쓸지부터 고르는 일이었습니다.

## 그래도 XML 이 남아 있는 곳

JSON 이 이긴 것은 "서비스 사이에서 오가는 데이터 객체"라는 영역입니다. 문서와 마크업 영역은 여전히 XML 이 잘 맞습니다.

- **Android 레이아웃과 매니페스트**: 트리 구조의 선언이라 속성이 자연스럽고 스키마 검증도 도구가 합니다.
- **Office 문서(OOXML)**: docx, xlsx, pptx 는 XML 파일을 묶은 zip 입니다.
- **SVG**: 그래픽을 텍스트 마크업으로 쓰는 형식입니다.
- **RSS, Atom**: 피드 포맷은 XML 로 정해져 있습니다.
- **SAML**: 기업 SSO 에서 아직 흔한 인증 어설션 포맷입니다.
- **SOAP**: 금융, 공공, 오래된 기간계 연동에 아직 많습니다. 계약이 엄격하고 서명과 보안 확장이 이미 구축되어 있으면 옮길 이유가 크지 않습니다.

연동 상대가 SOAP 이라면 선택지가 없습니다. 그럴 때는 WSDL 에서 스텁을 생성해서 쓰고, 파서의 DTD 처리를 끈 것을 확인한 뒤 가능하면 어댑터 계층을 하나 두어 내부는 JSON 이나 도메인 모델로만 다루게 하는 편이 낫습니다.

## JSON 에 없는 것

JSON 이 단순한 것은 많은 것을 빼 놓았기 때문이기도 합니다.

![JSON 에 없는 네 가지로 주석, 문법에 포함되지 않는 스키마, 날짜 타입, 2^53 범위를 넘으면 정밀도가 보장되지 않는 큰 정수를 카드별로 보여 주는 애니메이션](@/assets/images/xml-to-json-gaps.gif)

> 주석과 마지막 쉼표는 파싱 오류이고, 스키마는 JSON Schema 가 따로 채우며, 날짜는 문자열이고 ISO 8601 은 관행입니다.
> 큰 정수는 -(2^53)+1 부터 (2^53)-1 까지는 정확히 일치하지만 그 밖의 값은 바뀔 수 있어, 그래서 서버는 큰 ID 를 문자열로 내려 줍니다.

RFC 8259 는 구현이 숫자의 범위와 정밀도를 제한할 수 있다고 하면서, IEEE 754 배정밀도를 쓰는 소프트웨어끼리는 -(2^53)+1 부터 (2^53)-1 까지의 정수가 정확히 일치한다고 보장합니다. MDN 의 예처럼 `JSON.parse("12345678901234567890")` 은 자바스크립트에서 `12345678901234567000` 이 됩니다. Snowflake 같은 64비트 ID 를 JSON 숫자로 보내면 웹 클라이언트에서 값이 바뀌어 보입니다. 서버가 큰 ID 를 문자열로 내려 주는 이유가 이것입니다.

큰 정수 문제는 서버와 앱이 같이 겪기 쉽습니다. Kotlin 에서는 `Long` 으로 문제없이 받는데 같은 응답이 웹에서는 깨진다면 이 경우를 가장 먼저 의심해 볼 만합니다.

## Kotlin 에서 JSON 받기

Kotlin 에서는 kotlinx.serialization 을 쓰면 JSON 이 곧 타입 있는 객체가 됩니다. 위 JSON 을 그대로 받는 모델은 이렇습니다.

```kotlin
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class User(
    val id: Long,
    val name: String,
    val active: Boolean,
    val orders: List<Order>,
)

@Serializable
data class Order(
    val id: Long,
    val status: String,
    val totalPrice: Long,
    val items: List<Item>,
)

@Serializable
data class Item(
    val sku: String,
    val quantity: Int,
    val unitPrice: Long,
)

private val json = Json { ignoreUnknownKeys = true }

fun parseUser(body: String): User = json.decodeFromString<User>(body)
```

`ignoreUnknownKeys` 를 켜 두면 서버가 필드를 추가해도 앱이 깨지지 않습니다. 반대로 꺼 두면 모르는 키에서 디코딩이 실패합니다. 서버와 앱의 배포 시점이 다르다면 켜 두는 쪽이 안전합니다. 키 이름이 `snake_case` 라면 `@SerialName("total_price")` 로 매핑합니다. 이 어노테이션을 빠뜨리면 이름이 다른 필드는 값이 비어 버리니, 응답 모델을 만들 때 꼭 확인해 두는 편이 좋습니다. 클래스 쪽은 [data class](/posts/kotlin-data-class/) 로 충분합니다.

같은 응답을 XML 로 받으려면 DOM 으로 읽고 노드를 타고 내려가며 직접 변환하거나 별도 XML 매핑 라이브러리를 붙여야 합니다. 이 차이가 앱 개발자 입장에서 JSON 이 체감되는 가장 큰 이유입니다.

## JSON 다음은 바이너리

JSON 도 텍스트이고 키 이름이 매번 반복됩니다. 내부 서비스 사이의 호출이나 대량 전송에서는 이 부분이 비용이 되어 바이너리 포맷이 올라옵니다.

- **Protocol Buffers**: `.proto` 파일에 메시지 구조를 한 번 정의하면 컴파일러가 각 언어의 클래스를 만들어 줍니다. 공식 문서는 JSON 과 비슷하지만 더 작고 빠르다고 설명합니다. 데이터만으로는 해석할 수 없고 `.proto` 가 있어야 읽을 수 있다는 한계도 문서에 적혀 있습니다. gRPC 가 이 포맷 위에서 동작합니다.
- **CBOR**: RFC 8949 로 표준화된 포맷이고, JSON 데이터 모델에 바이트 문자열을 더한 모델입니다. 코드 크기가 아주 작고 메시지 크기가 어느 정도 작으며 버전 협상 없이 확장할 수 있다는 것이 목표입니다.
- **MessagePack**: JSON 처럼 스키마 없이 쓰는 바이너리 직렬화입니다.

브라우저 앞단의 공개 API 가 아니라면 이 선택지를 고려할 만합니다. 내부 서비스끼리, 모바일 앱과 자체 서버 사이에서 용량이 문제가 될 때가 그렇습니다. 반면 사람이 요청과 응답을 눈으로 확인하는 일이 많은 외부 API 는 아직 JSON 이 기본입니다.

![XML, JSON, Protocol Buffers 를 데이터 모델, 가독성, 스키마, 크기, 파싱과 보안, 주 사용처 여섯 항목으로 나란히 비교한 표입니다.](@/assets/images/xml-to-json-matrix.png)

## 정리하면

XML 에서 JSON 으로의 이동은 포맷의 우열이 아니라 **데이터가 문서에서 객체로 바뀐** 결과입니다. 객체를 주고받는 API 에는 모델이 코드와 맞고 파서가 단순하며 보안 표면이 작은 JSON 이 맞았고, 문서와 마크업에는 XML 이 계속 맞습니다. 새로 만드는 API 라면 JSON 을 기본으로 하되 날짜와 큰 정수 규칙을 먼저 정하고, 내부 통신처럼 용량이 문제인 구간에서 Protocol Buffers 를 따져 보면 됩니다. SOAP 연동을 맡게 되면 외부 엔티티가 꺼져 있는지부터 확인하는 것이 좋겠습니다.

## 참고 자료

- [XML 1.0 (Fifth Edition) - W3C](https://www.w3.org/TR/xml/)
- [SOAP Version 1.2 Part 1 - W3C](https://www.w3.org/TR/soap12-part1/)
- [RFC 4627 - The application/json Media Type for JavaScript Object Notation (JSON)](https://www.rfc-editor.org/rfc/rfc4627)
- [RFC 8259 - The JavaScript Object Notation (JSON) Data Interchange Format](https://www.rfc-editor.org/rfc/rfc8259)
- [Introducing JSON - json.org](https://www.json.org/json-en.html)
- [AJAX - MDN Web Docs](https://developer.mozilla.org/en-US/docs/Glossary/AJAX)
- [JSON - MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON)
- [Twitter API v1.1 supports only JSON - InfoQ](https://www.infoq.com/news/2013/06/twitter-api-v1-1-json-oauth)
- [XML External Entity Prevention Cheat Sheet - OWASP](https://cheatsheetseries.owasp.org/cheatsheets/XML_External_Entity_Prevention_Cheat_Sheet.html)
- [Protocol Buffers Overview](https://protobuf.dev/overview/)
- [RFC 8949 - Concise Binary Object Representation (CBOR)](https://www.rfc-editor.org/rfc/rfc8949)
- [JSON Schema](https://json-schema.org/)
- [Serialization - Kotlin Documentation](https://kotlinlang.org/docs/serialization.html)
