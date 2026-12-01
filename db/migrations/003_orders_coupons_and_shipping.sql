-- ============================================================================
-- Migration 003: Cupons, Pedidos, Itens e Histórico de Status
-- ============================================================================

CREATE TABLE IF NOT EXISTS coupons (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  min_order_cents INTEGER NOT NULL DEFAULT 0 CHECK (min_order_cents >= 0),
  max_uses INTEGER,
  uses_count INTEGER NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  max_uses_per_cpf INTEGER NOT NULL DEFAULT 1,
  unai_only BOOLEAN NOT NULL DEFAULT FALSE,
  first_purchase_only BOOLEAN NOT NULL DEFAULT FALSE,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_cpf_encrypted TEXT NOT NULL,
  customer_cpf_hash TEXT NOT NULL,
  customer_cpf_last4 TEXT NOT NULL,
  marketing_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  shipping_cep TEXT NOT NULL,
  shipping_street TEXT NOT NULL,
  shipping_number TEXT NOT NULL,
  shipping_complement TEXT NOT NULL DEFAULT '',
  shipping_neighborhood TEXT NOT NULL,
  shipping_city TEXT NOT NULL,
  shipping_state TEXT NOT NULL,
  shipping_reference TEXT NOT NULL DEFAULT '',
  is_unai BOOLEAN NOT NULL DEFAULT FALSE,
  shipping_method TEXT NOT NULL,
  shipping_carrier TEXT NOT NULL,
  shipping_split_mode TEXT NOT NULL DEFAULT 'single',
  shipping_deadline_min_days INTEGER NOT NULL DEFAULT 0,
  shipping_deadline_max_days INTEGER NOT NULL DEFAULT 1,
  subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  discount_cents INTEGER NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  pix_discount_cents INTEGER NOT NULL DEFAULT 0 CHECK (pix_discount_cents >= 0),
  shipping_cents INTEGER NOT NULL DEFAULT 0 CHECK (shipping_cents >= 0),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  coupon_code TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL CHECK (payment_method IN ('pix', 'credit_card', 'boleto', 'cash')),
  installments INTEGER NOT NULL DEFAULT 1,
  cash_need_change BOOLEAN NOT NULL DEFAULT FALSE,
  cash_change_for_cents INTEGER NOT NULL DEFAULT 0 CHECK (cash_change_for_cents >= 0),
  cash_change_cents INTEGER NOT NULL DEFAULT 0 CHECK (cash_change_cents >= 0),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'approved', 'rejected', 'cancelled', 'expired', 'refunded')),
  order_status TEXT NOT NULL DEFAULT 'recebido' CHECK (order_status IN ('recebido', 'aprovado', 'pedido_fornecedor', 'em_separacao', 'saiu_entrega_unai', 'postado', 'em_transito', 'entregue', 'cancelado')),
  mp_payment_id TEXT,
  mp_status TEXT NOT NULL DEFAULT '',
  mp_qr_code TEXT NOT NULL DEFAULT '',
  mp_qr_code_base64 TEXT NOT NULL DEFAULT '',
  mp_boleto_url TEXT NOT NULL DEFAULT '',
  mp_boleto_barcode TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ,
  tracking_code TEXT NOT NULL DEFAULT '',
  tracking_url TEXT NOT NULL DEFAULT '',
  nfe_number TEXT NOT NULL DEFAULT '',
  nfe_series TEXT NOT NULL DEFAULT '',
  nfe_access_key TEXT NOT NULL DEFAULT '',
  nfe_danfe_url TEXT NOT NULL DEFAULT '',
  supplier_po_sent_at TIMESTAMPTZ,
  stock_reserved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_cpf_hash ON orders(customer_cpf_hash);
CREATE INDEX IF NOT EXISTS idx_orders_status_exp ON orders(payment_status, expires_at);
CREATE INDEX IF NOT EXISTS idx_orders_mp_payment ON orders(mp_payment_id);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  variant_id INTEGER NOT NULL REFERENCES product_variants(id),
  sku TEXT NOT NULL,
  supplier_sku TEXT NOT NULL DEFAULT '',
  product_name TEXT NOT NULL,
  color_name TEXT NOT NULL,
  size TEXT NOT NULL,
  stock_mode TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_cost_cents INTEGER NOT NULL DEFAULT 0,
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  lead_time_min_days INTEGER NOT NULL DEFAULT 0,
  lead_time_max_days INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_status_history (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status TEXT NOT NULL DEFAULT '',
  to_status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
