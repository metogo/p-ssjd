-- 003_create_assets.sql
-- 用途: 创建资产主表 (assets)

CREATE TABLE IF NOT EXISTS assets (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name                 text NOT NULL,
  category             text,
  purchase_price       numeric(10, 2) NOT NULL CHECK (purchase_price >= 0),
  purchase_date        date NOT NULL,
  preset_lifespan_days integer NOT NULL CHECK (preset_lifespan_days > 0),
  status               text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'idle', 'scrapped', 'sold')),
  sale_price           numeric(10, 2) CHECK (sale_price >= 0),
  is_shared            boolean NOT NULL DEFAULT false,
  family_id            uuid REFERENCES families(id) ON DELETE SET NULL,
  deleted_at           timestamptz,
  created_at           timestamptz DEFAULT now() NOT NULL
);

-- 性能索引
CREATE INDEX IF NOT EXISTS idx_assets_user_id ON assets(user_id);
CREATE INDEX IF NOT EXISTS idx_assets_family_id ON assets(family_id) WHERE family_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status);
-- 软删除过滤索引（只查未删除的资产）
CREATE INDEX IF NOT EXISTS idx_assets_active ON assets(user_id) WHERE deleted_at IS NULL;
