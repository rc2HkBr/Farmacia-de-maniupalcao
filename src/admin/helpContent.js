/**
 * Conteúdo da Ajuda do painel admin: um guia por aba e um glossário.
 * Mantenha uma entrada por aba. O teste etapa35 falha se uma aba ficar sem guia.
 */

import { brand, brandHelpers } from '../config/brand.js';

export const HELP_SECTIONS = {
  dashboard: {
    title: 'Dashboard (Visão Geral)',
    what: 'Resumo do dia: vendas, ticket médio, margem estimada, fila de receitas, bancada e insumos.',
    how: [
      'Os cards mostram vendas de hoje, do mês, ticket médio e margem bruta estimada.',
      'Em "Alertas Operacionais & Bancada" aparecem receitas aguardando orçamento, pedidos em manipulação e insumos abaixo do estoque mínimo.',
      'Os números são calculados sobre os pedidos aprovados. Pedidos cancelados não entram.',
    ],
    tips: ['Se um número parecer errado, confira primeiro as abas Pedidos e Receitas.'],
  },
  prescriptions: {
    title: 'Receitas',
    what: 'Fila de receitas enviadas pelos clientes em /enviar-receita, com análise farmacêutica, orçamento linha a linha e link de pagamento.',
    how: [
      'Clique em uma receita da fila para visualizar os anexos (cada visualização é registrada na auditoria).',
      'Verifique se há aviso de medicamento controlado / antimicrobiano (Portaria 344/98) — exija a via original ou ICP-Brasil antes da liberação.',
      'Monte os itens informando ativo/dose, excipiente, cápsula, custo e margem (bps) para calcular o preço em centavos.',
      'Clique em "Aprovar orçamento e gerar link" para liberar o pagamento online e enviar o resumo pelo WhatsApp.',
    ],
    tips: ['Nada é cobrado do cliente antes de o orçamento ser aprovado por ele no link ou balcão.'],
  },
  orders: {
    title: 'Pedidos & Bancada Magistral',
    what: 'Acompanhe os pedidos da entrada até a manipulação e imprima a Ficha de Pesagem.',
    how: [
      'Use os botões de etapa para filtrar entre na fila, em produção e cancelados.',
      'Use "Imprimir Ficha de Pesagem" para gerar a Ordem de Manipulação com espaços de lote e validade dos insumos.',
      'Quando o pedido estiver pronto, ele passa para a aba Logística & Entregas.',
    ],
    tips: ['O sistema confere a versão do pedido antes de salvar. Se aparecer "conflito de versão", recarregue a lista.'],
  },
  logistics: {
    title: 'Logística & Entregas',
    what: 'Acompanhe os pedidos prontos para despacho, em rota e entregues. Aqui também fica o Romaneio de Motoboy.',
    how: [
      'Use os botões de etapa para filtrar entre prontos para despacho, em entrega e concluídos.',
      `Em ${brandHelpers.cityUfDash}, use "Imprimir Romaneio" para o motoboy e "Confirmar pagamento presencial" quando o recebimento for na entrega ou retirada.`,
    ],
    tips: ['Pedido pago aguardando despacho aparece primeiro na lista. Confira o endereço antes de sair com a rota.'],
  },
  products: {
    title: 'Produtos, Fórmulas & Insumos',
    what: 'Cadastro de fórmulas padronizadas, apresentações, estoque e controle de matérias-primas/embalagens.',
    how: [
      '"Novo produto" cria um item com SKU, embalagem, apresentação, estoque, custo e preço.',
      'Em "Fotos em lote por SKU", envie as fotos nomeadas pelo SKU (ex.: CS-CAM-BOX-TER-P_frente.webp). Sem a vista no nome, a foto vira "frente".',
      '"Matérias-Primas, Excipientes & Embalagens" controla lote, validade, fator de equivalência e estoque mínimo em g/mg/ml/un.',
      'Na aba Produtos, filtre por categoria ou busque por nome, modelo, SKU ou forma. Cada produto mostra a foto, o estoque e o menor preço.',
      'Modelo é o nome comercial que o cliente reconhece (ex.: "Metabolismo Ativo 60"). SKU é o código de estoque. Os dois têm funções diferentes, veja o glossário.',
    ],
    tips: [
      'O SKU precisa ser único (ex.: FC-VITD3-60). Fotos em lote usam o SKU no nome do arquivo: FC-VITD3-60_frente.webp.',
    ],
  },
  import: {
    title: 'Importação CSV / Sync',
    what: 'Cadastro e atualização em lote de fórmulas e insumos a partir de planilhas.',
    how: [
      'Cole o CSV no campo ou use o exemplo. Colunas obrigatórias: sku, produto, cor, tamanho, estoque e preco_centavos.',
      'Clique em "Pré-visualizar Erros" para validar todas as linhas antes de gravar no banco.',
      'Se a prévia estiver certa, confirme a importação.',
    ],
    tips: ['Valores em centavos: R$ 69,90 = 6990. Não use vírgula nem ponto no preço.'],
  },
  fiscal: {
    title: 'Nota Fiscal (NF-e)',
    what: 'Emissão opcional de NF-e pela Focus NFe. Fica desligada até você ativar.',
    how: [
      `Preencha razão social (${brand.legalName}), CNPJ (${brand.cnpj}), inscrição estadual, UF (${brand.address.uf}) e série.`,
      'Comece no ambiente de homologação (testes). A nota de homologação não tem valor fiscal.',
      'Marque "Ativar emissão" e salve. Na lista de pedidos pagos, clique em "Conferir" antes de emitir.',
    ],
    tips: ['Só passe para produção depois de testar em homologação e de o contador conferir NCM e tributação magistral.'],
  },
  integrations: {
    title: 'Integrações',
    what: 'Conexões com serviços externos e cofre criptografado de segredos.',
    how: [
      'Cole as credenciais da integração e salve. Segredos são gravados criptografados no servidor.',
      'Depois de salvas, as chaves secretas mostram apenas os últimos 4 caracteres.',
    ],
    tips: ['A URL de redirecionamento precisa ser idêntica à cadastrada no aplicativo externo.'],
  },
  staff: {
    title: 'Equipe & Acessos',
    what: 'Cria o login de farmacêuticos que conferem as receitas. Só o dono vê esta aba.',
    how: [
      'Preencha nome, e-mail de acesso e CRF e clique em Criar acesso.',
      'Copie a senha provisória mostrada na hora e envie ao farmacêutico. Ela aparece uma única vez.',
      'Peça ao farmacêutico para ativar o 2FA no primeiro acesso. A troca de senha ainda é manual (o dono redefine a senha).',
    ],
    tips: [
      'Farmacêutico vê só Receitas e Pedidos. Para tirar o acesso, use Desativar: as sessões dele são encerradas na hora.',
    ],
  },
  pdv: {
    title: 'PDV (Balcão da Farmácia)',
    what: 'Frente de caixa integrada ao Postgres com leitor de código de barras, busca de fórmulas e orçamentos RX.',
    how: [
      'Abra o caixa informando o fundo de troco. Sem caixa aberto, não há venda.',
      'Bipe o EAN, digite o SKU/nome da fórmula ou o protocolo aprovado (RX-XXXXXXXX) e pressione Enter.',
      'Atalhos: F2 buscar, F4 remover o último item, F8 desconto, F10 finalizar.',
      'Sangria retira dinheiro do caixa e suprimento coloca — ambos exigem motivo.',
    ],
    tips: ['Fechar o caixa compara o valor esperado com o contado e apura a diferença (quebra).'],
  },
  abc: {
    title: 'Curva ABC & Margem',
    what: 'Ranking de fórmulas/produtos por faturamento e calculadora de preço e margem.',
    how: [
      'A Curva ABC separa os itens em A (até 80% do faturamento), B (até 95%) e C (o restante).',
      'Use a Curva A para priorizar compra de ativos e embalagens.',
      'A calculadora sugere o preço de venda em centavos a partir do custo e da margem desejada.',
    ],
    tips: ['Use a margem desejada junto ao fator de equivalência dos ativos antes de fechar tabelas de preço.'],
  },
  shipping: {
    title: `Bairros ${brand.address.city}, RT & Frete`,
    what: `Dados do Responsável Técnico (CRF-MG), horários, aviso ANVISA e taxas de motoboy por bairro de ${brand.address.city}.`,
    how: [
      'Preencha Nome Completo e CRF-MG do Responsável Técnico — exibidos no rodapé e documentos (ANVISA RDC 67/2007).',
      `Ajuste as taxas de motoboy por bairro de ${brandHelpers.cityUfDash} e salve na própria linha.`,
    ],
    tips: ['Taxa em centavos: R$ 7,00 = 700.'],
  },
  duty: {
    title: 'Plantão',
    what: 'Escala dos dias de plantão. No dia cadastrado, o site mostra o aviso sozinho e o remove no dia seguinte.',
    how: [
      'Escolha a data, o horário de início e de término do plantão e, se quiser, uma observação curta.',
      'Salve. Para trocar o horário de um dia, salve de novo com a mesma data: ele atualiza a linha.',
      'Para cancelar um plantão, use "Remover" na lista. O aviso sai do site na hora.',
    ],
    tips: ['Os horários seguem o fuso de Brasília. O aviso aparece na faixa do topo, na home e no rodapé.'],
  },
  marketing: {
    title: 'Cupons, Q&A & Trocas',
    what: 'Cupons de desconto, dúvidas enviadas para o farmacêutico e solicitações de troca/avaria.',
    how: [
      'Crie cupons com código, tipo de desconto, valor e pedido mínimo (ex.: 1500 = 15% ou R$ 15,00).',
      'Em Q&A, responda dúvidas sobre fórmulas e posologia; a resposta aparece na página do produto.',
      'Trocas e ocorrências (avaria, lacre violado, erro de manipulação) mostram fotos enviadas e status.',
    ],
    tips: ['Cupom com código duplicado é recusado automaticamente.'],
  },
  audit: {
    title: 'Auditoria & Webhooks',
    what: 'Trilha de auditoria completa: visualização/aprovação de receitas, pedidos, caixa, webhooks e e-mails.',
    how: [
      'Audit logs registram quem visualizou ou editou cada receita, alterou estoque ou fechou o caixa.',
      'Webhooks mostram as notificações do Mercado Pago com validação de assinatura HMAC.',
    ],
    tips: ['Toda visualização e edição de receita médica no painel gera registro automático na auditoria (LGPD).'],
  },
  tutorial: {
    title: 'Tutorial: como usar o sistema no dia a dia',
    what: 'Passo a passo para quem cuida da loja: entrar, cadastrar produtos com foto, controlar o estoque e atender pedidos.',
    how: [
      '1. Entrar: use o e-mail e a senha que você recebeu. Depois ative o 2FA no botão "Ativar 2FA agora" (o aplicativo de autenticação no celular gera o código).',
      '2. Cadastrar um produto: em "Produtos & Estoque", preencha nome, SKU (código único, ex.: FC-VITD3-60), embalagem, apresentação, estoque, custo e preço, e clique em "Cadastrar Produto".',
      '3. Colocar a foto: em "Fotos em lote por SKU", nomeie cada arquivo com o SKU e a vista (ex.: FC-VITD3-60_frente.webp) e envie. A foto aparece na vitrine do produto.',
      '4. Controlar o estoque: a coluna "Estoque" mostra a quantidade de cada produto. Ao vender, o estoque baixa sozinho. Quando estiver baixo, o Dashboard mostra um alerta.',
      '5. Atender pedidos: em "Pedidos" você vê os pagamentos aprovados e muda a etapa de cada pedido. Quando o pagamento for aprovado, use o botão para enviar a confirmação pelo WhatsApp.',
      '6. Receitas: em "Receitas", a farmacêutica confere a receita e monta o orçamento. Você acompanha o status de cada uma na fila.',
      '7. Equipe: em "Equipe & Acessos", crie um acesso para cada funcionário, escolhendo o papel (farmacêutico, vendedor, gerente ou mantenedor). Desative quando alguém sair.',
      '8. Conferir o dia: o Dashboard mostra vendas de hoje, quanto entrou e o que ainda está a receber.',
    ],
    tips: [
      'Sempre confira o SKU antes de salvar: ele não pode se repetir.',
      'Em caso de dúvida, peça ajuda a quem instalou o sistema antes de mexer em preço ou estoque em lote.',
    ],
  },
  ajuda: {
    title: 'Ajuda & Glossário',
    what: 'Manual rápido de cada aba do painel e glossário magistral/fiscal.',
    how: [
      'Use a busca no topo para filtrar guias e termos por palavra-chave (ex.: ANVISA, SKU, sangria, NF-e).',
      'Consulte "Guias por aba" para o passo a passo de cada módulo.',
    ],
    tips: ['Em caso de dúvida operacional, consulte primeiro o glossário abaixo.'],
  },
};

