-- 001_create_profiles.sql
-- 用途: 创建用户扩展信息表 (profiles)
-- profiles.id 引用 Supabase Auth 内置的 auth.users 表

CREATE TABLE IF NOT EXISTS profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  display_name text,
  wechat_openid text UNIQUE,
  created_at   timestamptz DEFAULT now() NOT NULL
);

-- 当 auth.users 新用户创建时，自动插入 profiles 记录
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
