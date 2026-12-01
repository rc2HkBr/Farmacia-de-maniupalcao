-- ============================================================================
-- Migration 001: Catálogo inicial, fornecedores, banners e bairros de Unaí-MG
-- ============================================================================

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name TEXT NOT NULL DEFAULT 'clothStore',
  legal_name TEXT NOT NULL DEFAULT 'clothStore Comércio de Vestuário Ltda ME',
  cnpj TEXT NOT NULL DEFAULT '00.000.000/0001-00',
  city TEXT NOT NULL DEFAULT 'Unaí',
  state TEXT NOT NULL DEFAULT 'MG',
  origin_cep TEXT NOT NULL DEFAULT '38610000',
  unai_cep_start TEXT NOT NULL DEFAULT '38610000',
  unai_cep_end TEXT NOT NULL DEFAULT '38629999',
  whatsapp TEXT NOT NULL DEFAULT '5538999990000',
  instagram TEXT NOT NULL DEFAULT '@clothstore.unai',
  email TEXT NOT NULL DEFAULT 'contato@clothstore.com.br',
  address TEXT NOT NULL DEFAULT 'Centro, Unaí - MG, CEP 38610-000',
  support_hours TEXT NOT NULL DEFAULT 'Seg a Sex, 09h às 18h | Sáb, 09h às 13h',
  announcement_text TEXT NOT NULL DEFAULT 'clothStore Unaí-MG • Entrega local no mesmo dia e Correios para todo o Brasil • 5% OFF no Pix',
  pix_discount_bps INTEGER NOT NULL DEFAULT 500,
  max_installments INTEGER NOT NULL DEFAULT 6,
  no_interest_installments INTEGER NOT NULL DEFAULT 3,
  min_installment_cents INTEGER NOT NULL DEFAULT 3000,
  boleto_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  free_shipping_unai_cents INTEGER NOT NULL DEFAULT 19900,
  free_shipping_mg_df_cents INTEGER NOT NULL DEFAULT 29900,
  free_shipping_national_cents INTEGER NOT NULL DEFAULT 39900,
  local_pickup_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  local_pickup_address TEXT NOT NULL DEFAULT 'Rua Calixto Martins de Melo, Centro, Unaí - MG',
  local_pickup_hours TEXT NOT NULL DEFAULT 'Segunda a Sexta 09h–18h | Sábado 09h–13h',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS suppliers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  origin_cep TEXT NOT NULL DEFAULT '01001000',
  lead_time_min_days INTEGER NOT NULL DEFAULT 2,
  lead_time_max_days INTEGER NOT NULL DEFAULT 5,
  contact_email TEXT NOT NULL DEFAULT '',
  contact_whatsapp TEXT NOT NULL DEFAULT '',
  api_provider TEXT NOT NULL DEFAULT 'manual_csv',
  last_sync_at TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  supplier_id INTEGER REFERENCES suppliers(id),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('masculino', 'feminino', 'unissex')),
  tags TEXT[] NOT NULL DEFAULT '{}',
  fabric_composition TEXT NOT NULL,
  care_instructions TEXT NOT NULL,
  size_chart JSONB NOT NULL DEFAULT '[]'::jsonb,
  weight_grams INTEGER NOT NULL CHECK (weight_grams > 0),
  height_cm INTEGER NOT NULL CHECK (height_cm > 0),
  width_cm INTEGER NOT NULL CHECK (width_cm > 0),
  length_cm INTEGER NOT NULL CHECK (length_cm > 0),
  pricing_mode TEXT NOT NULL DEFAULT 'fixed' CHECK (pricing_mode IN ('margin', 'fixed')),
  margin_bps INTEGER NOT NULL DEFAULT 0,
  default_stock_mode TEXT NOT NULL DEFAULT 'pronta_entrega_unai' CHECK (default_stock_mode IN ('pronta_entrega_unai', 'dropshipping')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_new BOOLEAN NOT NULL DEFAULT FALSE,
  sales_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category_active ON products(category_id, active);
CREATE INDEX IF NOT EXISTS idx_products_gender_active ON products(gender, active);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);

CREATE TABLE IF NOT EXISTS product_images (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color_name TEXT NOT NULL DEFAULT '',
  view_type TEXT NOT NULL CHECK (view_type IN ('frente', 'costas', 'detalhe')),
  url_thumb TEXT NOT NULL,
  url_card TEXT NOT NULL,
  url_full TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id, sort_order);

CREATE TABLE IF NOT EXISTS product_variants (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  supplier_sku TEXT NOT NULL DEFAULT '',
  color_name TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  size TEXT NOT NULL,
  stock_mode TEXT NOT NULL DEFAULT 'pronta_entrega_unai' CHECK (stock_mode IN ('pronta_entrega_unai', 'dropshipping')),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  status TEXT NOT NULL DEFAULT 'disponivel' CHECK (status IN ('disponivel', 'esgotado', 'sob_consulta')),
  cost_cents INTEGER NOT NULL DEFAULT 0 CHECK (cost_cents >= 0),
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  lead_time_min_days INTEGER NOT NULL DEFAULT 0 CHECK (lead_time_min_days >= 0),
  lead_time_max_days INTEGER NOT NULL DEFAULT 1 CHECK (lead_time_max_days >= 0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(product_id, color_name, size)
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id, active);
CREATE INDEX IF NOT EXISTS idx_variants_stock_mode ON product_variants(stock_mode, status);

CREATE TABLE IF NOT EXISTS banners (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  cta_label TEXT NOT NULL DEFAULT 'Explorar coleção',
  cta_href TEXT NOT NULL DEFAULT '/catalogo',
  image_desktop_url TEXT NOT NULL,
  image_mobile_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS unai_neighborhoods (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  zone TEXT NOT NULL DEFAULT 'Urbana',
  fee_cents INTEGER NOT NULL DEFAULT 800 CHECK (fee_cents >= 0),
  delivery_note TEXT NOT NULL DEFAULT 'Entrega no mesmo dia para pedidos pagos até 16h',
  same_day_cutoff_hour INTEGER NOT NULL DEFAULT 16,
  active BOOLEAN NOT NULL DEFAULT TRUE
);
