-- 007_fix_rls_recursion.sql
-- 修复 family_members 表 RLS 策略的无限递归问题 (42P17)
-- 原策略在 SELECT 时查询自身表导致递归

-- 1. 创建安全函数，以 SECURITY DEFINER 绕过 RLS 获取用户所属家庭 ID
CREATE OR REPLACE FUNCTION get_my_family_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT family_id FROM family_members WHERE user_id = auth.uid();
$$;

-- 2. 删除有递归问题的旧策略
DROP POLICY IF EXISTS "family_members_select" ON family_members;
DROP POLICY IF EXISTS "assets_family_shared_select" ON assets;
DROP POLICY IF EXISTS "maintenance_records_select" ON maintenance_records;
DROP POLICY IF EXISTS "maintenance_records_insert" ON maintenance_records;

-- 3. 重建 family_members SELECT 策略（使用安全函数避免递归）
CREATE POLICY "family_members_select" ON family_members
  FOR SELECT
  USING (
    family_id IN (SELECT get_my_family_ids())
  );

-- 4. 重建 assets 家庭共享 SELECT 策略
CREATE POLICY "assets_family_shared_select" ON assets
  FOR SELECT
  USING (
    is_shared = true
    AND deleted_at IS NULL
    AND family_id IN (SELECT get_my_family_ids())
  );

-- 5. 重建 maintenance_records SELECT 策略
CREATE POLICY "maintenance_records_select" ON maintenance_records
  FOR SELECT
  USING (
    asset_id IN (
      SELECT a.id FROM assets a
      WHERE a.family_id IN (SELECT get_my_family_ids())
        AND a.is_shared = true
        AND a.deleted_at IS NULL
    )
  );

-- 6. 重建 maintenance_records INSERT 策略
CREATE POLICY "maintenance_records_insert" ON maintenance_records
  FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND asset_id IN (
      SELECT a.id FROM assets a
      WHERE a.family_id IN (SELECT get_my_family_ids())
        AND a.is_shared = true
        AND a.deleted_at IS NULL
    )
  );
