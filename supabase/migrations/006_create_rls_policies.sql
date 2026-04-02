-- 006_create_rls_policies.sql
-- 用途: 为所有业务表启用 Row Level Security 并创建访问策略
-- [Source: architecture.md#Data Architecture - RLS 策略设计]

-- ============================================================
-- 启用 RLS（所有表必须启用）
-- ============================================================
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE families          ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members    ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets            ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_records ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- profiles 策略：用户只能读写自己的记录
-- ============================================================
CREATE POLICY "profiles_self_all" ON profiles
  FOR ALL
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ============================================================
-- families 策略
-- ============================================================
-- 家庭成员可查看（通过 family_members 联查）
CREATE POLICY "families_member_select" ON families
  FOR SELECT
  USING (
    id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid()
    )
  );

-- 家庭管理员（owner）可更新家庭信息
CREATE POLICY "families_owner_update" ON families
  FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- 任何已登录用户可创建家庭
CREATE POLICY "families_insert" ON families
  FOR INSERT
  WITH CHECK (owner_id = auth.uid());

-- 仅管理员可删除家庭
CREATE POLICY "families_owner_delete" ON families
  FOR DELETE
  USING (owner_id = auth.uid());

-- ============================================================
-- family_members 策略
-- ============================================================
-- 用户只能查看自己所属家庭的成员
CREATE POLICY "family_members_select" ON family_members
  FOR SELECT
  USING (
    family_id IN (
      SELECT family_id FROM family_members fm
      WHERE fm.user_id = auth.uid()
    )
  );

-- 家庭管理员（owner）可添加成员
CREATE POLICY "family_members_insert" ON family_members
  FOR INSERT
  WITH CHECK (
    family_id IN (
      SELECT id FROM families WHERE owner_id = auth.uid()
    )
    OR user_id = auth.uid()  -- 用户可通过邀请链接自助加入
  );

-- 家庭管理员可移除成员；成员可自行退出
CREATE POLICY "family_members_delete" ON family_members
  FOR DELETE
  USING (
    user_id = auth.uid()  -- 成员退出
    OR family_id IN (     -- 管理员移除
      SELECT id FROM families WHERE owner_id = auth.uid()
    )
  );

-- ============================================================
-- assets 策略
-- ============================================================
-- 用户私有资产：读写自己的所有资产（含软删除记录）
CREATE POLICY "assets_private_all" ON assets
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 家庭共享资产：家庭成员只读（不能修改他人资产）
CREATE POLICY "assets_family_shared_select" ON assets
  FOR SELECT
  USING (
    is_shared = true
    AND deleted_at IS NULL
    AND family_id IN (
      SELECT family_id FROM family_members WHERE user_id = auth.uid()
    )
  );

-- ============================================================
-- maintenance_records 策略
-- ============================================================
-- 家庭成员可查看维护记录（资产所属家庭的成员）
CREATE POLICY "maintenance_records_select" ON maintenance_records
  FOR SELECT
  USING (
    asset_id IN (
      SELECT a.id FROM assets a
      JOIN family_members fm ON fm.family_id = a.family_id
      WHERE fm.user_id = auth.uid()
        AND a.is_shared = true
        AND a.deleted_at IS NULL
    )
  );

-- 家庭成员可发布维护记录
CREATE POLICY "maintenance_records_insert" ON maintenance_records
  FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND asset_id IN (
      SELECT a.id FROM assets a
      JOIN family_members fm ON fm.family_id = a.family_id
      WHERE fm.user_id = auth.uid()
        AND a.is_shared = true
        AND a.deleted_at IS NULL
    )
  );

-- 创建者可删除自己的维护记录；家庭管理员也可删除
CREATE POLICY "maintenance_records_delete" ON maintenance_records
  FOR DELETE
  USING (
    auth.uid() = user_id
    OR auth.uid() IN (
      SELECT f.owner_id FROM families f
      JOIN assets a ON a.family_id = f.id
      WHERE a.id = asset_id
    )
  );
