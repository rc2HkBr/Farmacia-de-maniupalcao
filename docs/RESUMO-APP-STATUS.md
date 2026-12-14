# Farmácia Colatto — resumo do app e status

Data: 09/12/2026. Escopo completo em [RESUMO-CONTRATO.md](RESUMO-CONTRATO.md). Contrato em [CONTRATO-DESENVOLVIMENTO-COLATTO.md](CONTRATO-DESENVOLVIMENTO-COLATTO.md).

## 1. Como o app funciona

- **Vitrine (site público):** catálogo, produto, sacola, checkout em 3 passos, rastreamento, envio de receita, perfil do cliente, plantão, contato e páginas institucionais.
- **Receita manipulada:** o cliente envia a receita e recebe um protocolo `RX-…`. A farmacêutica confere, monta o orçamento e libera o link de pagamento. Depois do pagamento, a manipulação segue as etapas do pedido.
- **Painel administrativo (`/admin`):** login com senha e 2FA, auditoria de ações e abas por assunto.
- **Pagamento:** Pix, cartão e boleto pelo Mercado Pago, com confirmação automática por webhook.

## 2. O que já está pronto

| Área | Situação |
|---|---|
| Vitrine, catálogo, produto, checkout, rastreamento | Pronto e testado no navegador (desktop e celular) |
| Envio de receita e acompanhamento | Pronto. Fluxo de orçamento e link de pagamento testado com receita de teste |
| Perfis de acesso no admin | **Novo:** dono e farmacêutico. O farmacêutico vê só Receitas e Pedidos, e o servidor bloqueia o resto |
| Equipe & Acessos | **Novo:** o dono cria e desativa acessos de farmacêuticos (com CRF) |
| Receita — ações do farmacêutico | **Novo:** iniciar checagem, liberar orçamento, mandar para manipulação, marcar como pronta |
| Vendas e entradas | **Novo:** quanto vendeu, quanto entrou, a receber, últimos 14 dias, forma de pagamento, lista de atendimentos |
| Integrações — Mercado Pago | **Novo:** chaves no painel, URL do webhook para copiar e teste de conexão |
| Ajuda dentro do painel | Pronto para todas as abas |
| Testes automatizados | 144 testes passando; build de produção passando |

Abas escondidas do menu por decisão do dono (código preservado): **Cupons, Q&A & Trocas** e **Curva ABC & Margem**. Para reativar, remover o id da lista `HIDDEN_ADMIN_TAB_IDS` em `src/admin/AdminApp.jsx`.

## 3. O que falta para ir ao ar

1. **Banco de dados em produção:** rodar as migrations, incluindo a `013_farmaceutico_role.sql` (coluna do CRF).
2. **Variáveis de ambiente na Vercel:** chaves do Mercado Pago, e-mail, armazenamento e segredos. Não colocar valores no chat.
3. **Mercado Pago em produção:** testar um pedido de verdade com token de teste (TEST-) e depois trocar para o de produção (APP_USR-). O webhook só funciona com a URL pública.
4. **Git do projeto:** o repositório ativo é `rc2HkBr/farmacia-colatto` (privado), criado agora. Ainda falta o primeiro push.
5. **Configuração de build na Vercel:** instalar com `npm`, não `yarn`, e confirmar a pasta de saída (`dist`), porque hoje está como `public`/`.`.
6. **Domínio** definido no contrato.
7. **Senha e 2FA do dono:** o dono precisa ativar o 2FA. Não existe troca de senha no primeiro acesso do farmacêutico, e a redefinição é manual.

## 4. Pontos de atenção

- Não usar acesso aberto ao admin em produção (a variável `ADMIN_OPEN_ACCESS` só existe para teste local).
- A senha padrão de desenvolvimento só vale fora de produção. Confirmar que `ADMIN_INITIAL_PASSWORD` está definida na Vercel.
- Nenhum pedido ou receita de teste deve ir para produção. Os pedidos criados hoje existem só no servidor local.

## 5. Próximos passos sugeridos

1. Fechar o CNPJ, o signatário e a forma de cobrança do contrato.
2. Configurar o banco e as variáveis na Vercel.
3. Fazer o primeiro deploy de preview e revisar com a farmacêutica.
4. Testar um pedido completo com Pix de teste.
5. Publicar em produção e ativar o 2FA do dono.
