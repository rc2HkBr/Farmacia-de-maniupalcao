# Checklist para amanhã: cadastro de produtos e fluxo da farmacêutica

Ambiente: **local** (http://127.0.0.1:5242/admin). Não cadastrar nada em produção até a semana de testes.

## Situação atual (somente leitura, produção)

- Produtos: 14, todos ativos. Fotos ainda não estão no Vercel Blob (0 de 14).
- Categorias: 8.
- Equipe: apenas o dono. Farmacêutica ainda não cadastrada.
- Receitas: 0. Pedidos: 0.

## Parte 1: cadastro de produto (manhã)

1. Abrir **Produtos & Estoque** e conferir a lista atual.
2. Para cada produto:
   - Nome, SKU único, categoria, **área da loja** (Farmácia, Drogaria, Manipulação ou Homeopatia).
   - Modalidade: Pronta Entrega Unaí ou Dropshipping.
   - Embalagem, apresentação, estoque, custo e preço de venda.
   - Descrição, ativos, forma farmacêutica, posologia, contraindicações.
   - Se exige receita (marcar para qualquer item controlado).
3. Fotos: nomear o arquivo como `SKU_vista.webp` (`frente`, `costas`, `detalhe`) e usar **Fotos em lote por SKU**. Arquivos sem vista viram "frente".
4. **Vitrine de destaques:** marcar os produtos que aparecem em "Mais vendidos" e ordenar com as setas.
5. Conferir na loja local: cada área abre o catálogo certo; o produto aparece com foto e preço.
6. Conferir o botão Ativar/Desativar e a troca de área direto na tabela.

## Parte 2: fluxo da farmacêutica (tarde)

Status de uma receita, na ordem:

1. **Recebida**: cliente envia a foto pelo site ou WhatsApp.
2. **Em análise**: farmacêutica confere a receita e as informações do cliente.
3. **Orçamento enviado**: valor enviado ao cliente pelo WhatsApp.
4. **Aprovada**: cliente aceita e paga pelo Mercado Pago.
5. **Em manipulação**: fórmula em preparo.
6. **Pronta**: pronta para retirada ou entrega.
7. **Entregue**: finalizada.

Passos a fazer na sessão:

- Criar o acesso da farmacêutica (nome, e-mail, CRF) em **Equipe & Acessos**, com o papel "Farmacêutico". Dados que faltam: nome, e-mail e CRF.
- Logar com esse acesso e conferir que ela só vê **Receitas** e **Pedidos**.
- Enviar uma receita de teste pelo site e percorrer os 7 status.
- Conferir o histórico de cada status (quem mudou, quando).

## Pendências que dependem de outras pessoas

- Logo oficial (potinho com a letra C): arquivo ou contato do Júnior.
- Formação da farmacêutica (bioquímica, manipulação, homeopatia, ervas, cosmetologia): confirmar nome e títulos antes de publicar.
- Data de lançamento, depois das férias.
- Vercel Pro: confirmar se a cobrança começa na assinatura ou na publicação.