export const GLOSSARY = [
  { term: 'RT / CRF-MG', def: 'Farmacêutico Responsável Técnico e registro no Conselho Regional de Farmácia de Minas Gerais (exigência ANVISA RDC 67/2007).' },
  { term: 'Protocolo RX', def: 'Código único (RX-XXXXXXXX) gerado ao enviar uma receita médica para orçamento e acompanhamento.' },
  { term: 'Portaria 344/98', def: 'Norma da ANVISA para medicamentos sujeitos a controle especial; exige retenção da receita física original ou ICP-Brasil.' },
  { term: 'Fator de Equivalência', def: 'Multiplicador usado para ajustar a pesagem de um ativo conforme sal/hidratação/teor do lote.' },
  { term: 'Ficha de Pesagem', def: 'Ordem de manipulação impressa com fórmulas, excipiente, lote de insumos, validade e conferência.' },
  { term: 'SKU', def: 'Código de controle de estoque (Stock Keeping Unit). Identifica uma variação exata do produto, com cor, tamanho e apresentação (ex.: FC-VITD3-60). Serve para dar baixa no estoque, organizar mercadorias e separar pedidos. Cada variação tem o seu, e não pode se repetir.' },
  { term: 'Modelo', def: 'Nome comercial do produto que o cliente reconhece e pesquisa (ex.: "Metabolismo Ativo 60"). Um mesmo modelo pode ter vários SKUs, um por apresentação ou variação. Não serve para controlar estoque.' },
  { term: 'SKU ou modelo?', def: 'Regra prática: o cliente procura pelo modelo; o estoque, a venda no caixa e a nota fiscal usam o SKU. Nunca use o SKU como nome na vitrine.' },
  { term: 'Categoria', def: 'Grupo que organiza a vitrine e o catálogo (ex.: Emagrecimento & Metabolismo). Um produto pertence a uma categoria só.' },
  { term: 'EAN', def: 'Código de barras (EAN-13) impresso no rótulo ou embalagem para leitura rápida no PDV.' },
  { term: 'NCM', def: 'Classificação fiscal de 8 dígitos da mercadoria, obrigatória na emissão de NF-e.' },
  { term: 'CFOP', def: 'Código da operação fiscal (ex.: 5102 venda dentro de MG, 6102 fora do estado).' },
  { term: 'CSOSN / CST', def: 'Situação tributária do ICMS (Simples Nacional ou regime normal).' },
  { term: 'NF-e', def: 'Nota fiscal eletrônica de produto, emitida para vendas de mercadoria.' },
  { term: 'DANFE', def: 'Documento auxiliar em PDF da NF-e para impressão ou envio ao cliente.' },
  { term: 'Homologação', def: 'Ambiente de testes da SEFAZ sem valor fiscal.' },
  { term: 'Focus NFe', def: 'Serviço transmissor de notas fiscais à SEFAZ.' },
  { term: 'Curva ABC', def: 'Ranking de faturamento: A = até 80%, B = até 95%, C = restante.' },
  { term: 'Margem', def: 'Percentual de lucro bruto sobre o preço de venda: (preço - custo) / preço.' },
  { term: 'Estoque mínimo', def: 'Quantidade de alerta para reposição de fórmulas ou insumos.' },
  { term: 'Fundo de troco', def: 'Valor inicial em dinheiro deixado no caixa do PDV na abertura.' },
  { term: 'Sangria', def: 'Retirada de dinheiro do caixa durante o turno, com motivo obrigatório.' },
  { term: 'Suprimento', def: 'Reforço de dinheiro no caixa durante o turno, com motivo obrigatório.' },
  { term: 'Quebra de caixa', def: 'Diferença entre o valor contado e o esperado ao fechar o turno no PDV.' },
  { term: 'Pix', def: 'Pagamento instantâneo confirmado automaticamente via webhook do Mercado Pago.' },
  { term: 'Webhook', def: 'Notificação automática enviada pelo Mercado Pago quando um pagamento muda de status.' },
  { term: '2FA / TOTP', def: 'Autenticação em duas etapas com código temporário de 6 dígitos no login administrativo.' },
  { term: 'Rastreio', def: `Código dos Correios ou status de entrega local por motoboy em ${brandHelpers.cityUfDash}.` },
  { term: 'Versão (pedido)', def: 'Controle otimista que evita sobrescrever alterações simultâneas em pedidos.' },
];
