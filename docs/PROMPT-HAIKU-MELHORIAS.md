# Prompt master: melhorias da base (para o modelo Haiku)

**Como usar:** cada **TAREFA** abaixo é independente e mexe em arquivos diferentes.
Abra **uma sessão do assistente de código por tarefa**, com o modelo Haiku, nesta pasta, e cole:

1. o bloco **CONTEXTO + REGRAS** (igual para todas);
2. **uma** tarefa.

Pode rodar várias sessões ao mesmo tempo, desde que sejam tarefas diferentes.
A ordem sugerida é a da lista (P0 primeiro).

> **Atualização 02/12/2026:** as tarefas P0-1, P0-2, P1-1, P1-2 (parte 1), P1-3, P1-4,
> P2-1 e P2-2 já foram executadas nesta base. Para novas sessões, restam apenas a
> **P1-2 parte 2** (abas `orders`, `shipping` e `prescriptions`) e as pendências de cliente
> no fim do arquivo. As tarefas concluídas ficam abaixo como registro do que foi feito.

=====================================================================
## JÁ FEITO (não refazer)
- Plantão: migração `012_duty_shifts.sql`, `server/services/dutyShifts.js`, `api/admin/duty.js`,
  aba "Plantão" no admin, aviso no topo/home/rodapé (`src/utils/duty.js`), guia de ajuda e testes
  (`tests/etapa40.duty_shifts.test.js`).
- Vitrine: a home mostra a versão atual assim que chega (`apiClient.getHome(onUpdate)`), sem esperar
  a próxima visita. Não reverter.
- Textos oficiais da Colatto (`brand.copy.kicker`, `heroIntro`, `footerBlurb`, `about`) e a
  seção "Sobre" da home (opcional por cliente).
- Pharma Flora cadastrada (`clients/pharmaflora/`), com produtos ainda provisórios.
- **Melhorias P0/P1/P2 (02/12/2026):** depoimentos por cliente (`brand.copy.testimonials`,
  seção oculta quando vazia), textos neutros de gênero e SEO por cliente, prefixo neutro
  `store_`/`store:` com migração das chaves antigas, formulários e tabelas das abas Produtos
  e Cupons em HeroUI, estilos inline do checkout e dos loaders em classes `ck-*`/`ld-*`,
  breakpoints padronizados em 480/640/768/1024/1280 (com o tier ultrawide preservado) e
  imagens com `width`, `height`, `alt` e `loading="lazy"`.

## CONTEXTO + REGRAS (cole sempre)

Projeto: /home/kakuiaorus/Documents/clientes/Farmacia-de-maniupalcao.
Loja online e painel admin para farmácias de manipulação: React 19, Vite 6, Tailwind 4 e
HeroUI v3.2.8 no front; funções Node em `api/`; Postgres (Neon) ou store em memória quando
não há `DATABASE_URL`.

**A base é white-label: o mesmo código atende várias farmácias.**
- Cada cliente é uma pasta em `clients/<slug>/`: `brand.js` (marca e textos), `seed.js` (catálogo)
  e `public/` (imagens). Hoje existem `colatto`, `pharmaflora` e `demo`.
- O cliente ativo vem da variável `CLIENT=<slug>`.
- Dados da marca no código:
  - no front: `import { brand, brandHelpers } from '<relativo>/config/brand.js'` (arquivo `src/config/brand.js`);
  - no servidor: `import { brand, brandHelpers } from '<relativo>/config/brand.js'` (arquivo `server/config/brand.js`).
- Campos úteis:
  - identidade: `brand.name`, `brand.shortName`;
  - endereço: `brand.address.{city,uf,street,number,district,cep}`;
  - contato: `brand.whatsapp`, `brand.phones[]`;
  - horários e responsável: `brand.hours.{full,short,schema}`, `brand.pharmacist.{name,crf}`;
  - textos: `brand.copy.{metaTitle,metaDescription,kicker,heroIntro,footerBlurb,about,heroTitle,welcomeCoupon,localCoupon}`;
  - cores: `brand.colors`.
- Helpers: `brandHelpers.whatsappLink(msg)`, `brandHelpers.whatsappDisplay`, `brandHelpers.cityUf`,
  `brandHelpers.cityUfDash`, `brandHelpers.streetLine`, `brandHelpers.fullAddress`,
  `brandHelpers.phonePlaceholder`.
