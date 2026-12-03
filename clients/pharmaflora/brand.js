/**
 * Marca de Pharma Flora. PREENCHA todos os campos marcados com TODO.
 *
 * Todo cliente novo é uma cópia desta pasta com os próprios valores.
 * Nenhum outro arquivo do projeto pode conter nome, telefone, endereço,
 * CNPJ ou domínio de cliente: tudo sai daqui via `brand` (src/config/brand.js
 * no front, server/config/brand.js na API).
 */
export default {
  slug: 'pharmaflora',

  // Identidade
  name: 'Farmácia Pharma Flora',
  shortName: 'Pharma Flora', // o header mostra `name` menos `shortName` + `shortName` (ex.: "Farmácia " + "Pharma Flora")
  wordmark: 'PHARMA FLORA', // texto do logo tipográfico (header, footer, admin, favicon)
  legalName: 'Pharma Flora (razão social a confirmar)', // TODO pedir ao cliente
  cnpj: '00.000.000/0000-00', // TODO pedir ao cliente
  segment: 'Manipulação e drogaria',
  foundedYear: null,

  // Web
  domain: 'pharmafloraunai.com.br' /* TODO confirmar domínio */,
  baseUrl: 'https://pharmafloraunai.com.br' /* TODO confirmar domínio */,
  email: 'atendimento@pharmafloraunai.com.br' /* TODO confirmar */,
  emailConfirmed: false /* TODO: true quando o domínio/e-mail forem confirmados */,
  emailFrom: 'Pharma Flora <pedidos@pharmafloraunai.com.br>' /* TODO confirmar domínio */,
  instagram: '@pharmafloraunai',

  // Contato
  whatsapp: '5538998139401', // só dígitos, com DDI 55
  phones: ['(38) 3676-5970', '(38) 99813-9401'],

  // Endereço e área de entrega local
  address: {
    street: 'Rua Djalma Torres',
    number: '436',
    district: 'Centro',
    city: 'Unaí',
    uf: 'MG',
    cep: '38610-000' /* TODO confirmar CEP */,
  },
  localDelivery: { cepStart: '38610000', cepEnd: '38629999' },
  hours: {
    full: 'Segunda a sexta, 07h30 às 18h30 | Sábado, 07h30 às 12h | Domingo: fechado',
    short: 'Segunda a sexta 07h30–18h30 | Sábado 07h30–12h',
    schema: ['Mo-Fr 07:30-18:30', 'Sa 07:30-12:00'], // formato schema.org (SEO)
  },

  // Responsável técnico
  pharmacist: { name: 'Farmacêutico(a) Responsável', crf: 'CRF-MG a confirmar' /* TODO */ },

  // Textos de marketing
  copy: {
    tagline: 'Sua fórmula, do jeito certo.',
    announcement: 'Envie sua receita pelo WhatsApp • Entrega em Unaí-MG',
    heroTitle: { lead: 'Sua fórmula,', emphasis: 'do jeito certo.' }, // h1 da home
    metaTitle: 'Farmácia Pharma Flora — Manipulação e Drogaria em Unaí-MG',
    metaDescription:
      'Farmácia Pharma Flora, em Unaí-MG: 25 anos de tradição em manipulação, drogaria e suplementos. Creatina Gummy, Coenzima Q10, Morosil e ProGo com atendimento farmacêutico. Peça pelo WhatsApp.',
    ogTitle: 'Farmácia Pharma Flora — 25 anos cuidando de Unaí',
    ogDescription:
      'Manipulação, drogaria e suplementos com 25 anos de tradição em Unaí-MG. Atendimento farmacêutico e pedidos pelo WhatsApp.',
    // Linha acima do título da home
    kicker: 'Manipulação e drogaria · Unaí-MG · 25 anos',
    // Parágrafo do hero da home
    heroIntro:
      'Há 25 anos cuidando da saúde de Unaí, a Pharma Flora une manipulação, drogaria e suplementos com atendimento farmacêutico próximo. Envie sua receita ou fale com a nossa equipe pelo WhatsApp.',
    // Texto curto do rodapé
    footerBlurb:
      'Há 25 anos em Unaí, unindo manipulação, drogaria e cuidado farmacêutico.',
    // Seção "Nossa história" da home (opcional: remova `story` para esconder)
    story: {
      eyebrow: 'Nossa história',
      title: 'Uma farmácia de Unaí, feita de gente de Unaí.',
      paragraphs: [
        'Há 25 anos, a Pharma Flora cuida da saúde de Unaí com manipulação, drogaria e atendimento próximo. São duas décadas e meia de fórmulas, histórias e confiança construídas no dia a dia — com quem entra na farmácia para uma orientação rápida e com quem acompanha um tratamento de perto.',
        'Em 2026, recebemos o Mérito Empresarial, um reconhecimento da nossa trajetória e do compromisso com a qualidade em cada etapa: da conferência da receita à manipulação, envase e entrega.',
      ],
      facts: [
        { value: '25 anos', label: 'de histórias e confiança' },
        { value: '2026', label: 'Mérito Empresarial' },
        { value: 'Unaí-MG', label: 'manipulação e drogaria' },
      ],
      image: '/assets/story/premio.jpg',
      imageAlt: 'Equipe da Pharma Flora no evento do Mérito Empresarial 2026',
      badge: 'Mérito Empresarial 2026',
      cta: { label: 'Conhecer nossa história', href: '/sobre' },
      secondaryCta: { label: 'Falar no WhatsApp', whatsapp: true },
      videoHref: '/sobre',
    },
    heroSubtitle:
      'Manipulação, drogaria e suplementos com 25 anos de tradição em Unaí-MG. Envie sua receita ou fale com a equipe.',
    welcomeCoupon: 'PRIMEIRAFLORA',
    localCoupon: 'UNAI5',
    testimonials: [],
    // Conteúdo real do Instagram da Pharma Flora.
    featured: {
      eyebrow: 'Destaques Pharma Flora',
      title: 'Produtos que fazem parte da nossa rotina',
      text: 'Uma seleção de produtos que fazem parte da nossa rotina. Consulte disponibilidade, apresentações e valores com a nossa equipe.',
      items: [
        {
          name: 'Creatina Gummy',
          tag: 'Suplemento',
          text: 'Disponível em frutas vermelhas e na versão Duo, com chocolate belga e doce de leite.',
          image: '/assets/products/creatina-beta-alanina-card.webp',
        },
        {
          name: 'Coenzima Q10',
          tag: 'Energia',
          text: 'Ativo que participa da produção de energia nas células.',
          image: '/assets/products/vitamina-d3-k2-card.webp',
        },
        {
          name: 'Morosil',
          tag: 'Metabolismo',
          text: 'Extrato da laranja Moro, coadjuvante no metabolismo das gorduras.',
          image: '/assets/products/metabolismo-ativo-card.webp',
        },
        {
          name: 'ProGo',
          tag: 'Rotina',
          text: 'Suporte para saciedade, energia, metabolismo e equilíbrio intestinal.',
          image: '/assets/products/imunidade-zinco-card.webp',
        },
      ],
      cta: { label: 'Falar com a equipe', href: '/enviar-receita' },
    },
    behindTheScenes: {
      eyebrow: 'Processo de produção',
      title: 'Como a sua fórmula é produzida',
      text: 'Pesagem, conferência e controle de qualidade: acompanhe o processo de produção da Pharma Flora, com a voz de quem manipula cada fórmula.',
      items: [
        {
          title: 'Quem faz a Pharma Flora',
          tag: 'Nossa equipe',
          text: 'A equipe farmacêutica apresenta a rotina e o cuidado por trás de cada fórmula.',
          video: '/assets/video/quemfaz.mp4',
          poster: '/assets/video/quemfaz.jpg',
          duration: '18 s',
        },
        {
          title: 'Pesagem e conferência',
          tag: 'Etapa 01',
          text: 'A farmacêutica confere a receita e acompanha a pesagem monitorada de cada ativo.',
          video: '/assets/video/bastidores.mp4',
          poster: '/assets/video/bastidores.jpg',
          duration: '24 s',
        },
        {
          title: 'Conferência e identificação',
          tag: 'Etapa 02',
          text: 'Depois da pesagem, cada fórmula é conferida e identificada, com registro do procedimento.',
          video: '/assets/video/conferencia.mp4',
          poster: '/assets/video/conferencia.jpg',
          duration: '24 s',
        },
        {
          title: 'Controle de qualidade',
          tag: 'Etapa 03',
          text: 'A farmacêutica explica por que cada detalhe da dose e da cápsula importa.',
          video: '/assets/video/qualidade.mp4',
          poster: '/assets/video/qualidade.jpg',
          duration: '34 s',
        },
      ],
      promo: {
        tagline: 'Cuidar de Unaí há 25 anos.',
        eyebrow: 'Siga a Pharma Flora',
        title: '@pharmafloraunai',
        text: 'Bastidores, novidades e dicas de saúde no Instagram.',
        href: 'https://www.instagram.com/pharmafloraunai/',
        label: 'Abrir Instagram',
      },
      link: 'https://www.instagram.com/pharmafloraunai/',
      linkLabel: 'Ver mais no Instagram',
    },
    owners: {
      sectionId: 'sobre-videos',
      eyebrow: 'Nossa equipe',
      title: 'Gente de Unaí, cuidando de Unaí',
      text: 'Conheça a equipe e a história de quem está à frente da farmácia há 25 anos.',
      items: [
        {
          title: 'Quem faz a Pharma Flora',
          tag: 'Nossa equipe',
          text: 'A equipe farmacêutica apresenta a rotina e o cuidado por trás de cada fórmula.',
          video: '/assets/video/quemfaz.mp4',
          poster: '/assets/video/quemfaz.jpg',
          duration: '18 s',
        },
        {
          title: 'Mérito Empresarial 2026',
          tag: 'Nossa história',
          text: 'A noite em que a Pharma Flora recebeu o Mérito Empresarial 2026.',
          video: '/assets/video/premio.mp4',
          poster: '/assets/video/premio.jpg',
          duration: '36 s',
        },
      ],
      promo: {
        tagline: 'Rua Djalma Torres, 436.',
        eyebrow: 'Venha nos visitar',
        title: 'Centro, Unaí-MG',
        text: 'Segunda a sexta, 07h30 às 18h30. Sábado, 07h30 às 12h.',
        href: 'https://www.google.com/maps/search/?api=1&query=Rua+Djalma+Torres,+436,+Una%C3%AD,+MG',
        label: 'Abrir no mapa',
      },
      link: 'https://www.instagram.com/pharmafloraunai/',
      linkLabel: 'Ver mais no Instagram',
    },
    qualityDelivery: {
      eyebrow: 'Qualidade e entrega',
      title: 'Do laboratório para a sua casa, sem perder o cuidado.',
      text: 'Cada fórmula é manipulada na Pharma Flora, conferida pela equipe farmacêutica e identificada com lote e validade. Depois, chega até você do jeito que combinar.',
      items: [
        {
          title: 'Manipulação própria',
          text: 'Fórmulas preparadas na farmácia, com registro de lote e validade.',
        },
        {
          title: 'Conferência farmacêutica',
          text: 'Receita, dose e compatibilidade revisadas antes de manipular.',
        },
        {
          title: 'Insumos rastreados',
          text: 'Ativos com procedência e controle de qualidade.',
        },
      ],
      cta: { label: 'Ver produtos', href: '/catalogo' },
      delivery: {
        eyebrow: 'Entrega',
        title: 'Como você recebe',
        options: [
          {
            title: 'Motoboy em Unaí',
            text: 'Entrega após a manipulação, combinada pelo WhatsApp.',
          },
          {
            title: 'Correios para todo o Brasil',
            text: 'Envio com rastreamento após a fórmula ficar pronta.',
          },
          {
            title: 'Retirada na farmácia',
            text: 'Rua Djalma Torres, 436 — Centro, Unaí-MG.',
          },
        ],
        note: 'Frete e prazo são confirmados no orçamento, antes de você pagar.',
      },
    },
  },

  // Cores: `ink` = ações primárias (botões); `electric` = acento decorativo;
  // `brand` = cor institucional (manifest, ícones, e-mails).
  // Paleta extraída do logo real: cruz salmão + folhas verde-sálvia.
  colors: {
    ink: '#20352B',
    inkHover: '#2E4A3C',
    electric: '#EE8A6A',
    electricInk: '#2A1712',
    electricDark: '#F3A88C',
    brand: '#6FA58C',
    background: '#FCFAF6',
  },
};
