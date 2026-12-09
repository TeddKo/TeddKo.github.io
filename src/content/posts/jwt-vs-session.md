---
title: "JWT 냐 세션이냐, 웹 서비스라면 저는 세션부터 봅니다"
description: "서버 세션과 JWT 를 상태 저장 위치, 폐기, 확장, 쿠키 속성, XSS 와 CSRF 관점에서 비교하고, 짧은 access token 과 refresh token rotation, 안드로이드에서의 토큰 보관과 OkHttp Authenticator 까지 적었습니다."
pubDatetime: 2026-11-09T09:02:00+09:00
modDatetime: 2026-12-09T10:59:00+09:00
category: server
tags:
  - JWT
  - 세션
  - 인증
  - 보안
  - OAuth
---

"JWT 쓸까요, 세션 쓸까요"는 반쯤 잘못 세워진 질문입니다. 세션은 **상태를 서버에 두는 방식**, JWT 는 **상태를 토큰에 담아 클라이언트에 맡기는 방식**입니다. 본질은 폐기를 얼마나 쉽게 할지, 검증을 어디서 할지입니다. 서버(폐기·검증)와 앱(보관·갱신) 양쪽을 다룹니다. HTTP 와 REST 기본기는 [클라이언트와 서버는 어떻게 대화하는가](/posts/client-server-protocols/)와 [웹 서버와 WAS, API 서버는 무엇이 다른가](/posts/ws-was-api-server/)에서 다뤘습니다.

## 세션은 번호표입니다

아래 그림이 두 방식의 로그인, 요청, 만료 후 갱신을 나란히 보여줍니다. 세션의 ID 는 의미 없는 불투명(opaque)한 값이라 정보는 전부 서버에 있습니다.

![세션은 로그인 때 저장소에 기록하고 무작위 ID 를 sid 쿠키로 내려 요청마다 조회, JWT 는 Bearer 로 서명·exp·aud 만 검증하고 만료되면 refresh 로 갱신](@/assets/images/auth-session-vs-jwt.gif)

> 세션은 서버 저장소에 사용자 정보를 두고 무작위 ID 만 쿠키로 내려 요청마다 조회합니다. JWT 는 서명한 토큰을 내려 서버가 서명, exp, aud 만 확인합니다. 세션은 매번 저장소를 읽는 대신 즉시 폐기할 수 있습니다.

- ID 는 추측 불가여야 합니다. OWASP 는 최소 64비트 엔트로피, 직접 만든다면 CSPRNG 로 128비트 이상을 권합니다.
- 로그인 직후 ID 를 재발급해 session fixation 을 막습니다.
- 로그아웃은 쿠키만 지우지 말고 서버 레코드를 무효화합니다. 유출된 ID 가 살아 있기 때문입니다.
- 서버 메모리 저장은 서버가 여러 대면 sticky session 과 쏠림이 생기고 서버가 죽으면 세션이 사라지므로, 보통 Redis 같은 공유 저장소에 모아 서버는 무상태로 둡니다([RDBMS 와 NoSQL](/posts/rdbms-vs-nosql/)).
- 비밀번호를 바꾼 사용자의 다른 기기 세션을 전부 지우는 것도 레코드 삭제 한 줄입니다.

### 쿠키 속성이 보안의 절반입니다

```http
HTTP/1.1 200 OK
Set-Cookie: __Host-sid=7f3a9c1e5b2d4e8aa0c6; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=3600
```

- `HttpOnly`: `document.cookie` 차단. XSS 로 값을 훔치기는 어렵지만 `fetch()` 요청에는 쿠키가 붙어 그 세션으로 요청은 가능합니다(MDN).
- `Secure`: `https:` 요청에만 전송.
- `SameSite`: `Strict` 는 같은 사이트 요청만, `Lax` 는 `Strict` 에 더해 안전한 메서드의 최상위 이동(링크 클릭)까지, `None` 은 전부(`Secure` 필수).
- `__Host-`: `Secure`, `Path=/` 강제, `Domain` 지정 불가라 그 호스트에만 쿠키가 갑니다.

## JWT 는 서명된 신분증입니다

JWT(JSON Web Token)는 RFC 7519(2015년 5월)의 토큰 형식으로, 가장 흔한 형태는 점으로 이은 세 덩어리입니다(JWE 는 다섯).

```text
eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.<payload>.<signature>
 └ header                              └ claims   └ 서명
```

![JWT 의 header.payload.signature 를 base64url 디코드하면 JSON 이 그대로 읽히고, payload 를 바꾸면 서명 검증에서 거부되는 과정](@/assets/images/auth-jwt-anatomy.gif)

