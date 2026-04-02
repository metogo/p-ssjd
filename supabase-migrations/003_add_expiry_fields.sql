-- =============================================================
-- 到期追踪字段迁移
-- 在 Supabase SQL Editor 中执行此文件
-- =============================================================

-- 1. 到期日期（可选）
ALTER TABLE assets ADD COLUMN IF NOT EXISTS expiry_date date;

-- 2. 到期类型（自由文本，不限制枚举值）
ALTER TABLE assets ADD COLUMN IF NOT EXISTS expiry_type text;
-- 如果之前已创建过带 CHECK 约束的版本，删除旧约束
ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_expiry_type_check;

-- 3. 到期提前提醒天数，默认 30 天
ALTER TABLE assets ADD COLUMN IF NOT EXISTS expiry_remind_days integer DEFAULT 30
  CHECK (expiry_remind_days >= 0);

-- 4. 放宽 purchase_price 约束：允许 NULL（纯到期追踪场景无需填价格）
--    先删除原有 NOT NULL + CHECK 约束，再重建为仅 CHECK >= 0
ALTER TABLE assets ALTER COLUMN purchase_price DROP NOT NULL;

-- 5. 放宽 purchase_date 约束：纯到期追踪场景无需购入日期
ALTER TABLE assets ALTER COLUMN purchase_date DROP NOT NULL;

-- 6. 放宽 preset_lifespan_days 约束：纯到期追踪场景无需预设寿命
ALTER TABLE assets ALTER COLUMN preset_lifespan_days DROP NOT NULL;

-- 7. 到期日期索引（方便查询即将到期物品）
CREATE INDEX IF NOT EXISTS idx_assets_expiry_date
  ON assets(expiry_date)
  WHERE expiry_date IS NOT NULL AND deleted_at IS NULL;
