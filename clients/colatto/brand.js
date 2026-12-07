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

  // Layout da vitrine: 'megastore' = cabeçalho com busca e departamentos,
  // home em prateleiras (estilo grande rede de farmácias). Tema claro por padrão.
  layout: 'megastore',
  defaultTheme: 'light',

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

  // Reputação pública (Google Maps e Instagram, consultados em 05/12/2026).
  // Textos copiados das avaliações públicas, com o nome abreviado.
  reputation: {
    googleRating: 4.4,
    googleReviewsCount: 27,
    googleUrl: 'https://www.google.com/maps/place/FARM%C3%81CIA+COLATTO/@-16.3661396,-46.8992241,17z/data=!4m8!3m7!1s0x9357aa2ac3995899:0xbb79caeb9d870496!8m2!3d-16.3661396!4d-46.8992241!9m1!1b1',
    instagramFollowers: '2,6 mil',
    reviews: [
      { author: 'Leila A.', stars: 5, when: 'há 4 meses', text: 'A melhor farmácia!!! Ótimo atendimento e excelentes profissionais 👏👏👏' },
      { author: 'Josilane B.', stars: 4, when: 'há 3 meses', text: 'Atendimento ótimo e lá você encontra todos os medicamentos manipulados e com preço super acessível.' },
      { author: 'Daniella M.', stars: 5, when: 'Local Guide', text: 'Ambiente muito organizado e atendentes gentis. Preços bons.' },
      { author: 'Alan', stars: 5, when: 'há 1 mês', text: 'Floriano é o cara, gente boa. Super recomendado.' },
    ],
  },

  // Responsável técnico
  pharmacist: { name: 'Farmacêutica Responsável', crf: 'CRF-MG 00000' },

  // Textos de marketing
  copy: {
    tagline: 'Fórmulas feitas para o seu corpo.',
    heroTitle: { lead: 'Sua farmácia de', emphasis: 'manipulação em Unaí.' },
    metaTitle: 'Farmácia Colatto — Manipulação em Unaí-MG',
    metaDescription:
      'Farmácia Colatto: qualidade, respeito e segurança em manipulação, homeopatia e drogaria em Unaí-MG. Fórmulas personalizadas, atendimento especializado e entrega rápida.',
    ogTitle: 'Farmácia Colatto — Fórmulas feitas para o seu corpo',
    ogDescription:
      'Manipulação sob medida, controle de qualidade e acompanhamento farmacêutico em Unaí-MG.',
    // Linha acima do título da home
    kicker: 'Manipulação, homeopatia e drogaria · Unaí-MG',
    // Parágrafo do hero da home
    heroIntro:
      'Envie uma foto ou PDF da receita. A equipe farmacêutica confere seu pedido e envia o orçamento pelo WhatsApp para você aprovar.',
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
    editorialHero: true,
    institutional: {
      title: 'Uma farmácia de Unaí, feita de cuidado.',
      video: 'https://www.instagram.com/anunciaunai/reel/C3YYHCfxlko/',
      storefrontPhoto: '/assets/banners/colatto-fachada.webp',
      maps: 'https://www.google.com/maps/search/?api=1&query=Farm%C3%A1cia%20Colatto%20Rua%20S%C3%A3o%20Jos%C3%A9%20768%20Una%C3%AD',
      recognition: {
        title: 'Mérito Empresarial ACE/CDL Unaí 2025',
        categories: 'Farmácia de Manipulação e Farmácia Homeopática',
        source: 'https://www.acecdlunai.com.br/site/conteudo/1627-MeRITO_EMPRESARIAL_ACE_CDL_UNAI_2025_PARTICIPANTES',
      },
      award: 'https://www.instagram.com/farmaciacolatto/p/Czw-BDRxD4A/',
      awardSource: 'https://www.jnminas.com.br/wp-content/uploads/2023/10/Jnminas_234internet-1.pdf#page=7',
      awardTitle: 'Mérito Empresarial ACE/CDL Unaí 2023',
      awardImage: '/assets/instagram/premio-2023.webp',
      campaigns: [
        { title: 'Outubro Rosa', date: '2025-10-23', label: '23 de outubro de 2025', url: 'https://www.instagram.com/leoclubemarinagoes/reel/DQJhT24AFQ0/' },
        { title: 'Novembro Azul', date: '2025-11-22', label: '22 de novembro de 2025', url: 'https://www.instagram.com/leoclubemarinagoes/reel/DRYHxCGCUeR/' },
      ],
    },
    winterSkinPost: 'https://www.instagram.com/farmaciacolatto/p/DMdOf71xwlc/',
    winterSkinImage: '/assets/products/serum-vitamina-c-card.webp',
    capsuleFaq: {
      id: 'faq-cor-capsula',
      title: 'Minha cápsula veio de outra cor. O que faço?',
      content: 'A cor da cápsula pode variar. Se a aparência estiver diferente da esperada ou houver dúvida sobre o rótulo, fale com a farmacêutica antes de tomar o produto. Tenha a embalagem e o número do lote em mãos.',
      source: 'https://www.instagram.com/farmaciacolatto/p/DTz9FNvjrzI/',
      image: '/assets/instagram/capsula.jpg',
    },
    social: {
      eyebrow: 'Do Instagram',
      title: 'Conversas que viram cuidado.',
      text: 'Dicas da farmacêutica, bastidores da manipulação e novidades da Colatto em Unaí.',
      profile: 'https://www.instagram.com/farmaciacolatto/',
      profileLabel: 'Seguir @farmaciacolatto',
      items: [
        {
          tag: 'Pele',
          title: 'Cuidados com a pele no inverno',
          text: 'Uma rotina gentil para quem sente a pele ressecar nos dias mais frios.',
          image: '/assets/instagram/pele-inverno.jpg',
          href: 'https://www.instagram.com/farmaciacolatto/p/DMdOf71xwlc/',
        },
        {
          tag: 'Manipulação',
          title: 'A cápsula mudou de cor. E agora?',
          text: 'Entenda por que a cor pode variar e quando vale falar com a farmacêutica.',
          image: '/assets/instagram/capsula.jpg',
          href: 'https://www.instagram.com/farmaciacolatto/p/DTz9FNvjrzI/',
        },
        {
          tag: 'Conquista',
          title: 'Mérito Empresarial ACE/CDL Unaí 2023',
          text: 'Reconhecimento no segmento Farmácia de Manipulação, feito em Unaí.',
          image: '/assets/instagram/premio-2023.webp',
          fit: 'contain',
          href: 'https://www.instagram.com/farmaciacolatto/p/Czw-BDRxD4A/',
        },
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
      autoplay: true,
      title: 'Do seu pedido até a sua casa',
      intro:
        'Acompanhe o caminho da sua fórmula: conferência da receita, manipulação, controle de qualidade e entrega. Cada etapa é feita pela nossa equipe, aqui em Unaí.',
      note: 'Vídeos da nossa manipulação, sem áudio. O passo a passo está nas legendas.',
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
