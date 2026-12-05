-- 이미 schema.sql로 만든 DB에 CODEF 연동용 컬럼을 추가하는 마이그레이션
-- 새로 설치하는 경우에는 schema.sql만 실행하면 되고 이 파일은 필요 없음
-- 한 번만 실행해야 함 (두 번 실행하면 컬럼 중복 오류가 남)
USE db_budgetBook;

ALTER TABLE users
  ADD COLUMN codef_connected_id VARCHAR(100) NULL AFTER name;

ALTER TABLE financial_accounts
  ADD COLUMN organization_code CHAR(4) NULL AFTER connection_type,
  ADD UNIQUE KEY uq_financial_accounts_org (user_id, provider, organization_code);

ALTER TABLE transactions
  ADD COLUMN account_id BIGINT UNSIGNED NULL AFTER source,
  ADD COLUMN external_id VARCHAR(100) NULL AFTER account_id,
  ADD COLUMN merchant_name VARCHAR(150) NULL AFTER external_id,
  ADD COLUMN installment_months TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER merchant_name,
  ADD COLUMN is_canceled BOOLEAN NOT NULL DEFAULT FALSE AFTER installment_months,
  ADD COLUMN raw_data JSON NULL AFTER is_canceled,
  ADD UNIQUE KEY uq_transactions_external (account_id, external_id),
  ADD CONSTRAINT fk_transactions_account
    FOREIGN KEY (account_id) REFERENCES financial_accounts (id) ON DELETE SET NULL;

-- 기본 카테고리 (이미 있으면 다시 넣지 않음)
INSERT INTO categories (user_id, name, color)
SELECT NULL, seed.name, seed.color
  FROM (SELECT '식비' AS name, '#e0875a' AS color UNION ALL
        SELECT '카페', '#a7795a' UNION ALL
        SELECT '교통', '#5a8fc9' UNION ALL
        SELECT '생활', '#4f9d69' UNION ALL
        SELECT '쇼핑', '#c45f8f' UNION ALL
        SELECT '문화/여가', '#8a6cc9' UNION ALL
        SELECT '의료', '#d0605a' UNION ALL
        SELECT '기타', '#8c968f') AS seed
 WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.user_id IS NULL AND c.name = seed.name);
