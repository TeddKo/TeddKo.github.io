---
title: "Effective Kotlin 정리 1편: 안전성과 가독성 (Item 1~18)"
description: "Marcin Moskała 의 Effective Kotlin 1장과 2장을 정리했습니다. 가변성과 스코프, 플랫폼 타입, require/check, null 과 Failure, use, 연산자 오버로딩, 프로퍼티와 함수의 구분까지 18개 항목을 짧은 예제와 함께 훑습니다."
pubDatetime: 2024-11-26T21:30:00+09:00
modDatetime: 2026-12-09T10:59:34+09:00
category: kotlin
tags:
  - Effective Kotlin
  - Kotlin
  - 코드 품질
  - 안전성
  - 가독성
---

Marcin Moskała 의 『Effective Kotlin』 초판은 52개 항목을 안전성, 가독성, 설계, 효율 네 영역으로 나눕니다. 번역판 『이펙티브 코틀린』(윤인성 옮김, 인사이트, 2022)을 바탕으로 한 요약이며, 네 편 중 1편은 1장 안전성(Item 1부터 10까지)과 2장 가독성(Item 11부터 18까지)을 다룹니다.

## 1장 안전성

### 가변 상태를 줄입니다 (Item 1, 2)

상태 변화는 추적 비용이 들고, 상태가 늘면 서로의 관계까지 함께 이해해야 합니다. 멀티스레드에서는 충돌 후보이며 테스트 조합도 늘어납니다. 도구는 `val`, 읽기 전용 컬렉션, data class `copy` 입니다.

- 커스텀 getter 프로퍼티는 호출할 때마다 값이 달라질 수 있어 스마트 캐스트도 되지 않습니다.
- `Iterable`, `Collection`, `List`, `Set` 은 읽기 전용이고 `Mutable*` 이 변경 메서드를 더합니다.
- 읽기 전용 타입을 `as MutableList` 로 내려 캐스팅하면 구현체에 따라 동작이 달라지거나 예외가 납니다. 변경이 필요하면 `toMutableList()` 로 복사합니다.

![val 과 var, List 와 MutableList 네 조합에 재할당과 add 를 시도하는 애니메이션. val 은 재할당만 막고 변경 경로는 0, 1, 1, 2개이며, 변경 지점이 재할당 한 곳인 var + List 가 낫습니다.](@/assets/images/effective-kotlin-1-mutability-grid.gif)

> val 은 재할당만 막고, 내용 변경은 읽기 전용 `List` 타입이 막습니다. 변경 경로는 `val` + `List` 0개, `val` + `MutableList` 1개, `var` + `List` 1개, `var` + `MutableList` 2개입니다. 변경이 꼭 필요하면 `var` + `List` 가 낫습니다. 변경 지점이 재할당 한 곳으로 모이기 때문입니다.

불변 객체는 여러 곳에서 공유해도 충돌하지 않고, 참조가 바뀌지 않아 캐시하기 쉬우며 방어적 복사도 필요 없고 `Set`/`Map` 의 키로도 안전합니다. 가변 객체를 키로 쓰다 값을 바꾸면 해시 테이블에서 그 원소를 찾을 수 없습니다. 그래서 노출 타입은 읽기 전용으로 두고 변경 통로는 클래스 안에 가둡니다.

```kotlin
class Cart {
    private val _items = mutableListOf<Item>()
    val items: List<Item> get() = _items

    fun add(item: Item) { _items += item }
}

data class Player(val id: Int, val name: String)
val renamed = player.copy(name = "Thor")
```

`Delegates.observable` 을 붙이면 목록이 바뀔 때마다 로그를 남길 수 있습니다.

```kotlin
var items: List<Item> by Delegates.observable(emptyList()) { _, old, new ->
    println("items: ${old.size} -> ${new.size}")
}
```

스코프(Item 2)는 프로퍼티보다 지역 변수, 넓은 블록보다 좁은 블록, `var` 보다 `val` 을 우선합니다. 스코프가 좁으면 변수가 바뀔 수 있는 구간이 짧아지고 읽는 사람이 확인할 범위도 줄어듭니다. 람다가 변수를 캡처할 때 특히 위험하며, 지연 평가되는 시퀀스가 그 예입니다.

