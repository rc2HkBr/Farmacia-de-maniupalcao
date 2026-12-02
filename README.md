# Pharma Flora — Loja Online e Gestão Farmacêutica (Unaí-MG)

Plataforma completa para a **Pharma Flora**, em **Unaí - MG**, unindo loja online, catálogo de fórmulas magistrais, envio de receitas para orçamento, retirada/entrega local, envio nacional e painel administrativo com PDV, curva ABC, NF-e, auditoria e conformidade LGPD.

- **Farmácia:** Pharma Flora
- **Razão social:** Pharma Flora Unaí Ltda
- **CNPJ:** 04.612.448/0001-17
- **Endereço:** Rua Djalma Torres, 436 — Centro, Unaí - MG, CEP 38610-036
- **Telefones:** (38) 3676-5970
- **WhatsApp:** (38) 99813-9401
- **Instagram:** @pharmafloraunai
- **Horário:** Segunda a sexta, 07h30 às 18h30 · Sábado, 07h30 às 12h

## Ambiente da Pharma Flora

- Site institucional atual e fonte da marca: [Pharma Flora](https://www.pharmafloraunai.com.br/).
- Contato: pharmaflora.unai@hotmail.com · [Facebook](https://www.facebook.com/pharmaflora/?locale=pt_BR).
- Esta versão está na branch `codex/pharma-flora`. O ambiente publicado da Colatto é independente.
- Configure `PHARMA_FLORA_DATABASE_URL` com um banco exclusivo antes de aplicar as migrações e cadastrar o catálogo real. O seed inclui produtos demonstrativos. Use o e-mail do operador e um remetente verificado nos ambientes reais.

## Principais fluxos

### Loja
- Home editorial com fórmulas, dermocosméticos, protocolos, avaliações e FAQ.
- Catálogo com 14 produtos, 8 categorias, filtros por apresentação, embalagem, modalidade e busca tolerante a acentos.
- Protocolo com **10% de desconto em cada grupo de 3 fórmulas distintas**.
- Produto com controle de estoque, prazo de manipulação, retirada em Unaí e cálculo de frete por CEP.
- Checkout com Pix, cartão, boleto, dinheiro na retirada e pedido via WhatsApp.
- Rastreamento de pedido, trocas/devoluções e solicitações LGPD.

### Receita & orçamento
- `/enviar-receita`: upload de até 3 arquivos (JPG, PNG, WebP ou PDF), consentimento LGPD e geração de protocolo `RX-XXXXXXXX`.
- `/receita`: acompanhamento por protocolo + WhatsApp/CPF, com linha do tempo, orçamento e link de pagamento online.
- Receitas controladas sinalizadas para conferência da prescrição física/digital.
- CPF armazenado criptografado e receitas acessíveis apenas pela equipe farmacêutica autorizada.

### Painel administrativo (`/admin`)
- Fila de receitas com filtros, visualização dos arquivos, montagem de orçamento (ativo, excipiente, cápsula, custo, margem e preço), prazo de manipulação e envio por WhatsApp.
- Dashboard com vendas, margem, alertas de estoque e insumos.
- Pedidos e logística, produtos e estoque, importação CSV, NF-e, integrações, PDV, curva ABC, bairros/frete, cupons, Q&A, trocas e auditoria.
- Login com hash scrypt, 2FA TOTP, cookie `HttpOnly` e trilha de auditoria.

## Stack

- **Front-end:** Vite + React 19, HeroUI v3, Tailwind CSS v4, Animate UI, CSS modular com tokens, PWA instalável.
- **Back-end:** funções serverless `/api` + camada de domínio em `/server`.
- **Banco:** Postgres (Neon) com migrações SQL versionadas em `/db/migrations` (001–010) e valores monetários sempre em **centavos (`INTEGER`)**.
- **Pagamentos:** Mercado Pago (Pix, cartão e boleto) com webhook HMAC e expiração automática por cron.
- **Storage:** Vercel Blob para fotos/receitas; fallback local em desenvolvimento.
- **Testes:** `node --test` (`npm test`).

## Como rodar localmente

```bash
npm ci
ADMIN_OPEN_ACCESS=true npm run dev
```

- Vitrine: `http://localhost:5230`
- Admin: `http://localhost:5230/admin`
- Com Postgres, o painel exige uma conta cadastrada e suas credenciais.

Sem `PHARMA_FLORA_DATABASE_URL`, o modo demonstração usa o seed em memória com 14 produtos, 8 categorias, 16 bairros de Unaí, cupons e dados de exemplo.

## Banco de dados

```bash
export PHARMA_FLORA_DATABASE_URL="postgres://..."
npm run db:migrate
# Use apenas em um banco de demonstração
npm run db:seed
```

As migrações são aditivas e usam `IF NOT EXISTS`. A migração `010_prescriptions_and_quotes.sql` cria `prescriptions`, `prescription_files` e `prescription_events`.

## Testes e build

```bash
npm test
npm run build
```

## Variáveis de ambiente

Consulte `.env.example`. Nunca versione segredos reais. Em produção, `DATA_ENCRYPTION_KEY` é obrigatória e o modo de armazenamento em memória é bloqueado.

Principais grupos:
- Identidade da farmácia (`STORE_*`)
- Banco (`PHARMA_FLORA_DATABASE_URL`)
- Mercado Pago (`MERCADOPAGO_*`, `VITE_MERCADOPAGO_PUBLIC_KEY`)
- Criptografia (`DATA_ENCRYPTION_KEY`)
- Cron (`CRON_SECRET`)
- E-mail (`RESEND_API_KEY`, `EMAIL_FROM`)
- Storage e NF-e (`BLOB_READ_WRITE_TOKEN`, `NFE_*`)
- Admin inicial (`ADMIN_INITIAL_*`)

## Checklist antes de publicar

- [ ] Revisar razão social, CNPJ, endereço, telefones e WhatsApp no `.env` e no painel.
- [ ] Confirmar farmacêutico(a) responsável e CRF.
- [ ] Conferir NCMs com o contador antes da primeira NF-e em produção.
- [ ] Rodar migrações e seed no Postgres de produção.
- [ ] Configurar chaves do Mercado Pago e validar webhook.
- [ ] Testar: home → produto → receita → orçamento → pagamento → acompanhamento.
- [ ] Validar acessibilidade e Lighthouse mobile no domínio final.

## Segurança e privacidade

- Dados sensíveis (CPF, receitas, TOTP) criptografados com AES-256-GCM.
- Receitas acessadas apenas por administradores autenticados, com registro de auditoria.
- Consentimento LGPD explícito no envio de receita e opt-in separado para marketing.
- Cabeçalhos CSP/HSTS/X-Frame-Options configurados no `vercel.json`.
