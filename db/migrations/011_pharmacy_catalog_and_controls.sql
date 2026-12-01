-- ============================================================================
-- Migration 011: Campos magistrais, insumos, receita controlada e status
-- Aditiva (IF NOT EXISTS) e segura para re-execução no Neon Postgres.
-- ============================================================================

-- 1. Campos regulatórios e de contato da Farmácia Colatto em store_settings
ALTER TABLE store_settings
  ADD COLUMN IF NOT EXISTS phone_primary TEXT NOT NULL DEFAULT '(38) 3676-1498',
  ADD COLUMN IF NOT EXISTS phone_secondary TEXT NOT NULL DEFAULT '(38) 3676-7002',
  ADD COLUMN IF NOT EXISTS pharmacist_name TEXT NOT NULL DEFAULT 'Farmacêutica Responsável',
  ADD COLUMN IF NOT EXISTS pharmacist_crf TEXT NOT NULL DEFAULT 'CRF-MG 00000',
  ADD COLUMN IF NOT EXISTS anvisa_notice TEXT NOT NULL DEFAULT 'Venda sob prescrição de profissional habilitado, podendo este ser o nosso farmacêutico. A automedicação pode representar risco à saúde.',
  ADD COLUMN IF NOT EXISTS prescription_validity_days INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS quote_validity_days INTEGER NOT NULL DEFAULT 7;

-- 2. Campos magistrais em products e product_variants
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS short_description TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS active_ingredients TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pharmaceutical_form TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS dosage TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS posology TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contraindications TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS manipulation_days INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS prescription_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS product_kind TEXT NOT NULL DEFAULT 'formula',
  ADD COLUMN IF NOT EXISTS ean TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS regulatory_note TEXT NOT NULL DEFAULT 'Produto manipulado. Uso sob orientação de profissional habilitado.',
  ADD COLUMN IF NOT EXISTS benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS compare_at_price_cents INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS model TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ncm TEXT NOT NULL DEFAULT '';

ALTER TABLE product_variants
  ADD COLUMN IF NOT EXISTS ean TEXT NOT NULL DEFAULT '';

-- 3. Campos de receita controlada, CEP, prazo e pagamento em prescriptions
ALTER TABLE prescriptions
  ADD COLUMN IF NOT EXISTS cep TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_controlled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS manipulation_days INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS payment_order_number TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_url TEXT NOT NULL DEFAULT '';

-- 4. Atualização dos CHECK constraints de orders para status magistrais e métodos presenciais
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_order_status_check;
ALTER TABLE orders
  ADD CONSTRAINT orders_order_status_check CHECK (
    order_status IN (
      'recebido',
      'aprovado',
      'pagamento_confirmado',
      'em_conferencia_farmaceutica',
      'pedido_fornecedor',
      'em_separacao',
      'em_manipulacao',
      'controle_de_qualidade',
      'pronto_para_retirada',
      'saiu_entrega_unai',
      'postado',
      'em_transito',
      'entregue',
      'cancelado'
    )
  );

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_method_check;
ALTER TABLE orders
  ADD CONSTRAINT orders_payment_method_check CHECK (
    payment_method IN (
      'pix',
      'credit_card',
      'debit_card',
      'boleto',
      'cash',
      'pix_pickup',
      'card_machine_credit',
      'card_machine_debit',
      'whatsapp_arrange'
    )
  );

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS prescription_protocol TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_mode TEXT NOT NULL DEFAULT 'online',
  ADD COLUMN IF NOT EXISTS in_person_payment_status TEXT;

ALTER TABLE order_items
  ALTER COLUMN product_id DROP NOT NULL,
  ALTER COLUMN variant_id DROP NOT NULL;

ALTER TABLE pdv_sale_items
  ALTER COLUMN variant_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS prescription_protocol TEXT NOT NULL DEFAULT '';

-- 5. Atualização dos CHECK constraints de return_requests para trocas/avarias magistrais
ALTER TABLE return_requests DROP CONSTRAINT IF EXISTS return_requests_request_type_check;
ALTER TABLE return_requests
  ADD CONSTRAINT return_requests_request_type_check CHECK (
    request_type IN (
      'erro_manipulacao',
      'avaria_transporte',
      'lacre_violado',
      'arrependimento_7d',
      'troca_tamanho_cor',
      'defeito'
    )
  );

-- 6. Tabela de Matérias-Primas / Insumos / Embalagens Magistrais
CREATE TABLE IF NOT EXISTS raw_materials (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'ativo' CHECK (kind IN ('ativo', 'excipiente', 'capsula', 'embalagem')),
  unit TEXT NOT NULL DEFAULT 'g' CHECK (unit IN ('g', 'mg', 'ml', 'un')),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  min_stock_qty INTEGER NOT NULL DEFAULT 100 CHECK (min_stock_qty >= 0),
  supplier_lot TEXT NOT NULL DEFAULT '',
  expires_at DATE,
  equivalence_factor NUMERIC(8,4) NOT NULL DEFAULT 1.0000,
  cost_per_unit_cents INTEGER NOT NULL DEFAULT 0 CHECK (cost_per_unit_cents >= 0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_raw_materials_active ON raw_materials(active, kind);