![지연 평가되는 시퀀스의 filter 람다가 var count 를 캡처해 toList 를 소비할 때마다 count 가 4, 8 로 바뀌는 과정을 보여 주는 애니메이션입니다.](@/assets/images/effective-kotlin-1-sequence-capture.gif)

> 시퀀스는 지연 평가라 선언만으로는 람다가 실행되지 않고, `toList()` 를 부를 때마다 람다가 처음부터 다시 돌아 캡처한 `var` 가 소비 횟수만큼 바뀝니다. 스코프를 좁히고 `var` 를 피하는 이유입니다.

```kotlin
var count = 0
val evens = sequenceOf(1, 2, 3, 4).filter { count++; it % 2 == 0 }
evens.toList()
evens.toList()   // count 는 이제 8
```

### 타입 정보를 정확히 남깁니다 (Item 3, 4)

Java 에서 넘어온 값은 플랫폼 타입이 됩니다(Item 3).

![Java 의 null 이 String! 로 받으면 컬렉션 저장 같은 검사 없는 경로로 퍼지다 사용 지점에서 NPE 가 나고, String? 로 명시하면 사용 지점에서 컴파일 오류가 나는 과정입니다.](@/assets/images/effective-kotlin-1-platform-type.gif)

> - `@Nullable` 표시가 없으면 Kotlin 은 null 가능성을 알 수 없어, 타입을 적지 않으면 플랫폼 타입 `String!` 이 되고 널 검사가 요구되지 않습니다.
> - null 이 Java 메서드 전달이나 컬렉션 저장처럼 검사 없는 경로로 퍼지다 선언에서 먼 사용 지점에서야 NPE 가 납니다.
> - `String?` 로 명시하면 같은 사용 지점 `title.length` 에서 컴파일 오류가 납니다. 오류는 null 값이 아니라 널 가능 타입에 대한 것이라 실행 전에 걸립니다.

Java 쪽에 `@Nullable`/`@NotNull` 을 달 수 있으면 달고, 그럴 수 없으면 Kotlin 에서 받는 즉시 타입을 명시합니다.

```kotlin
val title: String? = javaApi.getTitle()
```

추론은 오른쪽 식 타입을 그대로 쓰며 상위 타입으로 넓혀 주지 않습니다(Item 4). 지역 변수에서는 편하지만 공개 API 는 구현을 바꿀 때 타입이 같이 바뀌어 호출부가 깨질 수 있으므로, 외부에 보이는 선언은 타입을 명시하고 이유 없이 지우지 않습니다.

```kotlin
val defaultPet = Dog()   // 추론 타입이 Dog 라서, 나중에 Cat() 으로 바꾸면 Dog 를 기대하던 호출부가 깨집니다
val defaultAnimal: Animal = Dog()    // 구현을 바꿔도 공개 타입은 그대로입니다
```

### 기대를 코드로 적습니다 (Item 5, 6)

입력과 동작 가능한 상태는 문서보다 코드로 적는 편이 확실합니다. 메시지를 람다로 넘기면 조건이 깨졌을 때만 만들어집니다.

![require 는 IllegalArgumentException, check 는 IllegalStateException, assert 는 -ea 일 때만 AssertionError 를 던지고 통과하면 스마트 캐스트됩니다.](@/assets/images/effective-kotlin-1-require-check.gif)

> - 조건이 거짓이면 `require` 는 `IllegalArgumentException`(인자), `check` 는 `IllegalStateException`(상태)을 던집니다.
> - `assert` 는 JVM `-ea` 옵션을 켜야만 `AssertionError` 를 던지므로 운영 검증에는 쓸 수 없습니다.
> - `require`/`check` 를 통과한 조건은 이후 참으로 간주되어 널 가능 타입이 스마트 캐스트됩니다.

```kotlin
fun factorial(n: Int): Long {
    require(n >= 0) { "n 은 0 이상이어야 합니다: $n" }
    return if (n <= 1) 1 else n * factorial(n - 1)
}

fun send(message: String) {
    check(isConnected) { "연결된 뒤에만 호출할 수 있습니다" }
}
```

