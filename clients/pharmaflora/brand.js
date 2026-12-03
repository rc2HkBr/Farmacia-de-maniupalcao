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
  name: 'Pharma Flora',
  shortName: 'Flora', // o header mostra `name` menos `shortName` + `shortName` (ex.: "Pharma " + "Flora")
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
  phones: ['(38) 3676-5970'],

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
    heroTitle: { lead: 'Sua fórmula,', emphasis: 'do jeito certo.' }, // h1 da home
    metaTitle: 'Pharma Flora — Manipulação e drogaria em Unaí-MG',
    metaDescription:
      'Pharma Flora, em Unaí-MG: manipulação de fórmulas personalizadas, drogaria e suplementos, com atendimento farmacêutico e pedidos e entrega pelo WhatsApp.',
    ogTitle: 'Pharma Flora — Sua fórmula, do jeito certo',
    ogDescription:
      'Manipulação, drogaria e suplementos em Unaí-MG, com atendimento farmacêutico e pedidos pelo WhatsApp.',
    // Linha acima do título da home
    kicker: 'Manipulação e drogaria · Unaí-MG',
    // Parágrafo do hero da home
    heroIntro:
      'A Pharma Flora atua em Unaí-MG como farmácia de manipulação e drogaria, com foco em fórmulas personalizadas, suplementação e atendimento farmacêutico. Faça seu pedido e tire suas dúvidas pelo WhatsApp.',
    // Texto curto do rodapé
    footerBlurb:
      'Manipulação, drogaria e suplementos com atendimento farmacêutico em Unaí-MG.',
    // Seção "Sobre" da home (opcional: remova `about` para esconder a seção)
    about: {
      eyebrow: 'Sobre nós',
      title: 'Fórmulas personalizadas em Unaí-MG',
      paragraphs: [
        'A Pharma Flora, em Unaí-MG, atua como farmácia de manipulação e drogaria, com foco em fórmulas personalizadas, suplementação e atendimento farmacêutico. Manipulação de medicamentos e fórmulas, drogaria e suplementos, com entrega e pedidos pelo WhatsApp.',
        'Nossa equipe cuida de cada pedido com atenção, do primeiro contato até a entrega, para que você receba a fórmula certa para a sua necessidade.',
      ],
      highlights: [
        'Entrega e pedido pelo WhatsApp',
        'Cartões de crédito, débito e aproximação (NFC)',
        'Acesso e estacionamento acessíveis para cadeirantes',
        'Atendimento farmacêutico',
      ],
    },
    heroSubtitle:
      'Manipulação de medicamentos e fórmulas, drogaria e suplementos em Unaí-MG. Envie sua receita ou peça pelo WhatsApp.',
    welcomeCoupon: 'PRIMEIRAFLORA',
    localCoupon: 'UNAI5',
    testimonials: [],
  },

  // Cores: `ink` = ações primárias (botões); `electric` = acento decorativo;
  // `brand` = cor institucional (manifest, ícones, e-mails).
  // TODO confirmar cores com o logo do cliente
  colors: {
    ink: '#0A0B0C',
    inkHover: '#26292C',
    electric: '#7CC36A',
    electricInk: '#0A0B0C',
    electricDark: '#9BE08A',
    brand: '#2E6B3F',
    background: '#FFFFFF',
  },
};
