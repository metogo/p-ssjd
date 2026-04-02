-- 004_create_family_members.sql
-- 用途: 创建家庭成员关系表 (family_members)
-- 联合主键 (family_id, user_id)，每个用户在每个家庭中只有一条记录

CREATE TABLE IF NOT EXISTS family_members (
  family_id  uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role       text NOT NULL DEFAULT 'member'
    CHECK (role IN ('admin', 'member')),
  joined_at  timestamptz DEFAULT now() NOT NULL,
  PRIMARY KEY (family_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_family_members_user_id ON family_members(user_id);
