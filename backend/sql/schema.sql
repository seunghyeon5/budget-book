-- 가계부 전용 데이터베이스가 없으면 생성함
CREATE DATABASE IF NOT EXISTS db_budgetBook
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE db_budgetBook;

-- 회원 기본 정보와 로그인용 비밀번호 해시를 저장함
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  -- CODEF에 카드사 계정을 등록하면 받는 ID (카드사 여러 곳을 하나로 묶음)
  codef_connected_id VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 공통 카테고리는 user_id가 NULL이고 사용자 전용 카테고리는 user_id를 가짐
CREATE TABLE IF NOT EXISTS categories (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  name VARCHAR(100) NOT NULL,
  color VARCHAR(20) NULL,
  icon VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_categories_user_id (user_id),
  CONSTRAINT fk_categories_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 사용자마다 하나씩 가지고 있는 예산 설정
CREATE TABLE IF NOT EXISTS budget_settings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  monthly_budget DECIMAL(15, 2) NOT NULL DEFAULT 0,
  daily_budget DECIMAL(15, 2) NOT NULL DEFAULT 0,
  -- auto: (월 예산 - 쓴 돈) ÷ 남은 일수로 계산, fixed: daily_budget 값을 그대로 사용
  daily_budget_mode VARCHAR(10) NOT NULL DEFAULT 'auto',
  -- 오늘 지출이 일 예산의 몇 %가 되면 경고 알림을 보낼지
  warning_percent TINYINT UNSIGNED NOT NULL DEFAULT 60,
  currency CHAR(3) NOT NULL DEFAULT 'KRW',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_budget_settings_user_id (user_id),
  CONSTRAINT fk_budget_settings_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 특정 날짜에 실제로 적용된 예산과 전날에서 넘어온 금액
CREATE TABLE IF NOT EXISTS daily_budgets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  budget_date DATE NOT NULL,
  applied_budget DECIMAL(15, 2) NOT NULL DEFAULT 0,
  carry_over DECIMAL(15, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_daily_budgets_user_date (user_id, budget_date),
  KEY idx_daily_budgets_date (budget_date),
  CONSTRAINT fk_daily_budgets_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 카드나 은행 계좌처럼 사용자가 연결한 금융계좌 정보
CREATE TABLE IF NOT EXISTS financial_accounts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  provider VARCHAR(100) NOT NULL,
  account_name VARCHAR(150) NOT NULL,
  account_type VARCHAR(50) NOT NULL,
  connection_type VARCHAR(30) NOT NULL DEFAULT 'mock',
  -- CODEF 카드사 기관코드 (예: 0301). Mock 계좌는 NULL
  organization_code CHAR(4) NULL,
  last_synced_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_financial_accounts_user_id (user_id),
  -- 같은 카드사를 두 번 연결하지 못하게 함 (NULL인 Mock 계좌는 여러 개 가능)
  UNIQUE KEY uq_financial_accounts_org (user_id, provider, organization_code),
  CONSTRAINT fk_financial_accounts_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 수동 입력과 금융계좌 동기화로 들어온 거래 원본 데이터
CREATE TABLE IF NOT EXISTS transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  category_id BIGINT UNSIGNED NULL,
  amount DECIMAL(15, 2) NOT NULL,
  type ENUM('income', 'expense') NOT NULL DEFAULT 'expense',
  description VARCHAR(255) NULL,
  transaction_date DATETIME NOT NULL,
  source VARCHAR(30) NOT NULL DEFAULT 'manual',
  -- 아래 컬럼은 금융계좌 동기화로 들어온 거래에만 값이 있음
  account_id BIGINT UNSIGNED NULL,
  external_id VARCHAR(100) NULL,
  merchant_name VARCHAR(150) NULL,
  installment_months TINYINT UNSIGNED NOT NULL DEFAULT 0,
  is_canceled BOOLEAN NOT NULL DEFAULT FALSE,
  raw_data JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_transactions_user_date (user_id, transaction_date),
  KEY idx_transactions_category_id (category_id),
  -- 같은 승인 건을 여러 번 동기화해도 한 번만 저장되게 함 (수동 입력은 NULL이라 해당 없음)
  UNIQUE KEY uq_transactions_external (account_id, external_id),
  CONSTRAINT fk_transactions_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_transactions_category
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
  CONSTRAINT fk_transactions_account
    FOREIGN KEY (account_id) REFERENCES financial_accounts (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 금융계좌 동기화가 실행될 때마다 결과를 기록함
CREATE TABLE IF NOT EXISTS sync_histories (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  account_id BIGINT UNSIGNED NOT NULL,
  status ENUM('running', 'success', 'failed') NOT NULL DEFAULT 'running',
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  imported_count INT UNSIGNED NOT NULL DEFAULT 0,
  error_message VARCHAR(500) NULL,
  PRIMARY KEY (id),
  KEY idx_sync_histories_account_started (account_id, started_at),
  CONSTRAINT fk_sync_histories_account
    FOREIGN KEY (account_id) REFERENCES financial_accounts (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 예산 경고·초과 알림 기록 (웹은 목록으로 보여주고, 앱은 나중에 이 기록으로 푸시를 보냄)
CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(150) NOT NULL,
  message VARCHAR(500) NOT NULL,
  -- 어느 날짜에 대한 알림인지 (같은 날 같은 종류 알림은 한 번만 보내려고 사용)
  ref_date DATE NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_user_created (user_id, created_at),
  UNIQUE KEY uq_notifications_once (user_id, type, ref_date),
  CONSTRAINT fk_notifications_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 모든 사용자가 같이 쓰는 기본 카테고리 (이미 있으면 다시 넣지 않음)
-- 카드 승인내역 자동 분류(category_matcher.js)가 이 이름을 사용함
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
