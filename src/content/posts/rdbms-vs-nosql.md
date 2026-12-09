---
title: "RDBMS 와 NoSQL, 데이터 모양보다 접근 패턴이 먼저입니다"
description: "관계형 데이터베이스와 NoSQL 의 차이를 데이터 모델, 일관성, 확장 방식, 모델링 방식으로 나눠 보고, 요즘 두 계열이 서로 닮아 가는 흐름과 워크로드별로 무엇을 먼저 고려할지 적었습니다."
pubDatetime: 2026-11-08T22:31:00+09:00
modDatetime: 2026-12-09T11:01:00+09:00
category: server
tags:
  - RDBMS
  - NoSQL
  - MongoDB
  - DynamoDB
  - 데이터베이스
---

"RDBMS 는 정합성, NoSQL 은 확장성"은 이제 절반만 맞습니다. 관계형은 정규화 후 SQL 로 어떤 질문이든 풀고, NoSQL 은 질문을 먼저 정하고 그 모양대로 저장하는 쪽에서 출발했습니다. 지금은 PostgreSQL 이 JSON 을 인덱싱하고, MongoDB 가 다중 문서 트랜잭션을, DynamoDB 가 트랜잭션 API 를 지원합니다.

기준 버전: PostgreSQL 18(2025년 9월 25일, 현재 18.6, 19 는 2026년 10월 15일 RC 1), MongoDB 9.0(2026년 9월 28일), Cassandra 5.0.9(2026년 8월 7일). RDBMS 제품 비교는 [MySQL, Oracle, PostgreSQL 비교](/posts/mysql-oracle-postgresql/)에 있습니다.

## 데이터 모델

관계형은 테이블, 행, 열, 외래 키로 이뤄집니다. 스키마를 먼저 정의하고, 중복을 줄이려고 정규화하고, 흩어진 데이터는 조인으로 다시 합칩니다. DynamoDB 문서에 따르면 RDBMS 는 구현 세부사항이나 성능보다 유연성을 위해 설계하며, 쿼리 최적화가 보통 스키마 설계에 영향을 주지 않습니다.

NoSQL 은 여러 모델의 묶음입니다.

| 모델        | 대표 제품               | 저장 단위              | 어울리는 접근 방식                  |
| ----------- | ----------------------- | ---------------------- | ----------------------------------- |
| 문서        | MongoDB                 | JSON 계열(BSON) 문서   | 문서 단위 조회와 갱신, 중첩 구조    |
| 키-값       | Redis, Valkey, DynamoDB | 키와 값(또는 자료구조) | 키로 바로 찾는 조회, 캐시, 세션     |
| 와이드 컬럼 | Cassandra, ScyllaDB     | 파티션 키로 묶이는 행  | 대량 쓰기, 시계열, 파티션 단위 조회 |
| 그래프      | Neo4j                   | 노드와 관계            | 관계를 여러 단계 따라가는 질의      |

DynamoDB 는 문서와 키-값의 성격을 둘 다 가집니다. 그래프는 관계 자체가 일급 시민이라, 조인을 여러 번 겹쳐야 하는 질의를 관계 따라가기로 표현할 수 있습니다. 키-값 구조가 낯설다면 [해시 테이블](/posts/hash-table/)에서 본 구조의 확장판이라고 생각하면 편합니다.

## 같은 주문을 세 가지로 모델링하기

![같은 주문 1001 을 관계형은 테이블 3개 JOIN, MongoDB 는 내장 문서 1개, DynamoDB 는 PK/SK 항목과 GSI 로 표현하는 과정을 보여 주는 애니메이션](@/assets/images/rdbms-vs-nosql-order-model.gif)

> 관계형은 주문 하나를 읽으려면 orders, order_items, products 세 테이블을 JOIN 해야 합니다. MongoDB 는 항목을 문서 안에 내장해 한 번에 읽고, 단일 문서 연산이 원자적이라 분산 트랜잭션이 줄어듭니다. DynamoDB 는 PK 하나로 헤더와 항목을 Query 한 번에 읽고 고객별 목록은 GSI 로 풀지만, 새 질문이 생기면 키를 다시 설계해야 합니다.

관계형은 테이블을 나누고 외래 키로 잇습니다.

