-- =============================================================
-- 安全加固：保护会员敏感字段 + 修复优惠码约束
-- 在 Supabase SQL Editor 中执行此文件
-- =============================================================

-- ─── 1. BEFORE UPDATE 触发器：阻止非 service_role 修改会员核心字段 ───
-- 只有云函数（使用 service_role key）才能修改 plan_type、expires_at 等
-- 前端用户只能修改 ai_ocr_used_count、ai_ocr_reset_at

CREATE OR REPLACE FUNCTION protect_membership_fields()
RETURNS TRIGGER AS $$
DECLARE
  jwt_role text;
BEGIN
  -- 方式1：从独立 claim GUC 获取（去除可能的 JSON 引号）
  jwt_role := trim(both '"' from coalesce(
    current_setting('request.jwt.claim.role', true),
    ''
  ));

  -- 方式2：从完整 claims JSON 中提取（兼容不同 PostgREST 版本）
  IF jwt_role = '' THEN
    BEGIN
      jwt_role := coalesce(
        (current_setting('request.jwt.claims', true)::jsonb ->> 'role'),
        ''
      );
    EXCEPTION WHEN OTHERS THEN
      jwt_role := '';
    END;
  END IF;

  IF jwt_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- 非 service_role 请求：强制还原敏感字段为旧值
  NEW.plan_type         := OLD.plan_type;
  NEW.paid_at           := OLD.paid_at;
  NEW.expires_at        := OLD.expires_at;
  NEW.wx_transaction_id := OLD.wx_transaction_id;
  NEW.trial_start_at    := OLD.trial_start_at;
  NEW.trial_end_at      := OLD.trial_end_at;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_membership ON user_memberships;
CREATE TRIGGER trg_protect_membership
  BEFORE UPDATE ON user_memberships
  FOR EACH ROW EXECUTE FUNCTION protect_membership_fields();

-- ─── 2. 收紧 INSERT 策略：前端只能插入 free / trial 记录 ───

DROP POLICY IF EXISTS "Users can insert own membership" ON user_memberships;
CREATE POLICY "Users can insert own membership"
  ON user_memberships FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND plan_type IN ('free', 'trial')
  );

-- ─── 3. 修复 promo_codes.apply_to 约束：加入 weekly / yearly ───

ALTER TABLE promo_codes DROP CONSTRAINT IF EXISTS promo_codes_apply_to_check;
ALTER TABLE promo_codes ADD CONSTRAINT promo_codes_apply_to_check
  CHECK (apply_to IS NULL OR apply_to IN ('weekly', 'monthly', 'yearly', 'lifetime'));

-- ─── 4. 创建原子递增优惠码使用次数的函数 ───
-- 带 max_uses 保护：只有 used_count < max_uses（或无限制）时才递增
-- 返回 BOOLEAN：true=成功递增，false=已达上限

CREATE OR REPLACE FUNCTION increment_promo_used_count(promo_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  rows_affected INT;
BEGIN
  UPDATE promo_codes
  SET used_count = used_count + 1
  WHERE id = promo_id
    AND (max_uses IS NULL OR used_count < max_uses);

  GET DIAGNOSTICS rows_affected = ROW_COUNT;
  RETURN rows_affected > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
