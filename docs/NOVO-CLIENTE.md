# Como subir uma farmácia nova (white-label)

O código é **um só** para todos os clientes. Correções e melhorias feitas na
base valem para todo mundo; o que muda por cliente fica isolado em
`clients/<slug>/`.

```
clients/
  registry.js        ← lista de clientes (o script de criação atualiza sozinho)
  brandHelpers.js    ← helpers (link do WhatsApp, endereço formatado...)
  vitePlugin.js      ← aplica a marca no HTML, manifest, favicon e cores
  colatto/           ← cliente de referência
    brand.js         ← nome, CNPJ, endereço, WhatsApp, cores, textos
    seed.js          ← categorias, produtos, cupons, bairros de entrega
    public/          ← (opcional) logo, og-image, banners e fotos que substituem public/
  demo/              ← "Farmácia Exemplo" (dados fictícios) para apresentações
```

Front: `import { brand, brandHelpers } from '../config/brand.js'`.
Servidor: `import { brand, brandHelpers } from '../config/brand.js'` (em `server/`).
**Nunca** escreva nome, telefone, endereço, CNPJ ou domínio de cliente fora de `clients/`.

## 1. Criar o cliente (2 minutos)

```bash
node scripts/new-client.mjs vitalis "Farmácia Vitalis"
```

Depois:

1. Abra `clients/vitalis/brand.js` e preencha tudo, principalmente os `TODO`:
   razão social, CNPJ, domínio, e-mail, WhatsApp, telefones, endereço, faixa de
   CEP da entrega local, horários, farmacêutico/CRF, textos de SEO e cores.
2. Troque os produtos, categorias, cupons e bairros em `clients/vitalis/seed.js`.
3. Gere logo, ícones, og-image e imagens ilustrativas de produto com as cores
   da marca: `CLIENT=vitalis npm run assets` (os arquivos vão para
   `clients/vitalis/public/`). Para usar fotos/logo reais, coloque os arquivos
   nos mesmos caminhos dentro de `clients/vitalis/public/`.
4. Veja localmente: `CLIENT=vitalis npm run dev` (sem `DATABASE_URL` roda com
   o seed em memória).

## 2. Publicar (um projeto Vercel por cliente)

1. Na Vercel: **Add New → Project**, importe o mesmo repositório.
2. Em Environment Variables, cadastre `CLIENT=vitalis` e as variáveis do
   `.env.example`, com as credenciais **da farmácia do cliente**:
   - `DATABASE_URL`: crie um banco Neon novo para o cliente.
   - `MERCADOPAGO_*`: conta Mercado Pago da farmácia.
   - `ADMIN_INITIAL_EMAIL` / `ADMIN_INITIAL_PASSWORD`: obrigatórios (não há senha padrão em produção).
   - `PUBLIC_BASE_URL`, `EMAIL_FROM`, `RESEND_API_KEY`, `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`, `DATA_ENCRYPTION_KEY`.
3. Rode as migrações e o seed apontando para o banco do cliente:
   ```bash
   CLIENT=vitalis DATABASE_URL=... npm run db:migrate
   CLIENT=vitalis DATABASE_URL=... npm run db:seed
   ```
4. Adicione o domínio do cliente em **Settings → Domains**.
5. Configure o webhook do Mercado Pago para `https://<domínio>/api/webhooks/mercadopago`.

## 3. Atualizar todos os clientes

Um `git push` na branch principal dispara o deploy de **todos** os projetos
Vercel ligados ao repositório; cada um continua com sua marca pela variável
`CLIENT`.
