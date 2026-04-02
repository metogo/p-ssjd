-- =============================================================
-- 优惠码数据表
-- 在 Supabase SQL Editor 中执行
-- =============================================================

CREATE TABLE IF NOT EXISTS promo_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL DEFAULT 'percentage'
    CHECK (discount_type IN ('percentage', 'fixed_price')),
  -- percentage: 折扣百分比, 如 50 表示打5折
  -- fixed_price: 固定价格(分), 如 10 表示 ¥0.10
  discount_value INT NOT NULL,
  -- 适用方案: null=全部, 'monthly', 'lifetime'
  apply_to TEXT CHECK (apply_to IS NULL OR apply_to IN ('monthly', 'lifetime')),
  max_uses INT,                -- null=不限次数
  used_count INT NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ,       -- null=立即生效
  expires_at TIMESTAMPTZ,      -- null=永不过期
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE promo_codes ENABLE ROW LEVEL SECURITY;

-- 允许所有人读取活跃的优惠码（用于前端验证展示）
CREATE POLICY "Anyone can read active promo codes"
  ON promo_codes FOR SELECT
  USING (active = true);

-- ═══ 插入测试优惠码 ═══

-- 测试码: TEST01 → 固定价格 ¥0.10（1分钱=1, 10分钱=10）
INSERT INTO promo_codes (code, discount_type, discount_value, apply_to, max_uses, active)
VALUES ('2825628257282931', 'fixed_price', 10, NULL, 100, true);

-- 示例: 未来线上优惠码模板（先不激活）
-- 月卡5折
INSERT INTO promo_codes (code, discount_type, discount_value, apply_to, max_uses, active)
VALUES ('MONTH50', 'percentage', 50, 'monthly', 500, false);

-- 永久卡立减10元
INSERT INTO promo_codes (code, discount_type, discount_value, apply_to, max_uses, active)
VALUES ('LIFE10', 'fixed_price', 2000, NULL, 200, false);