- Plantão: o admin cadastra os dias na aba "Plantão" (`api/admin/duty.js`,
  `server/services/dutyShifts.js`). A loja recebe `settings.duty = { today, active_now, next }`, e o
  aviso é montado por `src/utils/duty.js`.
- Design: os tokens de cor ficam em `src/styles/heroui.css` (HeroUI) e `src/styles/variables.css` (aliases).
  As cores da marca chegam como `--brand-*`. Para texto na cor de destaque use `var(--accent-electric-text)`.
- Guia de clientes: `docs/NOVO-CLIENTE.md`.

**Regras**
1. NUNCA escreva no código nome, telefone, endereço, cidade, CNPJ ou domínio de farmácia.
   Use sempre `brand`/`brandHelpers`. O código é de TODAS as farmácias.
2. Mexa só nos arquivos que a tarefa lista. Se precisar de outro, pare e explique por quê.
3. Não mude o comportamento além do pedido. Não reformate arquivos inteiros. Não adicione dependências.
4. HeroUI v3 NÃO é o NextUI/v2. Antes de usar um componente, leia a tipagem em
   `node_modules/@heroui/react/dist/components/<nome>/*.d.ts` e veja um uso existente com
   `grep -rn "from '@heroui/react'" src`. Em v3, `TextField` usa `onChange(value)` (string, não evento).
5. Acessibilidade: todo campo precisa de rótulo; nada de fonte menor que 12px; contraste AA.
6. Não faça commit, push, `git stash`, `git reset` nem `git checkout`.
7. Antes de qualquer comando de Node:
   `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; cd /home/kakuiaorus/Documents/clientes/Farmacia-de-maniupalcao`

**Verificação obrigatória ao terminar (cole a saída no relatório):**
```bash
npm test 2>&1 | grep -E "^# (pass|fail)|^not ok"
for c in colatto pharmaflora demo; do CLIENT=$c npx vite build 2>&1 | grep -E "error|built in" | sed "s/^/$c: /"; done
```
Todos os testes devem passar, e os 3 builds devem terminar com `built in`.

**Relatório final:** arquivos alterados (com linhas), o que mudou, o que ficou de fora e por quê,
e a saída da verificação.

=====================================================================

## TAREFA P0-1: depoimentos por cliente (não mostrar avaliação falsa)
**Arquivos:** `src/pages/HomePage.jsx`, `clients/colatto/brand.js`, `clients/pharmaflora/brand.js`, `clients/demo/brand.js`.

**Problema:** a lista `REVIEWS` em `HomePage.jsx` está fixa no código, com nomes como
"Camila R. — Paracatu/MG". Por isso aparece IGUAL no site de todas as farmácias, como se fossem
avaliações reais delas.

**Fazer:**
- Mover os depoimentos para `brand.copy.testimonials = [{ text, author }]` em cada cliente.
  - Colatto: mantenha os 3 atuais (o autor de Marina vira `Marina A. — Unaí/MG`).
  - Pharma Flora: `[]`.
  - Demo: os mesmos 3, com cidades fictícias.
- Na home, a seção "Prova social" só aparece se `brand.copy.testimonials?.length`.
- Faça o mesmo com o título "Quem confia na …": a seção some inteira quando não há depoimentos.

## TAREFA P0-2: textos de gênero e de SEO
**Arquivos:** `src/pages/HomePage.jsx` (só a lista do hero, ~linha 340) e `src/utils/seo.js`.
- "Farmacêutica responsável" no hero está fixo no feminino. Use um texto neutro: "Responsável técnico(a) farmacêutico(a)".
- Em `seo.js`, o título padrão (~linha 25) está fixo em "Fórmulas manipuladas e dermocosméticos".
  Use `brand.copy.metaTitle` como padrão e `brand.copy.metaDescription` como descrição padrão.
- Não mexa na lista de depoimentos (é da tarefa P0-1). Se as duas tarefas forem rodar juntas, rode esta DEPOIS da P0-1.

## TAREFA P1-1: prefixo interno `colatto_` / `colatto:` neutro
**Arquivos:** os que o grep abaixo listar dentro de `src/` (cerca de 25 ocorrências).
`grep -rn "colatto_\|colatto:" src --include=*.js --include=*.jsx`
- Chaves de localStorage (`colatto_theme`, `colatto_cart`, `colatto_checkout_draft_v1`, …) e eventos
  (`colatto:cartchange`, `colatto:themechange`, …) viram prefixo neutro: `store_` e `store:`.
