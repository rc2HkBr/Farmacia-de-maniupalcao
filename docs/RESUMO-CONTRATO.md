# Resumo do escopo — Farmácia Colatto (loja online e gestão)

Documento de escopo para anexar ao contrato. Descreve o que é entregue no app
da Farmácia Colatto (Unaí-MG): vitrine, fluxos de compra, receita e orçamento,
painel administrativo e integrações. Campos entre colchetes `[ ]` precisam ser
preenchidos com os valores combinados antes da assinatura.

## 1. Partes e objeto

- **Cliente:** Farmácia Colatto (Floriano Antonio Ratkiewicz Ltda – ME), CNPJ 15.515.874/0001-59.
- **Contratada:** [nome / razão social / CNPJ da contratada].
- **Objeto:** desenvolvimento, configuração, publicação e manutenção de uma plataforma web
  para venda de fórmulas magistrais e produtos de farmácia, com envio de receitas para
  orçamento, pagamento online e painel de gestão para a equipe.

## 2. Telas e funcionalidades da vitrine (público)

| Tela | Endereço | O que faz |
|---|---|---|
| Página inicial | `/` | Vitrine com destaques, atalhos de categoria, vantagens, avaliações, FAQ e chamadas para receita e WhatsApp |
| Catálogo | `/catalogo` | Lista de produtos com filtros por apresentação, embalagem, modalidade (pronta entrega em Unaí), busca tolerante a acentos e ordenação |
| Categoria | `/categoria/:slug` | Listagem por departamento (suplementos, dermocosméticos, vitaminas, protocolos, florais/homeopatia, sono e ansiedade, queda capilar, emagrecimento, saúde esportiva, infantil, higiene bucal etc.) |
| Produto | `/produto/:slug` | Ficha com fotos, descrição, prazo de manipulação, estoque, cálculo de frete por CEP, visualização 3D da embalagem e vídeo |
| Sacola | (modal em todas as telas) | Carrinho lateral com total, cupom e atalho para o checkout |
| Checkout | `/checkout` | Pedido em 3 passos: dados, entrega/retirada e pagamento |
| Rastreamento | `/rastrear` | Acompanhamento do pedido pelo número |
| Enviar receita | `/enviar-receita` | Upload de até 3 arquivos (JPG, PNG, WebP ou PDF), consentimento LGPD e protocolo `RX-XXXXXXXX` |
| Acompanhar receita | `/receita` | Linha do tempo, orçamento e link de pagamento da receita |
| Perfil / conta | `/perfil` | Cadastro e login do cliente, histórico de pedidos e preferência de tema |
| Plantão 24h | `/plantao` | Datas e horários de plantão da farmácia |
| Sobre nós | `/sobre` | História, equipe, premiação e vídeos institucionais |
| Fale conosco | `/contato` | WhatsApp, telefones, e-mail, endereço com mapa e horário de funcionamento |
| Trocas e devoluções | `/trocas` | Formulário de solicitação de troca ou devolução |
| Política de trocas | `/politica-de-trocas` | Regras de troca e devolução |
| Privacidade (LGPD) | `/privacidade` | Política de privacidade e solicitações de titulares de dados |
| Termos de uso | `/termos` | Termos de uso do site |
| Página não encontrada | qualquer outro endereço | Mensagem de erro com retorno à vitrine |

Recursos transversais da vitrine:

- Layout responsivo (celular e computador), modo claro e escuro, instalável como aplicativo (PWA) com página offline.
- Botões de WhatsApp em pontos estratégicos e widget de atendimento flutuante.
- SEO: metadados por página, mapa do site (`sitemap.xml`) e pré-visualização ao compartilhar produtos em WhatsApp, Facebook e outras redes.
- Rodapé com links institucionais, horário, endereço e contatos.

## 3. Fluxos de compra e pagamento

- **Formas de pagamento:** Pix, cartão de crédito e boleto (Mercado Pago), dinheiro na retirada e pedido via WhatsApp.
- **Entrega:** retirada na farmácia em Unaí, entrega local por bairro/CEP e envio nacional com cálculo de frete por CEP.
- **Cupons e promoções:** cupons de desconto e desconto de 10% em cada grupo de 3 fórmulas distintas do protocolo.
- **Estoque:** controle de estoque por produto, com devolução automática ao cancelar pedido e expiração automática de pedidos não pagos.
- **Notificações:** confirmação e atualização de status por e-mail (Resend).

## 4. Receita e orçamento

1. Cliente envia a foto ou PDF da receita e aceita o consentimento LGPD.
2. A equipe farmacêutica confere a receita; receitas controladas são sinalizadas para conferência da prescrição.
3. A farmacêutica monta o orçamento (ativo, excipiente, cápsula, custo, margem e preço) e informa o prazo.
4. Cliente acompanha em `/receita` e recebe o link de pagamento online.
5. Os arquivos de receita são armazenados de forma restrita; o CPF é guardado criptografado.

## 5. Painel administrativo (`/admin`)

Acesso protegido por login com senha (hash scrypt), autenticação em dois fatores (TOTP),
cookie seguro e trilha de auditoria de ações.

