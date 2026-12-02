-- Troca apenas o endereço de demonstração da Colatto.
UPDATE store_settings
SET email = 'farmaciacolatto@hotmail.com'
WHERE id = 1
  AND REGEXP_REPLACE(cnpj, '[^0-9]', '', 'g') = '15515874000159'
  AND email = 'atendimento@farmaciacolatto.com.br';

UPDATE store_settings
SET announcement_text = REPLACE(announcement_text, 'Entrega hoje em Unaí', 'Entrega em Unaí')
WHERE id = 1
  AND REGEXP_REPLACE(cnpj, '[^0-9]', '', 'g') = '15515874000159'
  AND announcement_text = 'Envie sua receita e receba o orçamento pelo WhatsApp • Entrega hoje em Unaí • Retirada na Rua São José, 768';
