-- ============================================================================
-- Migration 010: Receitas, arquivos e orçamentos da Farmácia Colatto.
-- Valores monetários em centavos (INTEGER). Dados sensíveis (CPF) sempre
-- criptografados/hasheados pela camada de serviço.
-- ============================================================================

CREATE TABLE IF NOT EXISTS prescriptions (
  id SERIAL PRIMARY KEY,
  protocol TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  customer_phone TEXT NOT NULL,
  customer_cpf_encrypted TEXT NOT NULL DEFAULT '',
  customer_cpf_hash TEXT NOT NULL DEFAULT '',
  customer_cpf_last4 TEXT NOT NULL DEFAULT '',
  patient_name TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'Unaí',
  neighborhood TEXT NOT NULL DEFAULT '',
  delivery_preference TEXT NOT NULL DEFAULT 'whatsapp'
    CHECK (delivery_preference IN ('retirada', 'entrega', 'whatsapp')),
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'recebida'
    CHECK (status IN (
      'recebida', 'em_analise', 'orcamento_enviado', 'aprovada',
      'em_manipulacao', 'pronta', 'entregue', 'cancelada'
    )),
  quoted_total_cents INTEGER NOT NULL DEFAULT 0 CHECK (quoted_total_cents >= 0),
  quote_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  quote_notes TEXT NOT NULL DEFAULT '',
  quote_valid_until TIMESTAMPTZ,
  admin_notes TEXT NOT NULL DEFAULT '',
  files_count INTEGER NOT NULL DEFAULT 0 CHECK (files_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON prescriptions(status);
CREATE INDEX IF NOT EXISTS idx_prescriptions_created ON prescriptions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prescriptions_phone ON prescriptions(customer_phone);

CREATE TABLE IF NOT EXISTS prescription_files (
  id SERIAL PRIMARY KEY,
  prescription_id INTEGER NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL DEFAULT 0 CHECK (byte_size >= 0),
  file_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prescription_files_prescription
  ON prescription_files(prescription_id);

CREATE TABLE IF NOT EXISTS prescription_events (
  id SERIAL PRIMARY KEY,
  prescription_id INTEGER NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  admin_email TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prescription_events_prescription
  ON prescription_events(prescription_id, created_at ASC);