> JWT 는 header.payload.signature 세 덩어리이고 앞의 둘은 JSON 을 base64url 로 인코딩한 값이라 디코드만 하면 읽힙니다. 암호화가 아니므로 민감값은 넣지 않습니다. 서명은 변조를 막을 뿐 열람은 막지 못해서, payload 를 바꾸면 서명 검증에서 거부됩니다.

서명은 JWS(RFC 7515)입니다. 숨겨야 한다면 JWE(RFC 7516)가 있습니다. payload 를 읽는 코드는 이렇습니다.

```kotlin
import android.util.Base64
import org.json.JSONObject

fun decodeJwtPayload(token: String): JSONObject {
    val payload = token.split('.')[1]
    val bytes = Base64.decode(payload, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)
    return JSONObject(String(bytes, Charsets.UTF_8))
}
```

```json
{
  "iss": "https://auth.example.com",
  "sub": "user-1842",
  "aud": "api.example.com",
  "iat": 1762646400,
  "exp": 1762647300,
  "scope": "orders:read"
}
```

클라이언트가 `exp` 를 읽어 갱신 시점을 잡는 건 괜찮지만, 서명 미검증 값으로 권한을 판단하면 안 됩니다. 권한은 서버 몫입니다.

### 클레임과 서명 알고리즘

- 등록 클레임: `iss`(발급자), `sub`(주체), `aud`(대상), `exp`(만료), `nbf`(이 시각 전 거부), `iat`(발급), `jti`(고유 ID). 전부 선택 항목이지만 `exp` 가 없으면 영원히 유효하니 `exp`, `iss`, `aud` 를 검증합니다.
- `HS256`(HMAC-SHA256): 대칭, 같은 비밀 키로 서명·검증하므로 서버 하나가 발급과 검증을 다 하면 단순해서 좋습니다.
- `RS256`(RSA), `ES256`(ECDSA P-256): 비대칭, 개인키 서명·공개키 검증이라 인증 서버와 API 서버가 분리돼 있으면 API 서버에 비밀을 나눠 줄 필요가 없습니다. 키가 바뀔 때를 대비해 헤더에 `kid` 를 넣고, 공개키는 JWKS 엔드포인트로 배포합니다.

## 폐기가 안 되는 게 문제입니다

"조회 없이 검증"이라는 장점이 그대로 단점이 됩니다. 서버가 기억하지 않으니 `exp` 전에 폐기할 수 없고, 기기를 분실하거나 비밀번호를 바꿔도 만료까지 통과합니다. 해법입니다.

- access token 은 5~15분으로 짧게 두어 탈취돼도 피해 시간을 제한하고, refresh token 은 길게 둡니다. refresh token 은 JWT 일 필요 없이 **서버가 기록하는 불투명 값**이고, 폐기는 이것을 삭제합니다.
- rotation 과 재사용 탐지는 아래 그림과 같습니다.

![rotation: R1 을 쓰면 새 R2 발급·R1 사용됨, 탈취된 R1 재사용 시 400 invalid_grant 와 R1·R2 계열 전체 폐기](@/assets/images/auth-refresh-rotation.gif)

> refresh 마다 서버가 쓴 R1 을 사용됨으로 바꾸고 새 R2 를 발급하는 것이 rotation 입니다. 이미 쓴 R1 이 다시 들어오면 탈취로 보고 그 계열을 전부 폐기하므로 정상 앱도 다시 로그인해야 하지만, 탈취된 토큰은 더 쓸 수 없습니다. JWT 는 상태가 없어진 것이 아니라 refresh 쪽으로 옮겨 갔을 뿐입니다.

- RFC 9700(OAuth 2.0 보안 BCP): 퍼블릭 클라이언트의 refresh token 은 sender-constrained 이거나 rotation 필수입니다. 모바일 앱이 퍼블릭 클라이언트입니다.
- 즉시 폐기가 필요하면 denylist(폐기한 `jti` 를 만료까지만 보관하니 목록이 작습니다)나 token version(클레임과 사용자 레코드를 비교, 비밀번호 변경 시 증가)을 씁니다. 둘 다 조회가 들어가 세션과 비용이 비슷해집니다.

## 실수가 터지는 곳

RFC 8725(JWT BCP)가 정리한 검증 실수입니다.

![alg=none 과 RS256 공개키를 HS256 비밀로 쓴 위조 토큰이 헤더 alg 를 따르는 서버는 통과하고 알고리즘을 RS256 으로 고정한 서버는 거부](@/assets/images/auth-alg-confusion.gif)

