# Prompt master — cadastrar um cliente novo (para o modelo Haiku)

Copie **tudo** que está entre as linhas `=====` abaixo, troque o bloco
**DADOS DO CLIENTE** pelos dados reais e cole numa sessão do assistente de código
aberta nesta pasta, com o modelo Haiku. Um cliente por sessão.

=====================================================================

Você vai cadastrar uma farmácia nova na base white-label deste projeto.
Projeto: /home/kakuiaorus/Documents/clientes/Farmacia-de-maniupalcao
(React 19 + Vite + Tailwind 4 + HeroUI v3 na loja; funções Node na pasta api/; Postgres).

## Como a base funciona (leia antes de mexer)
- O código é UM SÓ para todas as farmácias. Cada cliente é só uma pasta:
  - `clients/<slug>/brand.js`: nome, CNPJ, endereço, WhatsApp, cores, textos de SEO, cupons
  - `clients/<slug>/seed.js`: categorias, produtos, cupons, bairros de entrega
  - `clients/<slug>/public/`: logo, ícones, og-image, banner e fotos que substituem `public/` só para esse cliente
- O cliente ativo é escolhido pela variável `CLIENT=<slug>` (o padrão é `colatto`).
- Referências: `clients/colatto/` (cliente real) e `clients/demo/` (dados fictícios).
  Guia completo: `docs/NOVO-CLIENTE.md`.

## Regras obrigatórias
1. Mexa **só** em `clients/<slug>/` e no registro que o script faz em `clients/registry.js`.
   NÃO edite `src/`, `server/`, `api/`, `public/`, `tests/`, `index.html` nem os arquivos de outros clientes.
   Se achar que precisa mudar o código da base, PARE e me explique o motivo.
2. Nunca invente dado legal ou de contato (CNPJ, razão social, endereço, telefone, CRF).
   Se faltar algum, use um valor neutro que possa aparecer no site sem constranger
   (CNPJ `00.000.000/0000-00`, razão social `<Nome> (razão social a confirmar)`, CRF `CRF-UF a confirmar`),
   marque com o comentário `// TODO pedir ao cliente` e liste no relatório final.
3. Não faça commit, push, `git stash`, `git reset` nem `git checkout`.
4. Antes de qualquer comando de Node, rode:
   `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; cd /home/kakuiaorus/Documents/clientes/Farmacia-de-maniupalcao`

## DADOS DO CLIENTE (troque tudo isto)
```
slug (minúsculas, sem espaço, ex.: vitalis):
Nome da farmácia (ex.: Farmácia Vitalis):
Nome curto (como aparece no logo, ex.: Vitalis):
Razão social:
CNPJ:
Domínio do site (ex.: farmaciavitalis.com.br):
E-mail de atendimento:
Instagram:
WhatsApp (com DDD):
Telefones fixos:
Endereço (rua, número, bairro, cidade, UF, CEP):
Faixa de CEP da entrega local (ex.: 38610000 a 38629999; se não souber, deixe em branco):
Bairros atendidos com taxa de entrega (opcional):
Horário de funcionamento:
Farmacêutico(a) responsável e CRF:
Cor principal da marca (hex, ex.: #1E6B52):
Cor de destaque (hex, opcional):
Frase de impacto da home (opcional):
Texto institucional / sobre (opcional):
Diferenciais (estacionamento, entrega, cartões...):
Cupom de primeira compra (opcional):
Produtos (nome, categoria, preço, apresentações e preço de cada; descrição e composição se houver):
```

## Passo a passo

### 1. Criar a pasta do cliente
```bash
node scripts/new-client.mjs <slug> "<Nome da farmácia>"
```
Confira se `clients/<slug>/brand.js` e `clients/<slug>/seed.js` foram criados e se
`clients/registry.js` passou a ter o `<slug>`.

### 2. Preencher `clients/<slug>/brand.js`
Use `clients/demo/brand.js` como modelo de formato. Preencha TODOS os campos com os dados acima:
- `whatsapp`: só dígitos, com 55 na frente (ex.: `5538999998888`).
- `phones`: lista com 1 ou 2 telefones, formato `(38) 3676-0000`.
- `address`: separe rua, número, bairro, cidade, UF e CEP (`38610-000`).
- `localDelivery`: CEP inicial e final, só dígitos. Se não houver dado, use a faixa da cidade
  (os 5 primeiros dígitos do CEP + `000` até + `999`) e avise no relatório.
- `hours`: três formatos do mesmo horário: `full`, `short` e `schema` (padrão schema.org, ex.: `['Mo-Fr 08:00-18:00', 'Sa 08:00-12:00']`).
- `copy`: o script copiou os textos da Colatto. REESCREVA todos com os dados do cliente novo
  (nada de "Colatto", "Rua São José" ou "2012"):
  - `metaTitle`, `metaDescription` (até ~160 caracteres), `ogTitle`, `ogDescription`, `heroSubtitle`;
  - `kicker`: linha curta acima do título da home (ex.: `Manipulação e drogaria · Unaí-MG`);
  - `heroIntro`: parágrafo de 2 frases do topo da home;
  - `footerBlurb`: 1 frase para o rodapé;
  - `about`: seção "Sobre" da home: `eyebrow` (ex.: `Desde 2015`; sem o ano, use `Sobre nós`),
    `title`, `paragraphs` (1 ou 2 parágrafos) e `highlights` (3 a 5 diferenciais curtos).
    Use só fatos dos DADOS DO CLIENTE: não invente ano, prêmio nem avaliação.
  - `segment`: tipo de farmácia (ex.: `Manipulação e drogaria`); `foundedYear`: ano ou `null`. `localCoupon` = sigla da cidade + 5 (ex.: `PARACATU5`).
  `welcomeCoupon` = `PRIMEIRA` + nome curto em maiúsculas, sem acento nem espaço (máx. 20 caracteres).
