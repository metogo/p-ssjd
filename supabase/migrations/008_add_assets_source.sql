-- 008: assets.source — 录入来源（与前端 CreateAssetInput.source 一致）
-- ai_ocr | ai_text | manual，已有行默认为 manual
ALTER TABLE assets ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'manual';

COMMENT ON COLUMN assets.source IS '录入来源: ai_ocr, ai_text, manual';
