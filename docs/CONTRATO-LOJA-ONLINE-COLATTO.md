# CONTRATO DE DESENVOLVIMENTO E OPERAÇÃO DE LOJA ONLINE

**Minuta para revisão. Campos entre colchetes `[ ]` precisam ser confirmados antes da assinatura.**

---

## PARTES

**CONTRATANTE:** Floriano Antonio Ratkiewicz Ltda – ME, inscrita no CNPJ sob o nº 15.515.874/0001-59,
nome fantasia Farmácia Colatto, com sede em [endereço completo], Unaí/MG, neste ato representada por
[nome completo do sócio/titular signatário], CPF [nº do CPF], doravante **CONTRATANTE**.

**CONTRATADO:** Roberto Campos Carvalho, pessoa física, inscrito no CPF sob o nº 015.961.751-09,
residente em [endereço completo], doravante **CONTRATADO**.

---

## CLÁUSULA 1ª — DO OBJETO

1.1. O CONTRATADO entrega à CONTRATANTE uma loja online para venda de produtos de farmácia e fórmulas
magistrais, com os módulos descritos no **Anexo I**:

a) Vitrine e front-end da loja online (já entregues e em funcionamento em ambiente de teste);
b) Sistema de cadastro de produtos;
c) Controle de estoque;
d) Pedidos online, com pagamento pelo Mercado Pago;
e) Gestão de pedidos de entrega (retirada, motoboy e Correios);
f) Painel do dono para acompanhar pedidos, vendas e entregas;
g) Notificações de novos pedidos por e-mail e no celular;
h) Destaque de produtos com visualização 3D.

1.2. Os itens do Anexo I são o escopo deste contrato. O que não estiver nele será tratado conforme a Cláusula 8ª.

## CLÁUSULA 2ª — DO VALOR

2.1. O valor de desenvolvimento e entrega da loja é de **R$ [valor total]**, conforme cronograma da Cláusula 3ª.
[Confirmar se é o valor do contrato anterior de R$ 4.000,00 ou um novo valor.]

2.2. **Hospedagem:** a hospedagem do backend na plataforma Vercel, incluindo o banco de dados, tem custo mensal de
**US$ 20,00 (vinte dólares americanos) por mês**, cobrados da CONTRATANTE, em nome dela, a partir da publicação
da loja. [Confirmar: forma de cobrança e se o primeiro mês é de cortesia.]

2.3. O custo de hospedagem pode variar conforme o consumo de acesso e de armazenamento, e o CONTRATADO avisará
com antecedência antes de qualquer mudança de plano.

2.4. Taxas do Mercado Pago, dos Correios, do motoboy e de qualquer outro serviço de terceiros são de responsabilidade
da CONTRATANTE.

## CLÁUSULA 3ª — DO CRONOGRAMA E DA ENTREGA

3.1. Front-end da loja: entregue e aprovado em ambiente de teste.
3.2. Entrega da loja completa para testes: em até **4 (quatro) semanas** contadas da assinatura, condicionada à
conclusão dos itens da Cláusula 5ª.
3.3. **Semana de testes:** antes da publicação, as partes fazem 1 (uma) semana de testes, incluindo uma compra real de
**R$ 1,00 (um real)** pelo Mercado Pago, para confirmar que o pagamento é creditado na conta da CONTRATANTE.
3.4. Publicação da loja em produção: após a semana de testes, em data combinada com a CONTRATANTE, considerando o
retorno das férias. [Data de lançamento a definir.]
3.5. Os módulos do Anexo I serão validados pela CONTRATANTE antes da publicação.

## CLÁUSULA 4ª — DAS FUNCIONALIDADES

4.1. **Pagamento:** todo pedido feito no site é pago online pelo Mercado Pago (Pix, cartão ou boleto), na conta
da CONTRATANTE.

4.2. **Confirmação pelo WhatsApp:** depois que o pagamento for aprovado, o painel mostra a opção de enviar a
confirmação do pedido pago ao cliente pelo WhatsApp.

4.3. **Painel do dono:** a CONTRATANTE acompanha pedidos, pagamentos, estoque, entregas e vendas pelo painel.

4.4. **Notificações:** o dono recebe aviso de novo pedido pago por e-mail e no celular. [Definir o canal do celular:
notificação pelo navegador instalado como aplicativo, ou WhatsApp.]

4.5. **Taxas de entrega:** as regras e os valores de entrega (retirada, motoboy, Correios) são configurados pela
CONTRATANTE no painel. O CONTRATADO não define preços de frete.

4.6. **Destaque 3D:** alguns produtos em destaque terão visualização 3D. A CONTRATANTE fornece as imagens ou
arquivos de base, e o CONTRATADO prepara a visualização.

4.7. **Correios e motoboy:** o CONTRATADO integra o envio às opções configuradas. Contratos com os Correios e
serviço de motoboy são de responsabilidade da CONTRATANTE, que fornecerá as credenciais necessárias.

4.8. **Fotos dos produtos:** o CONTRATADO tira as fotos dos produtos da CONTRATANTE e as organiza no cadastro, vinculando
cada imagem ao SKU correspondente, para aparecerem na vitrine e no estoque da loja. [Definir: quantidade de produtos
e de vistas por produto incluídas no valor, e se há custo adicional para produtos excedentes.]

