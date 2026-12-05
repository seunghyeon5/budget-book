# CODEF 카드 연동 설계

README 개발 체크리스트 7번(실제 금융 API 연동)의 설계와 구현 내용입니다.
카드사 승인내역을 CODEF로 가져와서 `transactions`에 지출로 저장합니다.

## 1. 범위와 전제

- **목적:** 포트폴리오. 불특정 회원의 카드 정보를 받는 공개 운영은 하지 않습니다.
- **환경 (`CODEF_SERVICE_TYPE`)**

  | 값 | 키 | 데이터 | 용도 |
  |---|---|---|---|
  | `SANDBOX` (기본) | 필요 없음 (SDK 공개 키 사용) | 모든 값이 `****`로 가려짐 | 연결 흐름 확인 |
  | `DEMO` | codef.io 데모 신청 후 발급 | 실제 데이터, 30일, 하루 100건 | 시연 |

  정식(유료 계약)은 범위에서 뺍니다.
- **카드사:** 카드사 8곳(신한, KB국민, 삼성, 현대, 우리, 하나, 롯데, BC). 모두 같은 코드 경로를 쓰고, 다른 점은 기관코드뿐입니다.
- **로그인 방식:** 카드사 ID/PW(`loginType: '1'`)만 지원합니다. 공동인증서는 제외합니다.
- **연결 단위:** 카드 한 장이 아니라 **카드사 하나**가 `financial_accounts` 한 행입니다. 승인내역은 그 카드사의 전체 카드를 한 번에 조회합니다(`inquiryType: '1'`).
- **테스트 카드:** API 키 없이도 화면을 확인할 수 있도록, CODEF 응답과 같은 모양의 가짜 승인내역을 만드는 Mock provider를 둡니다.

## 2. 사용하는 CODEF API

| 단계 | API | 확인 |
|---|---|---|
| 토큰 발급 | `POST https://oauth.codef.io/oauth/token` (client credentials) | ✅ 샌드박스 호출 |
| 계정 등록 | `/v1/account/create` → `connectedId` | ✅ 샌드박스 호출 |
| 계정 추가 | `/v1/account/add` (이미 connectedId가 있을 때) | SDK 상수로 경로 확인 |
| 계정 삭제 | `/v1/account/delete` | SDK 상수로 경로 확인 |
| 승인내역 | `/v1/kr/card/p/account/approval-list` | ✅ 샌드박스 호출 |

