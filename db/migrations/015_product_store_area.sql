-- Área da loja exibida no cabeçalho: farmacia, drogaria, manipulacao ou homeopatia.
-- Vazio = deduzida pelo tipo do produto (product_kind).
ALTER TABLE products ADD COLUMN IF NOT EXISTS store_area TEXT NOT NULL DEFAULT '';