널 처리에서는 엘비스 오른쪽에 `return`/`throw` 를 자주 두고, 오른쪽에 동작이 여럿이면 `run` 으로 묶습니다.

```kotlin
val email = user.email ?: run {
    log("이메일이 없어 발송을 건너뜁니다")
    return
}
```

예외 종류(Item 6)는 새로 만들기보다 표준 예외를 씁니다. 많은 개발자가 이미 아는 이름이라 의미가 바로 전달됩니다.

| 예외                              | 쓰는 상황             |
| --------------------------------- | --------------------- |
| `IllegalArgumentException`        | 인자 오류 (`require`) |
| `IllegalStateException`           | 상태 오류 (`check`)   |
| `IndexOutOfBoundsException`       | 범위 초과             |
| `ConcurrentModificationException` | 금지된 동시 수정      |
| `UnsupportedOperationException`   | 미지원 메서드         |
| `NoSuchElementException`          | 원소 없음             |

### 결과가 없을 때 (Item 7, 8)

결과를 만들 수 없을 때는 `null`(또는 sealed 클래스)을 돌려주거나 예외를 던집니다(Item 7). 예외는 정보 전달이 아니라 예외적인 상황을 위한 장치입니다. 또 책은 예외가 명시적 검사보다 느리고 try 블록 안 코드의 최적화가 제한된다고 설명합니다(JVM/JIT 에 따라 차이).

![결과를 못 만들 때 예측 가능성과 실패 이유 필요 여부로 null(~OrNull), sealed Failure, 예외 중 하나를 고르는 흐름도 애니메이션입니다. 예외는 unchecked 라 호출자가 빠뜨릴 수 있습니다.](@/assets/images/effective-kotlin-1-failure-choice.gif)

> - 예측하기 어려운 정말 예외적인 오류는 예외입니다. Kotlin 예외는 모두 unchecked 라 호출자가 빠뜨릴 수 있습니다.
> - 어느 정도 예측되는 실패에서 이유가 필요 없으면 `null`(`~OrNull`), 이유를 알려야 하면 sealed 클래스의 `Failure` 입니다.

```kotlin
sealed class Outcome<out T> {
    data class Success<T>(val value: T) : Outcome<T>()
    data class Failure(val reason: String) : Outcome<Nothing>()
}

fun parseAge(text: String): Outcome<Int> {
    val age = text.toIntOrNull() ?: return Outcome.Failure("숫자가 아닙니다: $text")
    return if (age in 0..150) Outcome.Success(age) else Outcome.Failure("범위를 벗어났습니다: $age")
}
```

널 가능 타입을 다루는 방법(Item 8)은 세 갈래입니다. `?.`/스마트 캐스트/엘비스로 안전하게 처리하거나, 오류를 던지거나, 아예 널을 돌려주지 않게 고칩니다. `!!` 는 "거의 확실히 널이 아니다"라는 확신에서 쓰이는데, 변수를 일단 `null` 로 두었다 나중에 `!!` 로 꺼내는 패턴은 좋지 않습니다. 널을 피하는 설계로는 `List` 의 `get`/`getOrNull` 처럼 함수를 나누기, 생성 후 반드시 값이 채워지는 프로퍼티에 `lateinit`/`Delegates.notNull` 쓰기, `null` 대신 빈 컬렉션 돌려주기가 있습니다.

```kotlin
class Screen {
    lateinit var adapter: ListAdapter
    var pageSize: Int by Delegates.notNull()   // lateinit 은 Int, Long 같은 기본형에 쓸 수 없습니다
}
```

기본형에는 `lateinit` 을 못 쓰므로 `Delegates.notNull` 로 대신하는데, `lateinit` 보다 약간 느립니다.

### 자원은 닫고 코드는 테스트합니다 (Item 9, 10)

`Closeable` 이면 `use`, 줄 단위로 읽을 때는 `useLines` 를 씁니다.

![use 와 try/finally 는 정상 종료와 예외 모두에서 자원을 닫고, finally 없이 close 만 호출하면 예외 때 누수가 납니다.](@/assets/images/effective-kotlin-1-use-close.gif)

