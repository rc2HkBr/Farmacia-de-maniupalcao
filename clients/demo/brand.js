/**
 * Marca de DEMONSTRAÇÃO (dados fictícios) — use para apresentar a base a clientes novos. PREENCHA todos os campos marcados com TODO.
 *
 * Todo cliente novo é uma cópia desta pasta com os próprios valores.
 * Nenhum outro arquivo do projeto pode conter nome, telefone, endereço,
 * CNPJ ou domínio de cliente: tudo sai daqui via `brand` (src/config/brand.js
 * no front, server/config/brand.js na API).
 */
export default {
  slug: 'demo',

  // Identidade
  name: 'Farmácia Exemplo',
  shortName: 'Exemplo',
  wordmark: 'EXEMPLO', // texto do logo tipográfico (header, footer, admin, favicon)
  legalName: 'TODO Razão Social Ltda',
  cnpj: '00.000.000/0001-00' /* TODO */,
  segment: 'Farmácia de manipulação',

  // Web
  domain: 'demo.com.br',
  baseUrl: 'https://demo.com.br',
  email: 'atendimento@demo.com.br',
  emailFrom: 'Farmácia Exemplo <pedidos@demo.com.br>',
  instagram: '@demo',

  // Contato
  whatsapp: '5511900000000', // só dígitos, com DDI 55
  phones: ['(11) 3000-0000'],

  // Endereço e área de entrega local
  address: {
    street: 'Avenida Paulista',
    number: '1000',
    district: 'Bela Vista',
    city: 'São Paulo',
    uf: 'SP',
    cep: '01310-100',
  },
  localDelivery: { cepStart: '01000000', cepEnd: '05999999' },
  hours: {
    full: 'Segunda a sexta, 07h às 19h | Sábado, 07h às 12h | Domingo: fechado',
    short: 'Segunda a sexta 07h–19h | Sábado 07h–12h',
    schema: ['Mo-Fr 07:00-19:00', 'Sa 07:00-12:00'], // formato schema.org (SEO)
  },

  // Responsável técnico
  pharmacist: { name: 'Farmacêutica Responsável', crf: 'CRF-SP 00000' },

  // Textos de marketing
  copy: {
    tagline: 'Fórmulas feitas para o seu corpo.',
    heroTitle: { lead: 'Fórmulas feitas', emphasis: 'para o seu corpo.' }, // h1 da home
    metaTitle: 'Farmácia Exemplo — Manipulação em São Paulo-SP',
    metaDescription:
      'Farmácia de manipulação em São Paulo-SP. Envie sua receita, receba o orçamento pelo WhatsApp e retire na Avenida Paulista, 1000. Fórmulas, dermocosméticos e suplementos manipulados com controle de qualidade.',
    ogTitle: 'Farmácia Exemplo — Fórmulas feitas para o seu corpo',
    ogDescription:
      'Manipulação sob medida, controle de qualidade e acompanhamento farmacêutico em São Paulo-SP.',
    heroSubtitle:
      'Manipulação sob medida, controle de qualidade e acompanhamento farmacêutico em São Paulo-SP. Envie sua receita ou escolha uma fórmula pronta.',
    welcomeCoupon: 'PRIMEIRAEXEMPLO',
    localCoupon: 'SP5',
    testimonials: [
      {
        text: 'Enviei a receita pelo site e recebi o orçamento no mesmo dia. A fórmula veio com rótulo completo, lote e validade. Atendimento farmacêutico impecável.',
        author: 'Marina A. — São Paulo/SP',
      },
      {
        text: 'Minha pele é sensível e o sérum de vitamina C não irritou. Chegou bem embalado e o prazo de manipulação foi exatamente o informado.',
        author: 'Camila R. — Campinas/SP',
      },
      {
        text: 'A dosagem baixa de melatonina fez diferença no meu sono. A farmacêutica tirou todas as dúvidas antes da compra.',
        author: 'Paulo H. — Santos/SP',
      },
    ],
  },

  // Cores: `ink` = ações primárias (botões); `electric` = acento decorativo;
  // `brand` = cor institucional (manifest, ícones, e-mails).
  colors: {
    ink: '#0A0B0C',
    inkHover: '#26292C',
    electric: '#2B4BFF',
    electricInk: '#FFFFFF',
    electricDark: '#7A8CFF',
    brand: '#2B4BFF',
    background: '#FFFFFF',
  },
};
