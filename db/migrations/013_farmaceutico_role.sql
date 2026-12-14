-- ============================================================================
-- Migration 013: Perfil de farmacêutico no admin.
-- Acrescenta o registro profissional (CRF) ao usuário admin. O papel
-- ('owner' ou 'farmaceutico') já existe na coluna role desde a migration 005.
-- Aditiva e segura para re-execução.
-- ============================================================================

ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS crf TEXT NOT NULL DEFAULT '';