> `use` 는 블록이 정상 종료되든 예외가 나든 자원을 닫고 예외는 그대로 넘깁니다. `try/finally` 로 직접 쓰면 같은 결과지만 코드가 길어 실수하기 쉽고, `finally` 없이 `close` 만 호출하면 예외 때 닫기를 건너뛰어 누수가 납니다.

```kotlin
val lineCount = File(path).useLines { lines -> lines.count() }
```

단위 테스트(Item 10)에서는 세 묶음을 확인합니다. 가장 흔한 사용 방식, 자주 틀어질 만한 부분이나 예전에 문제가 났던 부분, 그리고 `Int.MAX_VALUE`, `null`, 경계값 같은 극단 입력과 잘못된 인자입니다.

## 2장 가독성

### 읽는 비용을 기준으로 삼습니다 (Item 11)

Kotlin 은 짧게 쓰려는 언어가 아니라 읽기 쉽게 쓰려는 언어입니다. 기준은 코드를 읽고 이해하는 속도와, 이해에 드는 인지 부하를 줄이는 것입니다. 한 줄로 압축해도 읽는 사람을 오래 붙잡으면 좋은 코드가 아닙니다.

`let` 은 세 곳에 어울립니다. 널 가능한 가변 프로퍼티(스마트 캐스트가 안 되기 때문)가 널이 아닐 때만 실행할 때, 인자를 처리한 뒤 연산을 옮길 때, 객체를 데코레이터로 감쌀 때입니다.

```kotlin
user.nickname?.let { showBadge(it) }
students.filter { it.passed }.joinToString { it.name }.let(::println)
```

반대로 연산자 규약을 비튼 코드(문자열을 잇는 `and` `infix`, 문자열에 정의한 `invoke`)는 언어가 이미 제공하는 문자열 연결을 새로 만든 셈이라 읽는 사람에게 짐이 됩니다.

### 연산자와 반환 타입 (Item 12, 13)

연산자는 이름이 가진 의미와 일치할 때만 오버로딩합니다. `a + b` 는 `plus`, `a in b` 는 `b.contains(a)`, `a > b` 는 `a.compareTo(b) > 0` 으로 바뀌므로 의미에서 벗어나면 읽는 사람이 오해합니다. `Int.not()` 을 팩토리얼로 정의한 `!5` 가 반례입니다. 불분명하면 `infix` 확장 함수, 어색하면 최상위 함수를 씁니다.

```kotlin
data class Money(val amount: Long) {
    operator fun plus(other: Money) = Money(amount + other.amount)
}
val total = Money(1000) + Money(500)
```

`Unit?` 을 반환해 Boolean 처럼 쓰는 코드는 성공이면 `Unit`, 실패면 `null` 이라 `?: return` 은 되지만 의도를 한 번 해석해야 합니다. 참과 거짓은 `Boolean` 으로 표현합니다(Item 13).

```kotlin
fun isValid(key: String): Unit? = if (key.length == 8) Unit else null
isValid(key) ?: return
```

```kotlin
fun isValid(key: String): Boolean = key.length == 8
if (!isValid(key)) return
```

### 타입과 리시버를 드러냅니다 (Item 14, 15)

타입 추론을 쓰되 독자에게 중요한 정보를 가리지 않고, 상황을 보고 판단합니다(Item 14). 반환 타입을 짐작하기 어려운 줄(`val data = getSomeData()`)은 타입을 적고, 모든 변수는 아닙니다.

리시버도 마찬가지입니다(Item 15). `apply`, `with`, `run` 안에서는 리시버가 둘 이상 겹치기 쉽고, 레이블 없는 `this` 는 가장 가까운 리시버를 가리키므로 바깥 리시버에는 레이블이 필요합니다. 애매해질 것 같으면 리시버를 명시합니다. 널 가능한 값에는 `also`/`let` 이 보통 더 낫고, `also` 는 `it` 으로 받아 리시버를 명시하게 만드는 효과도 있습니다.