> alg=none 토큰과 RS256 공개키를 HS256 비밀로 서명한 토큰은 서버가 헤더 alg 를 믿으면 통과합니다. 서버가 허용 알고리즘을 RS256 으로 고정하고 키마다 알고리즘을 묶으면 둘 다 거부됩니다.

- **`alg` 신뢰(`none`, 알고리즘 혼동)**: 호출자가 명시하지 않으면 none 토큰을 만들지도 받아들이지도 않아야 합니다.
- **`iss`, `aud` 검증 누락**: 같은 인증 서버가 여러 서비스용 토큰을 발급한다면 A 서비스용 토큰으로 B 서비스를 호출할 수 있습니다. 발급자와 대상을 검증해 종류가 다른 JWT 는 서로 거부되게 합니다.
- **헤더 값 맹신**: `kid` 를 DB 조회·파일 경로에 그대로 쓰거나 `jku`, `x5u` 를 따라가면 인젝션과 SSRF 가 됩니다.

크기는 검증 실수는 아니지만 짚어 둘 점입니다. 권한·프로필을 클레임에 계속 넣다 보면 수 KB 로 커져 모든 요청에 실리지만, 세션 ID 는 수십 바이트입니다.

저장 위치는 실수라기보다 트레이드오프입니다. 브라우저에서 `localStorage` 에 담으면 XSS 에 읽히고, 쿠키에 담으면 CSRF 를 걱정해야 합니다. 쿠키에 담을 거라면 `HttpOnly`, `Secure`, `SameSite` 를 달아야 하는데, 그러면 세션 쿠키와 다를 바 없습니다. 어느 쪽이든 공짜는 없습니다.

![서버 세션과 JWT 를 상태 위치, 폐기, 확장, 요청 크기, XSS 노출, CSRF 노출, 잘 맞는 곳으로 나눠 비교한 표](@/assets/images/jwt-vs-session-matrix.png)

## 모바일 앱에서는 어떻게 다른가

앱에는 쿠키 자동 전송도 CSRF 도 없고, 문제는 **토큰을 어디에 안전하게 두느냐**입니다. access token 은 메모리에 둬도 되지만, 앱을 재시작해도 로그인이 유지되려면 refresh token 은 디스크에 있어야 합니다.
`androidx.security:security-crypto` 1.1.0(2025년 7월 30일)에서 `EncryptedSharedPreferences` 를 포함한 모든 API 가 deprecated 되었고 이후 릴리스는 없습니다. 대체는 플랫폼 API 와 Android Keystore 직접 사용이며, 흐름은 아래와 같습니다. 기존 코드는 당장 깨지지 않지만 마이그레이션 계획이 필요합니다.

![Keystore 의 AES-GCM 키로 refresh token 을 암호화해 IV 와 이어 저장하고 재시작 때 복호화, 평문 저장과 달리 저장소·백업이 유출돼도 암호문뿐](@/assets/images/auth-keystore.gif)

> Keystore 에 만든 AES-GCM 256비트 키는 기기 안에 묶여 앱으로 꺼낼 수 없고, 암호화와 복호화는 키 옆에서 일어납니다. refresh token 은 IV 12바이트에 암호문(태그 16바이트 포함)을 이어 붙여 DataStore 나 파일에 저장하고, 재시작하면 앞 12바이트를 IV 로 떼어 복호화합니다. 평문 SharedPreferences 와 달리 저장소 파일이나 백업이 유출돼도 암호문뿐입니다. 다만 루팅된 기기에서는 앱 UID 로 Keystore 에 복호화를 시킬 수 있어 막지 못합니다.

```kotlin
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey

private const val KEY_ALIAS = "refresh_token_key"

private fun secretKey(): SecretKey {
    val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    (ks.getKey(KEY_ALIAS, null) as? SecretKey)?.let { return it }
    return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").run {
        init(
            KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build(),
        )
        generateKey()
    }
}

/** 반환값은 IV 와 암호문을 이어 붙인 바이트. 저장은 DataStore 든 파일이든 무관 */
fun encrypt(plain: ByteArray): ByteArray {
    val cipher = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, secretKey()) }
    return cipher.iv + cipher.doFinal(plain)
}
```

복호화는 `GCMParameterSpec(128, iv)` 로 초기화합니다. Keystore 호출은 느릴 수 있으니 메인 스레드에서 피합니다. iOS 는 Keychain 입니다. 원칙은 같아서, 토큰은 앱 전용의 보호된 저장소에 두고 로그에 찍지 않으며 백업에서 뺍니다.

### OkHttp Authenticator 로 갱신 처리

