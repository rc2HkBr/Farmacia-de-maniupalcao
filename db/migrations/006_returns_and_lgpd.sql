-- ============================================================================
-- Migration 006: Solicitações de Troca/Devolução (CDC) e Pedidos LGPD
-- ============================================================================

CREATE TABLE IF NOT EXISTS return_requests (
  id SERIAL PRIMARY KEY,
  protocol_number TEXT NOT NULL UNIQUE,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  customer_cpf_hash TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  request_type TEXT NOT NULL CHECK (request_type IN ('arrependimento_7d', 'troca_tamanho_cor', 'defeito')),
  reason TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  photo_urls TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'em_analise', 'aprovada', 'aguardando_postagem', 'concluida', 'recusada')),
  admin_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lgpd_requests (
  id SERIAL PRIMARY KEY,
  protocol_number TEXT NOT NULL UNIQUE,
  customer_email TEXT NOT NULL,
  customer_cpf_hash TEXT NOT NULL DEFAULT '',
  request_type TEXT NOT NULL CHECK (request_type IN ('exclusao', 'acesso', 'revogacao_marketing')),
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'recebida' CHECK (status IN ('recebida', 'concluida')),
  processed_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);