**공식 SDK를 쓰지 않은 이유:** `easycodef-node`는 지원이 끝난 `request` 라이브러리에 의존하고, 그 하위 의존성에 critical 취약점이 있습니다. 그래서 SDK와 같은 방식을 Node 20 내장 `fetch`와 `crypto`로 직접 구현했습니다([codef_client.js](../backend/src/services/codef/codef_client.js)).
- 요청 본문: JSON을 `encodeURIComponent`로 인코딩해서 보냅니다.
- 응답 본문: URL 디코딩한 뒤 JSON으로 파싱합니다.
- 결과 코드: `CF-00000`이면 성공입니다.
- 비밀번호: CODEF 공개키로 RSA(PKCS#1 v1.5) 암호화한 뒤 base64로 보냅니다.
- 토큰: 메모리에 저장해 두고 재사용합니다. 401 응답을 받으면 한 번만 다시 발급받습니다.

## 3. 전체 흐름

```text
[카드 연결 화면] 카드사 선택 + ID/PW
   │  POST /api/financial-accounts/codef
   ▼
[백엔드] 비밀번호 RSA 암호화 → /v1/account/create (또는 add)
        users.codef_connected_id 저장, financial_accounts 행 생성
        ※ ID/PW는 DB와 로그 어디에도 저장하지 않음

[동기화 버튼] POST /api/financial-accounts/:id/sync
   ▼
[sync_service] sync_histories(running)
        조회 기간 결정 → provider.fetchApprovals → normalizeApproval
        → 카테고리 자동 분류 → transactions upsert
        sync_histories(success/failed), last_synced_at 갱신
```

**조회 기간**
- 첫 동기화: 최근 90일
- 그 다음부터: 마지막 동기화일 3일 전부터 오늘까지. 늦게 반영되는 매입이나 취소를 다시 받기 위해 기간을 겹치게 잡고, 중복은 유니크 키로 막습니다.

## 4. 코드 구조

```text
backend/src/
  services/
    codef/
      codef_client.js        토큰, 요청/응답 인코딩, RSA 암호화
      card_companies.js      카드사 기관코드
      normalize_approval.js  승인내역 한 줄 → transactions 행
    providers/
      index.js               provider 이름으로 구현체 선택
      codef_provider.js      connect / fetchApprovals / disconnect
      mock_provider.js       같은 모양의 가짜 승인내역 (날짜별로 항상 같은 값)
    category_matcher.js      업종·가맹점 키워드 → 카테고리
    sync_service.js          동기화 한 번의 전체 과정
  utils/date.js              한국 시간 기준 날짜 계산
```

## 5. DB 변경

- `users.codef_connected_id`
- `financial_accounts.organization_code`, 유니크 키 `(user_id, provider, organization_code)`
- `transactions.account_id`, `external_id`, `merchant_name`, `installment_months`, `is_canceled`, `raw_data`, 유니크 키 `(account_id, external_id)`
- 기본 카테고리 8개 시드

새로 설치할 때는 [schema.sql](../backend/sql/schema.sql)을 실행합니다. 기존 DB에는 [001_codef_integration.sql](../backend/sql/migrations/001_codef_integration.sql)을 한 번 실행합니다.

## 6. 승인내역 필드 매핑

필드 이름은 샌드박스 응답으로 확인했습니다. 값의 의미(취소 코드 등)는 데모의 실제 데이터로 한 번 더 확인해야 합니다.

| transactions | CODEF 필드 | 처리 |
|---|---|---|
| transaction_date | `resUsedDate` + `resUsedTime` | `YYYYMMDD` + `HHmmss` → DATETIME |
| amount | `resUsedAmount` (해외 결제는 `resKRWAmt`) | 부분취소(`resCancelYN = '2'`)는 `resCancelAmount`를 뺌 |
| merchant_name, description | `resMemberStoreName` | |
| external_id | `resUsedDate` + `resApprovalNo` | 승인번호가 없으면 날짜·금액·가맹점 해시 |
| installment_months | `resInstallmentMonth` | |
| is_canceled | `resCancelYN` | `'1'`(취소), `'3'`(거절)이면 TRUE |
| category_id | `resMemberStoreType` + 가맹점명 | [category_matcher.js](../backend/src/services/category_matcher.js) |

샌드박스는 날짜가 `********`로 오기 때문에 정규화 단계에서 모두 건너뜁니다. 그래서 샌드박스 동기화는 0건이 정상입니다.

**중복 처리:** 같은 `(account_id, external_id)`가 이미 있으면 금액, 취소 여부, 원본만 갱신합니다. 카테고리와 설명은 사용자가 고쳤을 수 있으므로 덮어쓰지 않습니다.

## 7. 오류 처리

| 상황 | 처리 |
|---|---|
| CODEF 결과 코드가 `CF-00000`이 아님 | 연결 시 400, 동기화 시 502와 함께 CODEF 메시지 반환. 동기화 실패는 sync_histories에 기록 |
| 이미 연결한 카드사 | 409 |
| 같은 계좌 동기화가 진행 중 | 409. 10분 넘게 running이면 끝난 것으로 봄 |
| CODEF 키 없음 (DEMO) | 연결 API 503, 화면에서는 연결 폼 대신 안내 문구 표시 |
| 연결 해제 시 CODEF 삭제 실패 | 경고 로그만 남기고 가계부에서는 해제 |
| 추가인증(2-way) 요구 | 지원하지 않음. CODEF 오류 메시지가 그대로 표시됨 |

## 8. 보안 원칙

- 카드사 비밀번호는 요청을 처리하는 동안만 메모리에 있고 저장하지 않습니다. 연결에 실패하면 화면의 비밀번호 칸도 비웁니다.
- `connectedId`는 프론트 응답에 넣지 않습니다(`users.findById`에서 제외).
- 카드번호는 CODEF가 마스킹한 값만 `raw_data`에 남습니다.
- `.env`의 CODEF 키는 git에 올리지 않습니다.

## 9. 데모 전환 체크리스트

1. codef.io 가입 → 데모 신청
2. `config/.env`에 `CODEF_SERVICE_TYPE=DEMO`, `CODEF_CLIENT_ID`, `CODEF_CLIENT_SECRET`, `CODEF_PUBLIC_KEY` 입력
3. 본인 카드사로 연결 → 동기화
4. 확인할 것
   - 기관코드가 맞는지 ([card_companies.js](../backend/src/services/codef/card_companies.js))
   - 취소 코드와 업종 값이 예상과 같은지 (`raw_data` 컬럼에서 확인)
   - 추가인증을 요구하는지
5. 화면 스크린샷을 README에 첨부
