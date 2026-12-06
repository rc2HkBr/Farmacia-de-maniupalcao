// Fonte única do roteiro: cenas, narração e legendas de cada versão.
// build.mjs gera as composições HTML, as legendas (SRT/VTT) e os textos
// de narração a partir daqui. Mude o texto ou o tempo só neste arquivo.

// Dados de contato: confirmar com a farmácia antes da versão final.
export const contact = {
  siteUrl: 'farmaciacolatto.com.br', // PENDENTE: confirmar endereço do site
  address: 'Rua São José, 768, Centro · Unaí-MG',
  whatsapp: '(38) 99826-9950',
  // true = selo "Prévia para aprovação" no canto. Desligue só depois que a
  // farmácia confirmar endereço, WhatsApp, site e direito de uso da fachada.
  preview: true,
};

// Narração do roteiro aprovado (texto exato do briefing).
export const narration = {
  abertura: 'Conheça a Farmácia Colatto, em Unaí. Agora você também pode acessar a farmácia pelo celular.',
  apresentacao: 'A Colatto reúne farmácia de manipulação, homeopatia e drogaria, com atendimento e orientação farmacêutica.',
  site: 'No site da Colatto, você pode navegar pelo catálogo, conhecer as opções e encontrar os canais de atendimento.',
  receita: 'Já tem uma receita? Pelo site, você pode enviá-la para a equipe conferir e receber um orçamento pelo WhatsApp.',
  preparo: 'Você também pode conhecer as etapas da conferência ao preparo e consultar as opções de retirada ou entrega em Unaí.',
  encerramento: 'Farmácia Colatto, em Unaí. Acesse o site ou fale com nossa equipe.',
};

// Legendas por cena, com tempos relativos ao início da cena (segundos).
const cueSets = {
  abertura: [
    [0.4, 3.0, 'Conheça a Farmácia Colatto, em Unaí.'],
    [3.0, 5.8, 'Agora você também pode acessar a farmácia pelo celular.'],
  ],
  apresentacao: [
    [0.3, 4.4, 'A Colatto reúne farmácia de manipulação, homeopatia e drogaria,'],
    [4.4, 8.6, 'com atendimento e orientação farmacêutica.'],
  ],
  site: [
    [0.3, 5.0, 'No site da Colatto, você pode navegar pelo catálogo,'],
    [5.0, 10.6, 'conhecer as opções e encontrar os canais de atendimento.'],
  ],
  receita: [
    [0.4, 2.8, 'Já tem uma receita?'],
    [2.8, 7.8, 'Pelo site, você pode enviá-la para a equipe conferir'],
    [7.8, 12.6, 'e receber um orçamento pelo WhatsApp.'],
  ],
  receitaCurta: [
    [0.3, 2.2, 'Já tem uma receita?'],
    [2.2, 5.8, 'Pelo site, você pode enviá-la para a equipe conferir'],
    [5.8, 8.8, 'e receber um orçamento pelo WhatsApp.'],
  ],
  preparo: [
    [0.4, 5.8, 'Você também pode conhecer as etapas da conferência ao preparo'],
    [5.8, 11.6, 'e consultar as opções de retirada ou entrega em Unaí.'],
  ],
  encerramento: [
    [0.4, 3.4, 'Farmácia Colatto, em Unaí.'],
    [3.4, 7.8, 'Acesse o site ou fale com nossa equipe.'],
  ],
};

// Clipes gravados do site (assets/site). `from` = ponto de entrada no arquivo.
// Cenas: type = abertura | apresentacao | phone | encerramento
export const versions = {
  60: [
    { id: 'abertura', type: 'abertura', dur: 6, cues: cueSets.abertura, vo: narration.abertura },
    { id: 'apresentacao', type: 'apresentacao', dur: 9, cues: cueSets.apresentacao, vo: narration.apresentacao },
    {
      id: 'site', type: 'phone', dur: 11, cues: cueSets.site, vo: narration.site,
      kicker: 'No celular', title: 'O catálogo da Colatto na palma da mão', tag: 'Navegação real no site',
      clips: [{ src: '01-home.mp4', from: 0, dur: 6 }, { src: '02-catalogo.mp4', from: 0, dur: 5 }],
    },
    {
      id: 'receita', type: 'phone', dur: 13, cues: cueSets.receita, vo: narration.receita,
      kicker: 'Enviar receita', title: 'Envie sua receita e receba o orçamento pelo WhatsApp', tag: 'Navegação real no site · sem dados de clientes',
      clips: [{ src: '03-botao-receita.mp4', from: 0, dur: 4, highlight: true }, { src: '04-enviar-receita.mp4', from: 0, dur: 9 }],
    },
    {
      id: 'preparo', type: 'phone', dur: 12, cues: cueSets.preparo, vo: narration.preparo,
      kicker: 'Como preparamos', title: 'Da conferência ao preparo, com retirada ou entrega em Unaí', tag: 'Imagens do site · vídeos de preparo ilustrativos',
      clips: [{ src: '05-preparo.mp4', from: 0, dur: 6.6 }, { src: '06-loja.mp4', from: 0, dur: 5.4 }],
    },
    { id: 'encerramento', type: 'encerramento', dur: 9, cues: cueSets.encerramento, vo: narration.encerramento },
  ],
  30: [
    { id: 'abertura', type: 'abertura', dur: 6, cues: cueSets.abertura, vo: narration.abertura },
    {
      id: 'receita', type: 'phone', dur: 13, cues: cueSets.receita, vo: narration.receita,
      kicker: 'Enviar receita', title: 'Envie sua receita e receba o orçamento pelo WhatsApp', tag: 'Navegação real no site · sem dados de clientes',
      clips: [{ src: '03-botao-receita.mp4', from: 0, dur: 4, highlight: true }, { src: '04-enviar-receita.mp4', from: 0, dur: 9 }],
    },
    { id: 'encerramento', type: 'encerramento', dur: 11, cues: cueSets.encerramento, vo: narration.encerramento },
  ],
  15: [
    {
      id: 'receita', type: 'phone', dur: 9, cues: cueSets.receitaCurta, vo: narration.receita,
      kicker: 'Farmácia Colatto · Unaí', title: 'Envie sua receita pelo site', tag: 'Navegação real no site · sem dados de clientes',
      clips: [{ src: '03-botao-receita.mp4', from: 0.5, dur: 2.6, highlight: true }, { src: '04-enviar-receita.mp4', from: 0, dur: 6.4 }],
    },
    { id: 'encerramento', type: 'encerramento', dur: 6, cues: [[0.3, 2.6, 'Farmácia Colatto, em Unaí.'], [2.6, 5.6, 'Acesse o site ou fale com nossa equipe.']], vo: narration.encerramento },
  ],
};