```sql
CREATE TABLE orders (
    order_id    BIGINT PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES customers (customer_id),
    ordered_at  TIMESTAMPTZ NOT NULL,
    status      TEXT NOT NULL
);

CREATE TABLE order_items (
    order_id   BIGINT NOT NULL REFERENCES orders (order_id),
    line_no    INT NOT NULL,
    product_id BIGINT NOT NULL REFERENCES products (product_id),
    quantity   INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL,
    PRIMARY KEY (order_id, line_no)
);

SELECT o.order_id, i.line_no, p.name, i.quantity
FROM orders o
JOIN order_items i ON i.order_id = o.order_id
JOIN products p ON p.product_id = i.product_id
WHERE o.order_id = 1001;
```

MongoDB 는 항목을 내장합니다.

```javascript
db.orders.insertOne({
  _id: 1001,
  customerId: 77,
  orderedAt: ISODate("2026-11-09T12:40:00Z"),
  status: "PAID",
  items: [
    { productId: 501, name: "키보드", quantity: 1, unitPrice: 89000 },
    { productId: 733, name: "마우스", quantity: 2, unitPrice: 32000 },
  ],
});
```

DynamoDB 는 접근 패턴("주문 한 건과 항목을 한 번에", "고객 주문 목록을 최신순으로")을 먼저 정해 키를 설계합니다.

```text
PK              SK                    속성
ORDER#1001      META                  customerId=77, status=PAID, orderedAt=...
ORDER#1001      ITEM#001              productId=501, name=키보드, qty=1, price=89000
ORDER#1001      ITEM#002              productId=733, name=마우스, qty=2, price=32000

GSI1PK          GSI1SK
CUSTOMER#77     2026-11-09T12:40:00Z#1001     (META 항목에만 존재, 고객별 주문 목록용 GSI)
```

원칙은 관련 데이터를 한곳에 두고, 정렬 순서를 활용하고, 키를 분산하고, 다른 질의는 GSI 로 푸는 것입니다. DynamoDB 문서는 테이블 수를 가능한 한 적게 유지하라고 권하고, 시계열처럼 접근 패턴이 크게 다른 경우만 예외로 둡니다. 이것이 단일 테이블 설계(single-table design)입니다. 문서도 정해진 방식의 질의는 효율적이지만 그 밖의 질의는 비싸고 느릴 수 있다고 적어 둡니다.

## 질의 방식과 모델링 철학

- 관계형: 데이터 중심. 엔터티와 관계를 정리하고 질의는 나중에 SQL 로.
- DynamoDB: 접근 패턴 중심. DynamoDB 문서는 답해야 할 질문을 알기 전에 스키마 설계를 시작하지 말고 데이터 크기, 모양, 속도부터 파악하라고 합니다.
- MongoDB: 중간. 문서는 조회 단위에 맞추되 `$lookup` 과 집계 파이프라인으로 어느 정도 임의 질의도 됩니다.

![상품 이름 변경 시 정규화는 쓰기 단순·중복 없음·읽을 때 JOIN, 내장은 문서 3개 수정·읽기 빠름·갱신 일관성은 앱 책임. 주문 시점 이름 보존엔 복사본](@/assets/images/rdbms-vs-nosql-denormalize.gif)

> - 정규화는 products 한 줄만 고치면 되고 중복이 없지만, 읽을 때 JOIN 비용을 냅니다.
> - 내장은 문서마다 따라가며 고쳐야 하고 빠뜨리면 이름이 갈리니 갱신 일관성은 앱이 책임지지만, 읽기는 한 번으로 끝납니다.
> - 주문 시점의 이름과 가격을 남겨야 하는 도메인이라면 복사본이 오히려 맞는 설계입니다.

읽기·쓰기 모델 분리는 [CQRS 와 이벤트 소싱](/posts/cqrs-event-sourcing/)에 있습니다.

스키마 변경은 RDBMS 와 NoSQL 이 다르게 다룹니다.

![RDBMS 는 ALTER TABLE 로 모든 행에 새 열, 문서 DB 는 새 문서에만 필드를 넣어 버전이 섞임. MongoDB 스키마 검증은 위반 문서를 거부(error)하거나 경고(warn)](@/assets/images/rdbms-vs-nosql-schema.gif)

