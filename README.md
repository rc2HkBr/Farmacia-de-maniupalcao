# clothStore — Moda Casual Urbana (Unaí-MG + Correios Brasil)

Loja online construída com arquitetura enxuta de produção para a **clothStore**, sediada em **Unaí - MG**, combinando **Pronta Entrega Local** (motoboy por bairro e retirada grátis) e **Dropshipping Nacional** com envio via **Correios** para todo o Brasil.

## Stack Técnica
- **Front-end:** Vite + **React 19**, **HeroUI v3** (`@heroui/react` + `@heroui/styles` + Tailwind CSS v4), **Animate UI** (`motion` / `@animate-ui/react`), CSS modular com tokens (`Barlow Condensed` + `Inter`), skeletons + `MatrixLoader` (`src/components/PageLoaders.jsx`) com suporte a `prefers-reduced-motion`, imagens em WebP responsivo e PWA instalável (`/manifest.webmanifest`, `/sw.js`, `/offline.html`).
- **Painel Admin (`/admin`):** Bundle separado (`admin.html`), protegido por hash `scrypt`, **2FA TOTP** (RFC 6238), cookie `HttpOnly` e log de auditoria.
- **Back-end:** Funções serverless da Vercel em `/api` + camada de domínio em `/server`.
- **Banco de Dados:** Postgres (**Neon** via `@neondatabase/serverless`) com 6 migrações SQL versionadas em `/db/migrations` e valores monetários estritamente em **centavos (`INTEGER`)**.
- **Pagamentos:** Mercado Pago (Pix 5% OFF, Cartão parcelado e Boleto) com webhook validado por assinatura HMAC + idempotência e Vercel Cron Job para expiração automática.

---

## Como Rodar Localmente

1. **Instalar dependências:**
   ```bash
   npm install
   ```

2. **Configurar variáveis (opcional para modo demo local):**
   ```bash
   cp .env.example .env
   ```
   > **Modo demonstração local:** se `DATABASE_URL` estiver vazia em desenvolvimento, a loja inicia automaticamente com os 12 produtos de exemplo, 16 bairros de Unaí-MG, cupons (`UNAI10`, `PRIMEIRA15`, `CLOTH20`) e sandbox local do Mercado Pago.

3. **Iniciar servidor local (Front-end + API `/api/*` integrados no Vite):**
   ```bash
   npm run dev
   ```
   - Vitrine: `http://localhost:5173`
   - Painel Admin: `http://localhost:5173/admin`
   - Para obter o código 2FA TOTP atual no modo local:
     ```bash
     npm run dev:check
     ```

4. **Rodar banco Postgres (Neon) em homologação/produção:**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. **Rodar testes automatizados e build de produção:**
   ```bash
   npm test
   npm run build
   ```

---

## Passo a Passo de Deploy (Vercel + Neon + Mercado Pago)

1. **Banco Neon (Postgres):**
   - Crie um projeto no Neon e copie a `DATABASE_URL`.
   - Rode `DATABASE_URL="..." npm run db:migrate` e `DATABASE_URL="..." npm run db:seed`.
2. **Mercado Pago:**
   - Obtenha o `MERCADOPAGO_ACCESS_TOKEN`, `VITE_MERCADOPAGO_PUBLIC_KEY` e configure a URL de webhook `https://seu-dominio.com.br/api/webhooks/mercadopago` copiando o `MERCADOPAGO_WEBHOOK_SECRET`.
3. **Frete Correios, Storage e E-mails:**
   - Configure `MELHOR_ENVIO_TOKEN` (ou `SUPERFRETE_TOKEN`) para cotação oficial Correios (Mini Envios, PAC e SEDEX). Se indisponível, o sistema aplica a tabela de contingência por UF.
   - Configure `BLOB_READ_WRITE_TOKEN` (Vercel Blob) para upload de fotos de produtos e solicitações de troca.
   - Configure `RESEND_API_KEY` e `EMAIL_FROM` para envio real dos e-mails transacionais.
4. **Segurança e Cron Job na Vercel:**
   - Gere uma chave de 32 bytes hex para `DATA_ENCRYPTION_KEY` e uma string forte para `CRON_SECRET`.
   - Altere `ADMIN_INITIAL_EMAIL`, `ADMIN_INITIAL_PASSWORD` e `ADMIN_INITIAL_TOTP_SECRET` antes de rodar o seed de produção.
   - Cadastre o secret TOTP no Google Authenticator / Authy usando os dados do admin.
   - Faça o deploy na Vercel; o `vercel.json` já ativa os cabeçalhos CSP/HSTS/X-Frame-Options e o Cron `/api/cron/expire-orders` a cada 10 minutos.

---

## Checklist Final de Publicação

- [ ] Atualizar razão social, CNPJ, endereço de retirada e WhatsApp real da clothStore no `.env` e em `/admin` -> Logística.
- [ ] Confirmar faixa de CEP de Unaí-MG (`38610-000` a `38629-999`) e taxas dos 16 bairros no `/admin`.
- [ ] Rodar `npm run db:migrate` e `npm run db:seed` no Postgres Neon de produção.
- [ ] Validar recebimento de webhook HMAC em ambiente de teste do Mercado Pago.
- [ ] Testar fluxo completo: vitrine -> produto -> CEP Unaí/Correios -> Pix/Cartão -> webhook -> `/rastrear` -> `/trocas`.
- [ ] Validar Lighthouse Mobile >= 90 após publicação no domínio final.
