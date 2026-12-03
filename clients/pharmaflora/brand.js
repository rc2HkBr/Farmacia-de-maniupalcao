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
    // Seção "Sobre" da home (opcional: remova `about` para esconder a seção)
    about: {
      eyebrow: '25 anos de tradição',
      title: 'Cuidado que acompanha Unaí',
      paragraphs: [
        'A Pharma Flora nasceu em Unaí e construiu 25 anos de história com manipulação, drogaria e atendimento próximo. São duas décadas e meia de fórmulas, histórias e confiança de quem faz parte da nossa rotina.',
        'Em 2026, recebemos o Mérito Empresarial, um reconhecimento da nossa trajetória e do compromisso com a qualidade em cada etapa: da conferência da receita à manipulação, envase e entrega. Trabalhamos com fórmulas personalizadas e suplementos como Creatina Gummy, Coenzima Q10, Morosil e ProGo, sempre com orientação profissional.',
      ],
      highlights: [
        '25 anos de tradição',
        'Mérito Empresarial 2026',
        'Manipulação e drogaria',
        'Creatina Gummy, Q10, Morosil e ProGo',
      ],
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
      eyebrow: 'Bastidores',
      title: 'Veja como o seu medicamento é preparado',
      text: 'Pesagem monitorada, conferência e manipulação: é assim que cuidamos de cada fórmula, com atenção e precisão do início ao fim.',
      video: '/assets/video/bastidores.mp4',
      poster: '/assets/video/bastidores.jpg',
      link: 'https://www.instagram.com/pharmafloraunai/',
      linkLabel: 'Ver mais no Instagram',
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
