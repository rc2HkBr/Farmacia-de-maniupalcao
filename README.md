# Farmácia Colatto — Loja Online e Gestão Farmacêutica (Unaí-MG)

Plataforma completa para a **Farmácia Colatto**, em **Unaí - MG**, unindo loja online, catálogo de fórmulas magistrais, envio de receitas para orçamento, retirada/entrega local, envio nacional e painel administrativo com PDV, curva ABC, NF-e, auditoria e conformidade LGPD.

- **Farmácia:** Farmácia Colatto
- **Razão social:** Floriano Antonio Ratkiewicz Ltda – ME
- **CNPJ:** 15.515.874/0001-59
- **Endereço:** Rua São José, 768 — Centro, Unaí - MG, CEP 38610-000
- **Telefones:** (38) 3676-1498 / (38) 3676-7002
- **WhatsApp:** (38) 99826-9950
- **Instagram:** @farmaciacolatto
- **Horário:** Seg–Sex 07h–19h · Sáb 07h–12h · Dom fechado

## Ambiente publicado

- **Loja:** https://farmacia-one-sable.vercel.app
- **Painel:** https://farmacia-one-sable.vercel.app/admin
- **Banco:** Neon Postgres provisionado pelo Vercel Marketplace (projeto `farmacia`, recurso `farmacia-db`)
- **Migrações aplicadas:** `001` a `011`, com seed de 14 fórmulas, 8 categorias, 16 bairros e 5 insumos.

Pendências para operação completa (variáveis de ambiente na Vercel):
- `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET` e `VITE_MERCADOPAGO_PUBLIC_KEY` para Pix, cartão e boleto.
- `RESEND_API_KEY` e `EMAIL_FROM` para e-mails transacionais.
- `BLOB_READ_WRITE_TOKEN` para armazenar arquivos de receita no Vercel Blob (sem ele, ficam no Postgres).
- Domínio próprio, se desejado, em **Vercel → Domains**.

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
cp .env.example .env   # opcional em modo demonstração
npm run dev
```

- Vitrine: `http://localhost:5230`
- Admin: `http://localhost:5230/admin`
- Código 2FA local: `npm run dev:check`

Sem `DATABASE_URL`, o modo demonstração usa o seed em memória com 14 produtos, 8 categorias, 16 bairros de Unaí, cupons e dados de exemplo.

## Banco de dados

```bash
npm run db:migrate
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
- Banco (`DATABASE_URL`)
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
