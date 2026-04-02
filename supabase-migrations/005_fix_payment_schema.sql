-- =============================================================
-- 修复支付订单表 & 会员表约束
-- 在 Supabase SQL Editor 中执行此文件
-- =============================================================

-- 1. payment_orders: 添加 out_trade_no 列（微信商户订单号）
ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS out_trade_no TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_out_trade_no
  ON payment_orders (out_trade_no) WHERE out_trade_no IS NOT NULL;

-- 2. payment_orders: 添加 promo_code_id 列（关联使用的优惠码）
ALTER TABLE payment_orders ADD COLUMN IF NOT EXISTS promo_code_id UUID REFERENCES promo_codes(id);

-- 3. 更新 payment_orders 的 plan_type 约束（加入 weekly, yearly）
ALTER TABLE payment_orders DROP CONSTRAINT IF EXISTS payment_orders_plan_type_check;
ALTER TABLE payment_orders ADD CONSTRAINT payment_orders_plan_type_check
  CHECK (plan_type IN ('monthly', 'weekly', 'yearly', 'lifetime'));

-- 4. 更新 user_memberships 的 plan_type 约束（加入 weekly, yearly）
ALTER TABLE user_memberships DROP CONSTRAINT IF EXISTS user_memberships_plan_type_check;
ALTER TABLE user_memberships ADD CONSTRAINT user_memberships_plan_type_check
  CHECK (plan_type IN ('free', 'trial', 'monthly', 'weekly', 'yearly', 'lifetime'));

-- 5. 降级时自动重置 AI OCR 次数的触发器
CREATE OR REPLACE FUNCTION reset_ai_ocr_on_downgrade()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.plan_type IN ('monthly', 'weekly', 'yearly', 'lifetime', 'trial')
     AND NEW.plan_type = 'free' THEN
    NEW.ai_ocr_used_count := 0;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_reset_ai_ocr ON user_memberships;
CREATE TRIGGER trg_reset_ai_ocr
  BEFORE UPDATE ON user_memberships
  FOR EACH ROW EXECUTE FUNCTION reset_ai_ocr_on_downgrade();
