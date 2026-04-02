-- =============================================================
-- 会员体系数据库迁移
-- 在 Supabase SQL Editor 中执行此文件
-- =============================================================

-- 1. 会员记录表
CREATE TABLE IF NOT EXISTS user_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_type TEXT NOT NULL DEFAULT 'free'
    CHECK (plan_type IN ('free', 'trial', 'monthly', 'weekly', 'yearly', 'lifetime')),

  trial_start_at TIMESTAMPTZ,
  trial_end_at TIMESTAMPTZ,

  paid_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  wx_transaction_id TEXT,

  ai_ocr_used_count INT NOT NULL DEFAULT 0,
  ai_ocr_reset_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),

  UNIQUE(user_id)
);

ALTER TABLE user_memberships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own membership"
  ON user_memberships FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own membership"
  ON user_memberships FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own membership ocr count"
  ON user_memberships FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 降级为 free 时自动重置 AI OCR 次数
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

-- 2. 支付订单表
CREATE TABLE IF NOT EXISTS payment_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  plan_type TEXT NOT NULL
    CHECK (plan_type IN ('monthly', 'weekly', 'yearly', 'lifetime')),
  amount_cents INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),

  out_trade_no TEXT,
  promo_code_id UUID REFERENCES promo_codes(id),
  wx_prepay_id TEXT,
  wx_transaction_id TEXT,
  wx_pay_time TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE payment_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own orders"
  ON payment_orders FOR SELECT
  USING (auth.uid() = user_id);