- **Migração obrigatória:** crie `src/utils/storageKeys.js` com uma função `migrateLegacyKeys()`. Ela copia
  cada chave antiga `colatto_*` para a nova (só se a nova não existir) e apaga a antiga. Chame uma vez em
  `src/main.jsx` antes de renderizar, para o cliente da Colatto não perder o carrinho nem o tema.
- NÃO mexa nas classes CSS `colatto-*` (ficam para outra tarefa).
- Rode `grep -rn "colatto_\|colatto:" src` no fim: só pode sobrar o mapa de migração.

## TAREFA P1-2: formulários e tabelas do admin em HeroUI (parte 1: Produtos e Cupons)
**Arquivo:** `src/admin/AdminApp.jsx` (só as seções das abas `products` e `marketing`).
- Troque os `<input className="admin-input">` dessas abas por `TextField` + `Label` + `Input` do HeroUI
  (siga o helper `CkTextField` de `src/pages/CheckoutPage.jsx` como modelo) e os `<select>` por `Select`
  do HeroUI (siga `src/pages/CategoryPage.jsx`).
- Os formulários usam `new FormData(e.target)`: mantenha o `name` em cada campo para continuar funcionando.
- As tabelas dessas abas ganham estado vazio ("Nenhum item cadastrado.") quando a lista estiver vazia.
- Não mexa nas outras abas. (Parte 2, numa sessão separada: abas `orders`, `shipping` e `prescriptions`.)

## TAREFA P1-3: estilos inline do checkout viram classes
**Arquivos:** `src/pages/CheckoutPage.jsx` e `src/styles/checkout.css`.
- O arquivo tem cerca de 95 `style={{ … }}`. Mova os repetidos e os de layout (display, gap, grid, margin,
  padding, font-size) para classes em `checkout.css`, com nome `ck-*`.
- Deixe inline só o que é dinâmico (depende de variável/estado).
- O visual não pode mudar: compare antes e depois com `CLIENT=colatto npx vite --port 5230`,
  em /checkout com 1 item na sacola, a 375px e a 1280px.

## TAREFA P1-4: estilos inline das telas de carregamento
**Arquivos:** `src/components/PageLoaders.jsx` e `src/styles/base.css`.
Mesma ideia da P1-3 (cerca de 81 `style={{}}`), com classes `ld-*`. Use só variáveis CSS existentes, sem hex fixo.

## TAREFA P2-1: breakpoints padronizados
**Arquivos:** `src/styles/*.css` (sem JSX).
- Hoje há mais de 15 larguras diferentes em `@media` (600, 639, 640, 768, 900, 959, 960, 980, 1120…).
- Padronize para 5: 480, 640, 768, 1024, 1280. Arredonde cada uma para a mais próxima e mantenha
  `min-width`/`max-width` como estão. Liste no relatório cada troca (arquivo:linha, de → para).
- Exceção: não mude `1120px` (correção recente do header).
- Teste visual obrigatório em 375, 768, 1024 e 1280px: home, catálogo, produto, checkout e admin.

## TAREFA P2-2: imagens sem dimensão
**Arquivos:** os que o grep listar.
`grep -rn "<img" src --include=*.jsx | grep -v "width="`
Toda `<img>` precisa de `width`, `height`, `alt` descritivo e `loading="lazy"`, exceto a imagem
principal acima da dobra.

=====================================================================

## Não é tarefa do Haiku (pendências com o cliente)
**Pharma Flora**, pedir:
- CNPJ, razão social e farmacêutico(a) com CRF;
- domínio do site;
- logo e cores;
- a lista REAL de produtos, com preços.

Depois atualize `clients/pharmaflora/` com o `docs/PROMPT-HAIKU-NOVO-CLIENTE.md`.

**Colatto**, confirmar:
- se o fixo (38) 3676-1498 ainda é usado (hoje aparece como 2º telefone);
- o nome e o CRF da farmacêutica responsável.

**Publicação de cada cliente:** siga `docs/NOVO-CLIENTE.md`. Antes do 1º deploy, rode a migração nova
(`012_duty_shifts.sql`, do plantão) com `npm run db:migrate`.
