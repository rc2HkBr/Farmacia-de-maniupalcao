/**
 * Helpers puros sobre o objeto de marca. Usados igualmente no front e na API.
 */

export function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

/** (38) 99826-9950 a partir de 5538998269950 */
export function formatPhoneBR(value) {
  let d = digits(value);
  if (d.startsWith('55') && d.length > 11) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return String(value || '');
}

export function createBrandHelpers(brand) {
  const a = brand.address;
  return {
    /** Link wa.me com mensagem opcional. */
    whatsappLink(message = '', number = brand.whatsapp) {
      const base = `https://wa.me/${digits(number)}`;
      return message ? `${base}?text=${encodeURIComponent(message)}` : base;
    },
    whatsappDisplay: formatPhoneBR(brand.whatsapp),
    /** (38) 99999-0000 — exemplo de celular com o DDD da farmácia */
    phonePlaceholder: `(${digits(brand.whatsapp).replace(/^55/, '').slice(0, 2)}) 99999-0000`,
    /** Rua São José, 768 */
    streetLine: a.number ? `${a.street}, ${a.number}` : a.street,
    /** Unaí/MG */
    cityUf: `${a.city}/${a.uf}`,
    /** Unaí-MG */
    cityUfDash: `${a.city}-${a.uf}`,
    /** Rua São José, 768 — Centro, Unaí - MG, CEP 38610-000 */
    fullAddress: `${a.street}${a.number ? `, ${a.number}` : ''}${
      a.reference ? ` (${a.reference})` : ''
    } — ${a.district}, ${a.city} - ${a.uf}${a.cep ? `, CEP ${a.cep}` : ''}`,
    /** Rua São José, 768, Centro, Unaí/MG */
    shortAddress: `${a.street}${a.number ? `, ${a.number}` : ''}${
      a.reference ? ` (${a.reference})` : ''
    }, ${a.district}, ${a.city}/${a.uf}`,
    url(path = '/') {
      return `${brand.baseUrl.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
    },
  };
}
