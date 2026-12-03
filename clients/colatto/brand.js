/**
 * Marca da Farmácia Colatto (cliente de referência).
 *
 * Todo cliente novo é uma cópia desta pasta com os próprios valores.
 * Nenhum outro arquivo do projeto pode conter nome, telefone, endereço,
 * CNPJ ou domínio de cliente: tudo sai daqui via `brand` (src/config/brand.js
 * no front, server/config/brand.js na API).
 */
export default {
  slug: 'colatto',

  // Identidade
  name: 'Farmácia Colatto',
  shortName: 'Colatto',
  wordmark: 'COLATTO', // texto do logo tipográfico (header, footer, admin, favicon)
  legalName: 'Floriano Antonio Ratkiewicz Ltda – ME',
  cnpj: '15.515.874/0001-59',
  segment: 'Manipulação, homeopatia e drogaria',
  foundedYear: 2012,

  // Web
  domain: 'farmaciacolatto.com.br',
  baseUrl: 'https://farmaciacolatto.com.br',
  email: 'atendimento@farmaciacolatto.com.br',
  emailFrom: 'Farmácia Colatto <pedidos@farmaciacolatto.com.br>',
  instagram: '@farmaciacolatto',

  // Contato
  whatsapp: '5538998269950', // só dígitos, com DDI 55
  phones: ['(38) 3676-7002', '(38) 3676-1498'],

  // Endereço e área de entrega local
  address: {
    street: 'Rua São José',
    number: '768',
    district: 'Centro',
    city: 'Unaí',
    uf: 'MG',
    cep: '38610-000',
  },
  localDelivery: { cepStart: '38610000', cepEnd: '38629999' },
  hours: {
    full: 'Segunda a sexta, 07h às 19h | Sábado, 07h às 12h | Domingo: fechado',
    short: 'Segunda a sexta 07h–19h | Sábado 07h–12h',
    schema: ['Mo-Fr 07:00-19:00', 'Sa 07:00-12:00'], // formato schema.org (SEO)
  },

  // Responsável técnico
  pharmacist: { name: 'Farmacêutica Responsável', crf: 'CRF-MG 00000' },

  // Textos de marketing
  copy: {
    tagline: 'Fórmulas feitas para o seu corpo.',
    heroTitle: { lead: 'Fórmulas feitas', emphasis: 'para o seu corpo.' }, // h1 da home
    metaTitle: 'Farmácia Colatto — Manipulação em Unaí-MG',
    metaDescription:
      'Farmácia Colatto: qualidade, respeito e segurança em manipulação, homeopatia e drogaria em Unaí-MG. Fórmulas personalizadas, atendimento especializado e entrega rápida.',
    ogTitle: 'Farmácia Colatto — Fórmulas feitas para o seu corpo',
    ogDescription:
      'Manipulação sob medida, controle de qualidade e acompanhamento farmacêutico em Unaí-MG.',
    // Hero da página Sobre
    aboutHero: {
      title: 'Tradição e cuidado, desde 2012.',
      text: 'Conheça a história da Farmácia Colatto, a equipe de Unaí e o cuidado que acompanha cada fórmula.',
    },
    // Linha acima do título da home
    kicker: 'Manipulação, homeopatia e drogaria · Unaí-MG',
    // Parágrafo do hero da home
    heroIntro:
      'Referência em manipulação, homeopatia e drogaria em Unaí e região, a Farmácia Colatto une tradição, tecnologia e atendimento humanizado para cuidar da sua saúde. Visite-nos no Centro de Unaí, com estacionamento próprio, ou peça pelo nosso delivery.',
    // Texto curto do rodapé
    footerBlurb:
      'Qualidade, respeito e segurança em manipulação, homeopatia e drogaria em Unaí-MG. Fórmulas personalizadas, atendimento especializado e entrega rápida.',
    // Seção "Sobre" da home (opcional: remova `about` para esconder a seção)
    about: {
      eyebrow: 'Desde 2012',
      title: 'Referência regional em manipulação',
      paragraphs: [
        'Localizada no coração de Unaí-MG, na Rua São José, a Farmácia Colatto é referência regional em manipulação, homeopatia e drogaria. Desde 2012, atuamos com o compromisso de oferecer soluções personalizadas para a saúde e o bem-estar de cada cliente, unindo rigor técnico, respeito e segurança em cada fórmula desenvolvida.',
        'Nossa equipe altamente qualificada garante um atendimento próximo e humanizado. Além de medicamentos manipulados, homeopáticos, suplementos e dermocosméticos, oferecemos praticidade com estacionamento próprio e serviço de entrega. Na Farmácia Colatto, sua saúde é tratada com a qualidade e a confiança que você merece.',
      ],
      highlights: [
        'Estacionamento próprio e preferencial',
        'Acessibilidade',
        'Entrega (delivery)',
        'Atendimento especializado',
      ],
    },
    heroSubtitle:
      'Manipulação sob medida, controle de qualidade e acompanhamento farmacêutico em Unaí-MG. Envie sua receita ou escolha uma fórmula pronta.',
    welcomeCoupon: 'PRIMEIRACOLATTO',
    localCoupon: 'UNAI5',
    testimonials: [
      {
        text: 'Enviei a receita pelo site e recebi o orçamento no mesmo dia. A fórmula veio com rótulo completo, lote e validade. Atendimento farmacêutico impecável.',
        author: 'Marina A. — Unaí/MG',
      },
      {
        text: 'Minha pele é sensível e o sérum de vitamina C não irritou. Chegou bem embalado e o prazo de manipulação foi exatamente o informado.',
        author: 'Camila R. — Paracatu/MG',
      },
      {
        text: 'A dosagem baixa de melatonina fez diferença no meu sono. A farmacêutica tirou todas as dúvidas antes da compra.',
        author: 'Paulo H. — Brasília/DF',
      },
    ],
    // Seção exclusiva da Colatto: do pedido à entrega (opcional por cliente).
    preparation: {
      eyebrow: 'Como preparamos',
      title: 'Do seu pedido até a sua casa',
      intro:
        'Acompanhe o caminho da sua fórmula: conferência da receita, manipulação, controle de qualidade e entrega. Cada etapa é feita pela nossa equipe, aqui em Unaí.',
      note: 'Vídeo sem áudio: o passo a passo está nas legendas.',
      cta: { label: 'Enviar receita para orçamento', href: '/enviar-receita' },
      steps: [
        {
          id: 'pedido',
          number: '01',
          title: 'Seu pedido chega até nós',
          text: 'Você envia a receita pelo site ou WhatsApp. O farmacêutico confere a prescrição, monta o orçamento e acompanha cada etapa.',
          video: '/assets/video/preparo-01-pedido.mp4',
          poster: '/assets/video/preparo-01-pedido.jpg',
        },
        {
          id: 'manipulacao',
          number: '02',
          title: 'Manipulação sob medida',
          text: 'Os ativos são pesados e conferidos em ambiente controlado. A fórmula é manipulada conforme a prescrição, com equipamentos calibrados.',
          video: '/assets/video/preparo-02-manipulacao.mp4',
          poster: '/assets/video/preparo-02-manipulacao.jpg',
        },
        {
          id: 'qualidade',
          number: '03',
          title: 'Controle de qualidade',
          text: 'As cápsulas passam por conferência de peso, encapsulamento, selagem e rotulagem. Lote e validade vão no rótulo.',
          video: '/assets/video/preparo-03-qualidade.mp4',
          poster: '/assets/video/preparo-03-qualidade.jpg',
        },
        {
          id: 'entrega',
          number: '04',
          title: 'Pronto para você',
          text: 'O pedido é conferido, embalado e entregue por motoboy em Unaí ou retirado na farmácia. Você acompanha tudo pelo WhatsApp.',
          video: '/assets/video/preparo-04-entrega.mp4',
          poster: '/assets/video/preparo-04-entrega.jpg',
        },
      ],
    },
  },

  // Cores: `ink` = ações primárias (botões); `electric` = acento decorativo;
  // `brand` = cor institucional (manifest, ícones, e-mails).
  colors: {
    ink: '#1F3B2E',
    inkHover: '#2F5D46',
    electric: '#B08D57',
    electricInk: '#1F1A14',
    electricDark: '#D6B77C',
    brand: '#2F5D46',
    background: '#F7F2E8',
  },
};