| Aba | Função |
|---|---|
| Dashboard | Vendas, margem, alertas de estoque e insumos |
| Receitas & Orçamentos | Fila de receitas, visualização dos arquivos, montagem de orçamento e envio ao cliente |
| Pedidos & Logística | Central de pedidos com fila por etapa (conferência, manipulação, qualidade, entrega) |
| Produtos & Estoque | Cadastro, preço, estoque e fotos de produtos |
| Importação CSV / Sync | Importação em massa de produtos e sincronização com fornecedor |
| Nota Fiscal (NF-e) | Emissão de NF-e por provedor fiscal (opcional, conforme configuração) |
| Integrações | Chaves e conexões de serviços (pagamento, e-mail, armazenamento, marketplace) |
| PDV (Caixa) | Venda balcão com regras de venda da farmácia |
| Curva ABC & Margem | Classificação de produtos por faturamento e análise de margem |
| Bairros & Frete | Áreas de entrega e regras de frete |
| Plantão | Cadastro de escalas de plantão |
| Cupons, Q&A & Trocas | Cupons, perguntas e respostas dos clientes e solicitações de troca |
| Auditoria & Webhooks | Registro de ações e eventos recebidos dos serviços integrados |
| Ajuda & Glossário | Guia passo a passo de cada aba e glossário de termos |

Além das abas, o painel conta com gestão de fotos de produtos em lote e painel de conferência de NF-e.

## 6. Integrações

- **Mercado Pago:** Pix, cartão, boleto e notificações de pagamento (webhook).
- **Resend:** envio de e-mails transacionais.
- **Vercel Blob:** armazenamento de arquivos de receita e imagens.
- **Mercado Livre:** conexão OAuth com a conta de vendas do cliente. [confirmar se entra no escopo]
- **Provedor fiscal (Focus NFe):** emissão de NF-e, opcional.
- **WhatsApp:** links de atendimento e pedido.
- **ViaCEP:** preenchimento de endereço pelo CEP.

## 7. Segurança, privacidade e conformidade

- Conformidade com a LGPD: consentimento na receita, página de privacidade e canal para solicitações do titular.
- CPF criptografado; receitas acessíveis apenas pela equipe autorizada.
- Cabeçalhos de segurança (Content-Security-Policy, HSTS, proteção contra clickjacking).
- Autenticação do painel com 2FA e trilha de auditoria.
- Limite de tentativas (rate limit) em rotas sensíveis.

## 8. Hospedagem e operação

- Publicação na Vercel com domínio [domínio combinado] e certificado HTTPS.
- Tarefa automática a cada 10 minutos para expirar pedidos não pagos.
- Variáveis de ambiente (chaves de pagamento, e-mail e armazenamento) configuradas pela contratada e
  mantidas pelo cliente nas contas de cada serviço.
- Implantação de cliente é isolada (um cliente por deploy).

## 9. Entregas

- [ ] Layout da vitrine e páginas listadas na seção 2
- [ ] Catálogo inicial com 14 fórmulas e produtos cadastrados, com fotos e vídeos
- [ ] Checkout com Pix, cartão e boleto em produção
- [ ] Fluxo de receita e orçamento
- [ ] Painel administrativo com as abas da seção 5
- [ ] Integrações da seção 6 configuradas em produção
- [ ] Treinamento da equipe: [número de horas / data]
- [ ] Ajuda dentro do painel (guia por aba e glossário)

## 10. Fora do escopo

Itens não incluídos salvo acordo por escrito: [ex.: aplicativo nativo para lojas, ERP
contábil completo, emissão de NF-e fora do provedor contratado, marketing pago, cadastro
de produtos além do catálogo inicial, conteúdo editorial de blog].

## 11. Prazos, valores e suporte

- **Início:** [data]. **Publicação:** [data].
- **Valor:** [valor total] — [forma e cronograma de pagamento].
- **Suporte:** 3 (três) meses gratuitos a partir da publicação, para manter a plataforma rodando e cumprir o
  combinado no atendimento inicial (correções e suporte por WhatsApp/e-mail em horário comercial, sem novas
  funcionalidades). Após esse período, manutenção a combinar por escrito.
- **Serviços novos:** ficam fora do escopo e são cobrados por hora de desenvolvimento, mediante negociação com a Rc2.
- **Garantia de correção de defeitos:** [prazo, ex.: 90 dias após a publicação].
- **Propriedade:** o código-fonte e a identidade visual da marca pertencem ao cliente após o
  pagamento integral; serviços de terceiros (Mercado Pago, Vercel, Resend etc.) são contratados
  pelo cliente em seu nome.

## 12. Responsabilidades do cliente

- Fornecer dados cadastrais, catálogo, fotos, textos e credenciais dos serviços em tempo hábil.
- Garantir a regularidade das informações sobre medicamentos, receitas e manipulação, sob
  responsabilidade da farmacêutica responsável.
- Validar o NCM e a configuração fiscal com o contador antes da primeira emissão de NF-e em produção.
- Manter as contas de pagamento, e-mail e hospedagem ativas.
