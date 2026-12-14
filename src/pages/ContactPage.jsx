import React from 'react';
import { brand, brandHelpers } from '../config/brand.js';

/**
 * Página "Fale conosco": reúne canais de atendimento (WhatsApp, telefones,
 * e-mail), endereço com mapa, horário e atalhos para os fluxos do site.
 * Todos os dados vêm de clients/<cliente>/brand.js.
 */
export function ContactPage() {
  const address = brand.address;
  const addressLine = `${address.street}, ${address.number} — ${address.district}, ${address.city} - ${address.uf}, CEP ${address.cep}`;
  const mapsUrl = brand.reputation?.googleUrl || brand.links?.maps || null;
  const whatsappHref = brandHelpers.whatsappLink(`Olá! Vim pelo site da ${brand.name} e preciso de atendimento.`);

  return (
    <div className="page-reveal">
      <section className="container" style={{ paddingBlock: '3rem 1.5rem' }} aria-labelledby="contact-title">
        <span className="eyebrow">Fale conosco</span>
        <h1 id="contact-title" className="section-title" style={{ marginTop: '0.5rem' }}>
          Como podemos ajudar?
        </h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '60ch', marginTop: '0.75rem' }}>
          Para pedidos e dúvidas sobre fórmulas, o WhatsApp é o canal mais rápido. Também atendemos por telefone e e-mail no horário de funcionamento.
        </p>
      </section>

      <section className="container" style={{ display: 'grid', gap: '1.25rem', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', paddingBottom: '2rem' }}>
        <article className="card" style={{ padding: '1.5rem', display: 'grid', gap: '0.75rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>WhatsApp</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Envie sua mensagem ou tire dúvidas sobre pedidos e receitas.</p>
          <a className="btn btn-primary" href={whatsappHref} target="_blank" rel="noopener noreferrer">
            Abrir WhatsApp
          </a>
        </article>

        <article className="card" style={{ padding: '1.5rem', display: 'grid', gap: '0.75rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Telefones</h2>
          <ul style={{ display: 'grid', gap: '0.4rem' }}>
            {(brand.phones || []).map((phone) => (
              <li key={phone}>
                <a href={`tel:+55${phone.replace(/\D+/g, '')}`}>{phone}</a>
              </li>
            ))}
          </ul>
          {brand.email ? (
            <p>
              E-mail:{' '}
              <a href={`mailto:${brand.email}`}>{brand.email}</a>
            </p>
          ) : null}
        </article>

        <article className="card" style={{ padding: '1.5rem', display: 'grid', gap: '0.75rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Endereço e horário</h2>
          <p>{addressLine}</p>
          <p style={{ color: 'var(--text-secondary)' }}>{brand.hours?.full}</p>
          {mapsUrl ? (
            <a className="btn btn-secondary" href={mapsUrl} target="_blank" rel="noopener noreferrer">
              Ver no mapa
            </a>
          ) : null}
        </article>
      </section>

      <section className="container" style={{ paddingBlock: '1rem 4rem' }} aria-label="Atalhos">
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Atalhos</h2>
        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          <li><a className="btn btn-secondary" href="/enviar-receita">Enviar receita</a></li>
          <li><a className="btn btn-secondary" href="/rastrear">Acompanhar pedido</a></li>
          <li><a className="btn btn-secondary" href="/plantao">Plantão 24h</a></li>
          <li><a className="btn btn-secondary" href="/trocas">Trocas e devoluções</a></li>
        </ul>
      </section>
    </div>
  );
}

export default ContactPage;
