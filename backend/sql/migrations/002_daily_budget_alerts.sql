-- 일 예산 직접 설정과 예산 알림을 위한 마이그레이션
-- 001_codef_integration.sql을 실행한 DB에 한 번만 실행함
-- 새로 설치하는 경우에는 schema.sql만 실행하면 되고 이 파일은 필요 없음
USE db_budgetBook;

ALTER TABLE budget_settings
  ADD COLUMN daily_budget_mode VARCHAR(10) NOT NULL DEFAULT 'auto' AFTER daily_budget,
  ADD COLUMN warning_percent TINYINT UNSIGNED NOT NULL DEFAULT 60 AFTER daily_budget_mode;

ALTER TABLE notifications
  ADD COLUMN ref_date DATE NULL AFTER message,
  ADD UNIQUE KEY uq_notifications_once (user_id, type, ref_date);
