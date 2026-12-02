function setMetaTag(selector, attrName, attrVal, content) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setJsonLd(id, payload) {
  let script = document.getElementById(id);
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export function applySeo({
  title = 'Farmácia Colatto — Fórmulas manipuladas e dermocosméticos em Unaí-MG',
  description = 'Farmácia de manipulação em Unaí-MG. Envie sua receita, receba o orçamento pelo WhatsApp, retire na Rua São José, 768 ou receba em casa.',
  image = '/assets/banners/hero-desktop.webp',
  product = null,
  settings = {},
} = {}) {
  document.title = title;
  setMetaTag('meta[name="description"]', 'name', 'description', description);

  const absImage = image.startsWith('http') ? image : `${window.location.origin}${image}`;
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
  setMetaTag('meta[property="og:image"]', 'property', 'og:image', absImage);
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', window.location.href);
  setMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', 'Farmácia Colatto');
  setMetaTag('meta[property="og:type"]', 'property', 'og:type', product ? 'product' : 'website');

  setJsonLd('ld-colatto-local', {
    '@context': 'https://schema.org',
    '@type': 'Pharmacy',
    name: 'Farmácia Colatto',
    url: window.location.origin,
    email: settings.email || 'atendimento@farmaciacolatto.com.br',
    telephone: settings.phone_primary || '(38) 3676-1498',
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.address || 'Rua São José, 768 — Centro',
      addressLocality: 'Unaí',
      addressRegion: 'MG',
      postalCode: settings.origin_cep || '38610026',
      addressCountry: 'BR',
    },
    openingHours: ['Mo-Fr 07:00-19:00', 'Sa 07:00-12:00'],
    areaServed: ['Unaí - MG', 'Brasil'],
  });

  if (product) {
    setJsonLd('ld-colatto-product', {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      image: absImage,
      brand: { '@type': 'Brand', name: 'Farmácia Colatto' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'BRL',
        price: (Number(product.min_price_cents || 0) / 100).toFixed(2),
        availability: product.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: window.location.href,
      },
    });
  } else {
    document.getElementById('ld-colatto-product')?.remove();
  }
}
