-- 已并入正式迁移: supabase/migrations/008_add_assets_source.sql（请用 supabase db push / 控制台执行该文件）
-- 007: 增加 assets.source 字段，记录资产录入来源
-- ai_ocr: AI截图识别录入
-- ai_text: AI文本识别录入
-- manual: 手动录入
-- 默认 manual，已有数据回退为 manual
ALTER TABLE assets ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'manual';
