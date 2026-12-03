-- ============================================================================
-- Migration 012: Escala de plantão da farmácia (controlada pelo admin).
-- Cada linha é um dia de plantão com horário. O site mostra o aviso
-- automaticamente no dia e o esconde depois.
-- Aditiva e segura para re-execução.
-- ============================================================================

CREATE TABLE IF NOT EXISTS duty_shifts (
  id SERIAL PRIMARY KEY,
  duty_date DATE NOT NULL UNIQUE,
  starts_at TEXT NOT NULL DEFAULT '07:00',
  ends_at TEXT NOT NULL DEFAULT '22:00',
  note TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_duty_shifts_date ON duty_shifts (duty_date);