- `colors`:
  - `brand` = cor principal;
  - `electric` = cor de destaque (se não vier, use a principal);
  - `electricInk` = `#FFFFFF` se a cor de destaque for escura, `#0A0B0C` se for clara;
  - `electricDark` = versão mais clara do destaque (para o modo escuro);
  - mantenha `ink: '#0A0B0C'`, `inkHover: '#26292C'` e `background: '#FFFFFF'`.
- No fim, procure `TODO` no arquivo: só podem sobrar os dados que realmente não vieram.

### 3. Trocar o catálogo em `clients/<slug>/seed.js`
O arquivo veio copiado da Colatto. Mantenha a ESTRUTURA (nomes das listas, campos e helpers
`IMG()` e `variant()`) e troque o CONTEÚDO:
- `categories`: as categorias do cliente (ids 1, 2, 3…; `slug` em minúsculas com hífen).
- `products`: um objeto por produto, no mesmo formato do primeiro produto do arquivo.
  - `id` sequencial; `category_id` apontando para a categoria certa; `slug` único em minúsculas com hífen.
  - Preços sempre em CENTAVOS (R$ 89,90 → `8990`).
  - Cada apresentação vira um `variant(id, sku, embalagem, tamanho, preço_centavos, custo_centavos, estoque)`.
    Ids de variante: produto 1 → 101, 102; produto 2 → 201, 202…
    SKU: sigla do cliente + produto + tamanho (ex.: `VIT-MET-60`). Se não vier custo, use 40% do preço.
    Se não vier estoque, use 10.
  - Mantenha `default_stock_mode: 'pronta_entrega_unai'`. É um código interno: NÃO traduza nem troque a cidade.
  - Sem descrição ou composição: escreva texto neutro e curto, sem prometer efeito terapêutico.
- `product_reviews` e `product_questions`: apague os da Colatto (deixe `[]`) ou crie 1 ou 2 exemplos para produtos que existem.
- `coupons`: mantenha os 3, mas use `brand.copy.welcomeCoupon` e `brand.copy.localCoupon` (já está assim).
- `unai_neighborhoods`: troque pelos bairros do cliente. Se não vierem, deixe só
  `{ id: 1, name: 'Centro', zone: 'Zona Central', fee_cents: 800, delivery_note: 'Entrega após a manipulação', same_day_cutoff_hour: 15, active: true }`.
  O nome da lista é interno: não renomeie.
- `suppliers` e `raw_materials`: podem ficar como estão.
- Procure "Unaí", "Colatto" e "São José" no arquivo. Não pode sobrar nenhum.

### 4. Gerar logo, ícones e imagens com as cores da marca
```bash
CLIENT=<slug> npm run assets
```
Os arquivos vão para `clients/<slug>/public/`. Se o cliente mandou logo ou fotos reais, salve nos
mesmos caminhos dentro de `clients/<slug>/public/` (ex.: `brand/logo-mark.png`,
`assets/products/<slug-do-produto>-card.webp`), por cima dos gerados.

### 5. Verificar (obrigatório; não pule)
```bash
npm test 2>&1 | grep -E "^# (pass|fail)|^not ok"
CLIENT=<slug> npx vite build 2>&1 | grep -E "error|built in"
CLIENT=<slug> node -e "import('./server/db/localSeedData.js').then(m=>{const s=m.createInitialLocalState();console.log(s.store_settings.store_name,'|',s.store_settings.address,'|',s.products.length,'produtos |',s.coupons.map(c=>c.code).join(','))})"
grep -l "São José\|99826\|15.515.874\|Ratkiewicz\|farmaciacolatto" dist/assets/*.js dist/*.html dist/*.webmanifest dist/*.svg
grep -l "Colatto" dist/*.html dist/*.webmanifest dist/*.svg
```
Resultado esperado:
- os testes passam (`# fail 0`);
- o build termina com `built in`;
- a linha do seed mostra o nome, o endereço e a quantidade de produtos do cliente novo;
- os dois últimos `grep` não listam NENHUM arquivo (nenhum dado da Colatto vazou). O prefixo interno `colatto-`/`colatto_` dentro dos .js é nome de código, não dado.

Se algo falhar, corrija SÓ dentro de `clients/<slug>/` e rode de novo.

Para ver no navegador (opcional): `CLIENT=<slug> npx vite --port 5232` e abra http://localhost:5232.
Confira nome no header, endereço no rodapé, produtos no catálogo, cores e o WhatsApp do botão verde.

### 6. Relatório final (responda neste formato)
- Cliente criado: `<slug>`, nome e cidade
- Campos com `TODO` (dados que faltaram):
- Categorias e produtos cadastrados (quantidade):
- Suposições que você fez (faixa de CEP, custos, estoques, textos):
- Resultado de cada comando da verificação (copie as linhas)
- Arquivos alterados (deve ser só `clients/<slug>/**` e `clients/registry.js`)

=====================================================================

## Depois que o Haiku terminar (você ou o Opus)
1. Revise `clients/<slug>/brand.js`, principalmente os `TODO`, o CNPJ e o WhatsApp.
2. Veja a loja: `CLIENT=<slug> npx vite --port 5232`.
3. Para publicar, siga "2. Publicar" em `docs/NOVO-CLIENTE.md`: projeto Vercel com `CLIENT=<slug>`,
   banco Neon, chaves do Mercado Pago da farmácia e `ADMIN_INITIAL_PASSWORD`.