> RDBMS 는 ALTER TABLE 한 번에 기존 행까지 새 열이 생기고 값은 NULL 입니다. 문서 DB 는 새 문서에만 필드를 넣어 컬렉션에 여러 버전이 섞이므로 애플리케이션이 두 모양을 모두 읽어야 하고, 검증이 없으면 오타 필드처럼 모양이 갈라집니다. 스키마 검증을 걸면 위반 삽입과 갱신을 기본으로 거부(error)하고, 경고(warn)만 남기게 할 수도 있습니다.

MongoDB 9.0 은 모든 문서가 규칙을 만족함을 보장하는 `constraint` 검증 수준을 추가했습니다.

## 일관성과 트랜잭션

RDBMS 의 기본은 ACID(원자성, 일관성, 격리성, 지속성) 트랜잭션으로, 여러 테이블을 한꺼번에 바꿔도 전부 반영되거나 전부 취소됩니다. BASE(Basically Available, Soft state, Eventual consistency)는 가용성을 우선하고 일관성은 시간이 지나며 맞춰진다는 설계 태도이며, 요즘 제품은 옵션이 훨씬 잘게 나뉩니다.

### CAP 과 PACELC

![네트워크 분할 시 일관성(C)을 택하면 요청 거부, 가용성(A)을 택하면 이전 값 응답. 평상시에는 동기 복제가 지연을 늘리고 비동기는 이전 값을 읽을 수 있음(PACELC)](@/assets/images/rdbms-vs-nosql-cap.gif)

> - 분할은 선택이 아니라 사건이고, 분할 중에는 일관성(C)을 택해 요청을 거부하거나 가용성(A)을 택해 이전 값으로 응답해야 합니다. 분할이 없으면 둘 다 가지며, 분할이 풀리면 값이 시간이 지나며 맞춰집니다.
> - 평상시에도 선택이 있어, 복제본 확인을 기다리면 일관성은 강하지만 응답이 늦고 기다리지 않으면 빠르지만 이전 값을 읽을 수 있습니다(PACELC).

"셋 중 둘"은 오해이고, PA/EL, PC/EC 같은 꼬리표로 제품을 분류하는 글이 많지만 같은 제품도 설정에 따라 위치가 달라지므로 실무에서는 CAP 보다 PACELC 교환 관계를 더 자주 체감합니다.

### 제품별 트랜잭션과 일관성 옵션

- Cassandra: 요청마다 고르는 tunable consistency. `ONE` 은 복제본 하나, `QUORUM` 은 과반수(n/2 + 1), `ALL` 은 전부의 응답을 기다립니다.

![Cassandra RF 3 쿼럼 2. 읽기+쓰기 수준 합이 RF 보다 크면(W+R>RF) QUORUM/QUORUM 은 최신 값, ONE/ONE 은 이전 값을 읽을 수 있음. 로그는 ONE, 잔액은 QUORUM](@/assets/images/rdbms-vs-nosql-quorum.gif)

> RF 3 에서 쿼럼은 2개이고, 쓰기 수준과 읽기 수준의 합이 RF 보다 크면(W+R>RF) 읽기 응답에 최신 값이 반드시 끼어 값이 갈리면 타임스탬프가 최신인 쪽을 채택합니다. QUORUM/QUORUM 은 최신 값을 보장하지만, ONE/ONE 은 나머지 복제본이 아직 이전 값이라 이전 값을 읽을 수 있습니다. 그래서 로그 적재는 ONE, 잔액은 QUORUM 처럼 요청마다 일관성과 지연을 맞바꿔 고릅니다.

