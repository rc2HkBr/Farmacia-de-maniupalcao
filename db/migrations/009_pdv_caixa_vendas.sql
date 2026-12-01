-- PDV: código de barras nas variantes, turnos de caixa, vendas e movimentos (sangria/suprimento).

ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS ean TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_variants_ean_unique ON product_variants (ean) WHERE ean <> '';

CREATE TABLE IF NOT EXISTS pdv_cash_sessions (
  id SERIAL PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  operator_email TEXT NOT NULL,
  opening_cents INTEGER NOT NULL CHECK (opening_cents >= 0),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  expected_cents INTEGER,
  counted_cents INTEGER,
  difference_cents INTEGER
);
-- um único caixa aberto por vez
CREATE UNIQUE INDEX IF NOT EXISTS idx_pdv_one_open_session ON pdv_cash_sessions ((status)) WHERE status = 'open';

CREATE TABLE IF NOT EXISTS pdv_sales (
  id SERIAL PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES pdv_cash_sessions(id),
  operator_email TEXT NOT NULL,
  subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  discount_cents INTEGER NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('dinheiro', 'credito', 'debito', 'pix', 'fiado')),
  received_cents INTEGER NOT NULL DEFAULT 0,
  change_cents INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pdv_sales_session ON pdv_sales(session_id);

CREATE TABLE IF NOT EXISTS pdv_sale_items (
  id SERIAL PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES pdv_sales(id) ON DELETE CASCADE,
  variant_id INTEGER NOT NULL REFERENCES product_variants(id),
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  unit_cost_cents INTEGER NOT NULL DEFAULT 0,
  line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0)
);

CREATE TABLE IF NOT EXISTS pdv_cash_movements (
  id SERIAL PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES pdv_cash_sessions(id),
  kind TEXT NOT NULL CHECK (kind IN ('sangria', 'suprimento')),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  reason TEXT NOT NULL,
  operator_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
