-- ============================================================================
-- Migration 014: Produtos em destaque na vitrine (home).
-- Guarda, em JSON, a lista ordenada de IDs de produtos que aparecem na
-- prateleira "Mais vendidos" da home. Lista vazia = o sistema escolhe pelas vendas.
-- Aditiva e segura para re-execução.
-- ============================================================================

ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS home_featured_product_ids TEXT NOT NULL DEFAULT '[]';