```kotlin
class Node(val name: String) {
    fun greet(other: Node) = other.run {
        "$name -> ${this@Node.name}"   // 앞의 name 은 other.name, 뒤는 바깥 Node 의 name
    }
}
```

DSL 에서는 안쪽 람다가 바깥 리시버 멤버를 암묵적으로 호출하는 실수가 생기기 쉽습니다. `@DslMarker`(`annotation class` 에만 붙일 수 있음)로 만든 어노테이션을 DSL 리시버에 붙이면 바깥 리시버는 명시적으로 적어야 합니다.

### 프로퍼티, 이름 붙인 인자, 컨벤션 (Item 16, 17, 18)

프로퍼티는 Java 의 필드와 다른 개념입니다(Item 16). 커스텀 getter/setter 를 가질 수 있고 `field` 로 지원 필드에 접근합니다. `val` 에 커스텀 getter 만 있고 그 안에서 `field` 를 쓰지 않으면 지원 필드가 생기지 않습니다. `var` 도 getter 와 setter 를 모두 정의하고 둘 다 `field` 를 쓰지 않으면 지원 필드 없는 파생 프로퍼티가 됩니다. 인터페이스에도 프로퍼티를 선언해 하위 클래스에서 오버라이드할 수 있습니다.

함수를 프로퍼티로 대체할 수 있어도 전부 바꾸는 건 좋지 않습니다. getter 에 알고리즘이 들어가면 읽는 사람은 필드 접근 정도의 비용을 기대하다 놀랍니다. 다음이면 함수가 맞습니다.

- 비용이 크거나 O(1) 초과
- 비즈니스 로직
- 호출할 때마다 결과가 다를 수 있음(비결정적)
- 변환(conversion)
- getter 가 상태를 바꿈

```kotlin
class User(val first: String, val last: String) {
    val fullName: String get() = "$first $last"
    fun loadFriends(): List<User> = fetchFromServer(this)
}
```

이름 붙인 인자(Item 17)는 뜻을 드러내고 순서 변경에 안전합니다. 기본값 파라미터, 같은 타입 연속 파라미터, 함수 타입 파라미터에서 효과가 큽니다. 함수 타입은 마지막 자리가 기본, 그 외엔 이름을 붙입니다.

```kotlin
connect(host = "10.0.0.1", port = 8080, timeoutMs = 3000)
```

컨벤션(Item 18)은 팀이 같은 모양으로 쓰도록 맞추는 일입니다. 파라미터가 많은 클래스나 함수는 한 줄에 하나씩 적고 IntelliJ 포매터나 ktlint 로 자동화합니다.

---

참고: Marcin Moskała, 『이펙티브 코틀린』(윤인성 옮김, 인사이트, 2022, 초판 52개 항목 기준). 이 글은 해당 책의 항목을 요약하고 재해석한 것이며 원문을 인용한 것이 아닙니다.

## 참고 자료

- Marcin Moskała, 『이펙티브 코틀린』(윤인성 옮김, 인사이트, 2022): https://ebook-product.kyobobook.co.kr/dig/epd/ebook/E000003160882
- Effective Kotlin (Leanpub): https://leanpub.com/effectivekotlin
- Kotlin 문서, Null safety: https://kotlinlang.org/docs/null-safety.html
- Kotlin 문서, Java interop (Null-safety and platform types): https://kotlinlang.org/docs/java-interop.html#null-safety-and-platform-types
- Kotlin 문서, Exceptions: https://kotlinlang.org/docs/exceptions.html
- Kotlin 문서, Properties: https://kotlinlang.org/docs/properties.html
- Kotlin 문서, Delegated properties: https://kotlinlang.org/docs/delegated-properties.html
- Kotlin 문서, Operator overloading: https://kotlinlang.org/docs/operator-overloading.html
- Kotlin 문서, Collections overview: https://kotlinlang.org/docs/collections-overview.html
- Kotlin 문서, Type-safe builders: https://kotlinlang.org/docs/type-safe-builders.html
- Kotlin 문서, Coding conventions: https://kotlinlang.org/docs/coding-conventions.html
- Kotlin API, assert: https://kotlinlang.org/api/core/kotlin-stdlib/kotlin/assert.html