- MongoDB: 단일 문서 연산은 원자적이고, 여러 문서는 다중 문서 트랜잭션으로 묶으며, featureCompatibilityVersion 은 리플리카 셋 4.0 이상, 샤드 클러스터 4.2 이상이어야 합니다. MongoDB 문서는 분산 트랜잭션이 대부분 단일 문서 쓰기보다 성능 비용이 크고 좋은 스키마 설계를 대체할 수 없다고 경고합니다. 9.0 은 동시 외부 트랜잭션 수를 `maxConcurrentMultiDocumentTransactions`(기본 10000)로 제한합니다.
- DynamoDB: `TransactWriteItems` 는 최대 100개 쓰기를 all-or-nothing 으로 묶고 항목 크기 합계는 4 MB 이하입니다. 클라이언트 토큰으로 멱등성을 줄 수 있고, 트랜잭션 연산과 일반 읽기·쓰기 사이에는 직렬화 가능(serializable) 격리가 보장됩니다. 항목마다 준비와 커밋으로 읽기 또는 쓰기가 두 번 소비되니 용량은 단순 쓰기의 두 배로 계획합니다. 글로벌 테이블은 ACID 가 호출 리전 안에서만 유효하며 리전 간 트랜잭션은 미지원입니다.

## 확장 방식

![관계형은 수직 확장, 읽기 복제본, 샤딩 순으로 늘리고 샤드 간 조인·트랜잭션이 비용. NoSQL 은 파티션 키로 나누며 키가 쏠리면 핫스팟, 키 밖 질의는 전 파티션 조회](@/assets/images/rdbms-vs-nosql-scale.gif)

> - 관계형은 수직 확장, 읽기 복제본, 샤딩 순으로 늘리며, 샤딩하면 샤드를 가로지르는 조인과 트랜잭션을 직접 책임져야 합니다.
> - NoSQL 은 파티셔닝을 모델에 넣어 키가 분산되면 요청도 고르게 나뉘지만, 키가 쏠리면 핫스팟이 생깁니다.
> - 대가는 질의의 자유라서 파티션 키로 묻는 질의는 파티션 1개, 그 밖의 질의는 보조 인덱스가 없으면 전부 봅니다.

DynamoDB 는 파티션 키로 나눠 물리 파티션을 늘려 처리량을 확장하고, Cassandra 는 파티션 키를 해시해 링 위 노드에 복제합니다.

## 지금 상황: 수렴하는 두 계열

PostgreSQL 에서는 `jsonb` 가 문서 저장소 역할을 상당 부분 가져갔습니다. `jsonb` 는 분해된 이진 형식이라 처리가 빠르고 GIN, btree, hash 인덱스와 포함 연산자 `@>` 로 중첩 구조를 질의할 수 있어, PostgreSQL 문서도 대부분의 애플리케이션에는 JSON 을 `jsonb` 로 저장하라고 권합니다.

```sql
CREATE TABLE orders_doc (
    order_id BIGINT PRIMARY KEY,
    doc      JSONB NOT NULL
);
CREATE INDEX orders_doc_gin ON orders_doc USING GIN (doc jsonb_path_ops);

SELECT order_id FROM orders_doc
WHERE doc @> '{"status": "PAID", "customerId": 77}';
```

정형 컬럼과 유연한 JSON 문서를 한 트랜잭션 안에서 같이 다룰 수 있다는 게 이 접근의 장점입니다. 반대로 JSON 문서 하나가 아주 크거나 문서 단위 수평 확장이 핵심 요구라면 문서 DB 가 여전히 맞습니다.

분산 SQL(NewSQL)은 SQL·ACID 를 유지하며 수평 확장을 노립니다.

- CockroachDB: 강한 일관성 키-값 저장소 위의 분산 SQL. Spanner·F1 영감, PostgreSQL 와이어 프로토콜, 기본 격리 `SERIALIZABLE`.
- TiDB: MySQL 프로토콜 오픈소스. 행 기반 TiKV 와 열 기반 TiFlash 로 트랜잭션과 분석 처리. 문서 stable v8.5.
- Google Spanner: TrueTime 으로 외부 일관성(external consistency).
- AWS Aurora DSQL: PostgreSQL 16 호환 서버리스, 스냅샷 격리 ACID, 단일 리전 99.99%, 다중 리전 99.999%. 대륙 간 다중 리전은 미지원.

NoSQL 도 다가갑니다. MongoDB 는 다중 문서 트랜잭션, 스키마 검증에 벡터 검색을 더했습니다. Vector Search 는 임베딩을 다른 데이터와 함께 저장하고 근사 최근접(ANN, HNSW)과 정확 최근접(ENN)을 지원하며 자체 관리 배포에서도 씁니다. PostgreSQL 확장 pgvector(최신 0.8.7)는 HNSW 와 IVFFlat 인덱스를 제공합니다. 전용 벡터 DB 전에 지금 DB 의 벡터 기능으로 충분한지 확인하면 운영 부담이 줄어듭니다.