4.9. **Treinamento e tutorial:** o CONTRATADO ensina a equipe da CONTRATANTE a usar o painel administrativo para
cadastro de produtos, fotos, controle de estoque e atendimento de pedidos. O painel também tem, na aba
"Ajuda & Glossário", um tutorial passo a passo de uso do sistema. [Definir: carga horária do treinamento presencial
ou por vídeo.]

4.10. **Controle de estoque:** o estoque é mantido pela própria CONTRATANTE, pelo painel. O CONTRATADO não se
responsabiliza por divergências de estoque causadas por lançamentos manuais ou por inventário físico não atualizado.

## CLÁUSULA 5ª — DAS OBRIGAÇÕES DA CONTRATANTE

5.1. Fornecer catálogo, fotos, textos, preços, estoque inicial e regras de entrega em tempo hábil.
5.2. Manter em seu nome as contas do Mercado Pago, dos Correios, do motoboy, do e-mail e da hospedagem Vercel.
5.3. Garantir a regularidade das informações sobre medicamentos, manipulação e receitas, sob responsabilidade da
farmacêutica responsável técnica.
5.4. Validar com seu contador a configuração fiscal antes de emitir nota fiscal.
5.5. Indicar um responsável para aprovar entregas.

## CLÁUSULA 6ª — DA HOSPEDAGEM E DO BANCO DE DADOS

6.1. A loja fica hospedada na Vercel e usa banco de dados Postgres, incluído na hospedagem da Cláusula 2.2.
6.2. O CONTRATADO mantém a loja no ar e faz backup periódico do banco de dados.
6.3. Limites de armazenamento ou de acesso do plano podem exigir upgrade, com aviso prévio e aprovação da
CONTRATANTE.

## CLÁUSULA 7ª — DO SUPORTE

7.1. Suporte gratuito por 3 (três) meses a partir da publicação, para manter a loja em funcionamento e corrigir
defeitos do escopo do Anexo I, por WhatsApp e e-mail em horário comercial.
7.2. Após esse período, a manutenção será contratada por escrito.
7.3. O valor de desenvolvimento da Cláusula 2.1 é pago uma única vez e **não é cobrança anual**. A única cobrança
recorrente é a hospedagem da Cláusula 2.2.

## CLÁUSULA 8ª — DE SERVIÇOS NOVOS

8.1. Serviços novos ou alterações fora do Anexo I não estão incluídos neste contrato.
8.2. Serviços novos serão cobrados por **hora de desenvolvimento**, mediante negociação prévia e aprovação por escrito
com a CONTRATADA.

## CLÁUSULA 9ª — DA PROPRIEDADE E DA PROTEÇÃO DE DADOS

9.1. Após o pagamento integral, o código desenvolvido exclusivamente para a CONTRATANTE, a identidade visual e o
conteúdo fornecido por ela passam a ser de sua propriedade.
9.2. Dados de clientes e de pacientes são tratados conforme a Lei nº 13.709/2018 (LGPD), com a CONTRATANTE como
controladora e o CONTRATADO como operador.

## CLÁUSULA 10ª — DA RESCISÃO

10.1. Qualquer das partes pode rescindir este contrato com aviso prévio de 30 (trinta) dias.
10.2. Na rescisão, a CONTRATANTE paga a parte proporcional dos serviços executados, e o CONTRATADO entrega o código
e a documentação existentes.

## CLÁUSULA 11ª — DO FORO

11.1. Fica eleito o foro da comarca de Unaí/MG.

---

Unaí/MG, [dia] de [mês] de 2026.

&nbsp;

________________________________________
**CONTRATANTE** — Floriano Antonio Ratkiewicz Ltda – ME
Representante: [nome completo] — CPF [nº]

&nbsp;

________________________________________
**CONTRATADO** — Roberto Campos Carvalho — CPF 015.961.751-09

&nbsp;

Testemunhas:

1. ________________________________ CPF: __________________
2. ________________________________ CPF: __________________

---

## ANEXO I — ESCOPO

| Módulo | O que entrega | Situação |
|---|---|---|
| Loja online (front-end) | Vitrine, catálogo, produto, sacola, checkout, rastreamento, páginas institucionais | Pronto em teste |
| Cadastro de produtos | Nome, SKU, categoria, apresentação, preço, custo, fotos | Pronto |
| Controle de estoque | Quantidade por variação, baixa automática por pedido, alerta de baixa | Pronto |
| Pedidos e pagamento | Pedido online, Mercado Pago (Pix, cartão, boleto), status automático | Pronto |
| Confirmação pelo WhatsApp | Envio do pedido pago ao cliente pelo painel | Pronto |
| Entrega | Retirada, motoboy e Correios, com regras de taxa configuráveis no painel | A validar |
| Painel do dono | Pedidos, vendas, estoque, entregas e relatórios | Pronto |
| Notificações | Aviso de pedido pago por e-mail; canal de celular a definir | A validar |
| Destaque 3D | Produtos em destaque com visualização 3D | Em andamento |
| Fotos dos produtos | Fotos tiradas pelo CONTRATADO e vinculadas ao cadastro e ao estoque por SKU | Em andamento |
| Treinamento e tutorial | Treinamento da equipe e tutorial de uso na aba Ajuda & Glossário | Tutorial pronto; treinamento a agendar |
| Hospedagem e banco | Vercel e Postgres, US$ 20/mês | A contratar |