access token 이 만료되어 401 을 받으면 사용자 모르게 refresh 한 뒤 요청을 다시 보내야 하고, OkHttp `Authenticator` 가 이 용도입니다. 401 에 호출되어, 새 `Request` 를 돌려주면 재시도하고 `null` 이면 포기합니다.

```kotlin
class TokenAuthenticator(
    private val tokenStore: TokenStore,
    private val authApi: AuthApi, // 이 Authenticator 가 붙지 않은 별도 OkHttpClient 로 만든 것
) : Authenticator {

    override fun authenticate(route: Route?, response: Response): Request? {
        if (response.responseCount() >= 2) return null

        synchronized(this) {
            val sent = response.request.header("Authorization")?.removePrefix("Bearer ")
            val current = tokenStore.accessToken
            // 기다리는 사이 다른 요청이 이미 갱신했다면 그 토큰으로 재시도
            if (current != null && current != sent) return response.request.withBearer(current)

            val refresh = tokenStore.refreshToken ?: return null
            val pair = authApi.refresh(refresh).execute().body()
            if (pair == null) {
                tokenStore.clear()
                return null
            }
            tokenStore.save(pair.accessToken, pair.refreshToken)
            return response.request.withBearer(pair.accessToken)
        }
    }

    private fun Request.withBearer(token: String) =
        newBuilder().header("Authorization", "Bearer $token").build()

    private fun Response.responseCount() = generateSequence(this) { it.priorResponse }.count()
}
```

- `synchronized`: 동시 401 이 흔하니 락을 둡니다.

![동시 401 에서 먼저 락을 잡은 A 만 별도 클라이언트로 refresh 해 T2 저장, B·C 는 갱신 없이 T2 로 재시도. 두 번 갱신하면 로그인이 풀림](@/assets/images/auth-authenticator-retry.gif)

> 동시 401 에서는 먼저 락을 잡은 A 만 Authenticator 가 붙지 않은 별도 클라이언트로 refresh 해 T2 를 저장합니다. 같은 클라이언트면 refresh 의 401 이 다시 Authenticator 로 들어가 무한 루프가 되기 때문입니다. B 와 C 는 저장된 토큰이 자기가 보낸 것과 다른 걸 보고 갱신 없이 T2 로 재시도합니다. R1 을 두 번 내면 rotation 서버가 재사용으로 보아 로그인이 풀리므로 갱신은 한 번이어야 합니다.

- `responseCount` 로 재시도 횟수를 제한합니다. 갱신에 실패하면 토큰 삭제, `null`, 로그인 화면입니다.

## OAuth 2.0 과 OIDC 안에서

OAuth 2.0 은 access token 형식을 정하지 않습니다. 불투명이면 introspection 엔드포인트로 확인하고, JWT 면 서명을 로컬에서 검증하니 앞의 두 방식이 반복되는 셈입니다. OIDC 의 ID token 은 JWT 이고 로그인한 사용자를 **클라이언트**에 알리는 용도라 API 자격으로 쓰면 안 됩니다. RFC 9700 은 access token 권한 최소화와 audience 제한을 권하니, 앞의 `aud` 검증이 OAuth 의 기본 요구이기도 합니다.

## 그래서 무엇을 고를까

- 같은 도메인 웹: 세션 + 쿠키를 먼저 봅니다(`HttpOnly`, 즉각 폐기, Redis). JWT 는 폐기를 구현하다 저장소를 다시 들이게 되고, 인증 서버 하나에 서버 몇 대 규모에서는 세션이 덜 아픕니다.
- JWT 가 맞는 곳: 마이크로서비스 간 전달, 페더레이션, 인증/리소스 서버 분리 시 공개키 검증. 그때도 access 는 짧게, refresh 는 서버 상태로 둡니다.
- 모바일은 어느 쪽이든 토큰 한 쌍을 Keystore 로 지키고 Authenticator 로 갱신하므로, 앱 안정성은 refresh 흐름의 견고함에 좌우됩니다.

## 참고 자료

- [RFC 7519: JSON Web Token (JWT)](https://www.rfc-editor.org/rfc/rfc7519)
- [RFC 7515: JSON Web Signature (JWS)](https://www.rfc-editor.org/rfc/rfc7515)
- [RFC 8725: JSON Web Token Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725)
- [RFC 9700: Best Current Practice for OAuth 2.0 Security](https://www.rfc-editor.org/rfc/rfc9700)
- [OWASP: Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [MDN: Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)
- [Android Developers: Cryptography](https://developer.android.com/privacy-and-security/cryptography)
- [Android Developers: Android Keystore system](https://developer.android.com/privacy-and-security/keystore)
- [Android Developers: Security release notes (security-crypto)](https://developer.android.com/jetpack/androidx/releases/security)