Redis 는 2024년 3월 20일 7.4 부터 BSD 3-Clause 대신 RSALv2·SSPLv1 이중 라이선스를 발표했고 공식 FAQ 도 OSI 정의의 오픈소스가 아님을 인정했습니다. 이후 Linux Foundation 산하 Valkey 가 BSD 포크로 이어졌습니다. 2025년 5월 1일 Redis 8 부터 OSI 승인 AGPLv3 를 추가하고 벡터 셋 자료형과 Redis Stack 기술(JSON, Time Series, 쿼리 엔진 등)을 코어에 통합했습니다. Valkey 9.1 은 2026년 5월 19일 발표되었습니다. 지금 선택지는 Redis 8(AGPLv3 포함 다중 라이선스)과 Valkey(BSD)로 갈리므로, 라이선스 조건이 자사 서비스 형태에 영향을 주는지 법무에 확인받아야 합니다.

## 선택 기준

아래 그림은 정답표가 아니라 워크로드별 첫 후보입니다.

![첫 선택: 업무 시스템·서비스 초기는 RDBMS, 콘텐츠 카탈로그는 MongoDB, 초대규모 고정 패턴은 DynamoDB, 대량 쓰기는 Cassandra, 캐시와 세션은 Redis 또는 Valkey, 관계 탐색은 그래프 DB, 수평 확장 SQL 은 분산 SQL](@/assets/images/rdbms-vs-nosql-matrix.png)

핵심 기준은 **접근 패턴이 얼마나 확정되어 있는가**입니다. 질의가 자주 바뀌고 정합성 요구가 강하면 관계형, 질의가 고정되고 규모가 커 파티셔닝이 불가피하면 NoSQL 이 유리합니다. 실제로는 원장은 관계형, 세션·캐시는 Redis 나 Valkey, 검색·추천은 별도 저장소에 두고 혼용합니다. 저장소 사이는 이벤트로 잇는 경우가 많으니 앞에서 링크한 CQRS 글의 구조가 참고가 됩니다.

## 참고 자료

- [Amazon DynamoDB: NoSQL design for DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-general-nosql-design.html)
- [Amazon DynamoDB: Transactions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html)
- [Amazon Aurora DSQL: What is Aurora DSQL](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/what-is-aurora-dsql.html)
- [MongoDB Manual: Transactions](https://www.mongodb.com/docs/manual/core/transactions/)
- [MongoDB Manual: Schema Validation](https://www.mongodb.com/docs/manual/core/schema-validation/)
- [MongoDB Manual: Release Notes](https://www.mongodb.com/docs/manual/release-notes/)
- [MongoDB Manual: Release Notes for MongoDB 9.0](https://www.mongodb.com/docs/manual/release-notes/9.0/)
- [MongoDB Atlas: Vector Search Overview](https://www.mongodb.com/docs/atlas/atlas-vector-search/vector-search-overview/)
- [Apache Cassandra: Download](https://cassandra.apache.org/_/download.html)
- [Apache Cassandra: Dynamo](https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html)
- [PostgreSQL: Versioning Policy](https://www.postgresql.org/support/versioning/)
- [PostgreSQL 18: JSON Types](https://www.postgresql.org/docs/current/datatype-json.html)
- [pgvector (GitHub)](https://github.com/pgvector/pgvector)
- [Redis: Redis Adopts Dual Source-Available Licensing](https://redis.io/blog/redis-adopts-dual-source-available-licensing/)
- [Redis: Redis is now available under the AGPLv3 open source license](https://redis.io/blog/agplv3/)
- [Valkey Blog](https://valkey.io/blog/)
- [Google Cloud Spanner: TrueTime and external consistency](https://docs.cloud.google.com/spanner/docs/true-time-external-consistency)
- [CockroachDB: Frequently Asked Questions](https://docs.cockroachlabs.com/docs/stable/frequently-asked-questions)
- [TiDB: Overview](https://docs.pingcap.com/tidb/stable/overview/)
