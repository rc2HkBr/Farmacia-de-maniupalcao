-- Emissão de NF-e OPCIONAL. Desligada por padrão (fiscal_settings.enabled = FALSE).
CREATE TABLE IF NOT EXISTS fiscal_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  environment TEXT NOT NULL DEFAULT 'homologacao' CHECK (environment IN ('homologacao', 'producao')),
  tax_regime TEXT NOT NULL DEFAULT 'simples_nacional' CHECK (tax_regime IN ('simples_nacional')),
  cnpj TEXT NOT NULL DEFAULT '',
  legal_name TEXT NOT NULL DEFAULT '',
  state_registration TEXT NOT NULL DEFAULT '',
  uf TEXT NOT NULL DEFAULT 'MG',
  nfe_series INTEGER NOT NULL DEFAULT 1 CHECK (nfe_series > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO fiscal_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE products ADD COLUMN IF NOT EXISTS ncm TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS model TEXT NOT NULL DEFAULT '';

-- Chaves de integrações (ex.: Mercado Livre). Valores sempre criptografados; nunca devolvidos ao painel.
CREATE TABLE IF NOT EXISTS integration_secrets (
  provider TEXT NOT NULL,
  key TEXT NOT NULL,
  value_encrypted TEXT NOT NULL,
  last4 TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (provider, key)
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS nfe_ref TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS nfe_status TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS nfe_error TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS nfe_xml_url TEXT NOT NULL DEFAULT '';
