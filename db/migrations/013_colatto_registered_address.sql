-- Atualiza os valores anteriores do cadastro da matriz sem sobrescrever edições manuais.
UPDATE store_settings
SET origin_cep = CASE WHEN origin_cep = '38610000' THEN '38610026' ELSE origin_cep END,
    address = CASE
      WHEN address = 'Rua São José, 768 — Centro, Unaí - MG, CEP 38610-000'
      THEN 'Rua São José, 768 — Centro, Unaí - MG, CEP 38610-026' ELSE address END,
    legal_name = CASE
      WHEN legal_name = 'Floriano Antonio Ratkiewicz Ltda – ME'
      THEN 'Floriano Antônio Ratkiewicz Ltda' ELSE legal_name END
WHERE id = 1 AND REGEXP_REPLACE(cnpj, '[^0-9]', '', 'g') = '15515874000159';
