-- Modelo 3D opcional do produto (arquivo .glb guardado no storage de mídia).
-- Vazio = o produto não tem modelo 3D.
ALTER TABLE products ADD COLUMN IF NOT EXISTS model_3d_url TEXT NOT NULL DEFAULT '';
