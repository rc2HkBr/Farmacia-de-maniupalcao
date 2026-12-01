import React, { useMemo, useState } from 'react';
import { HELP_SECTIONS, GLOSSARY } from './helpContent.js';

function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function HelpPanel() {
  const [query, setQuery] = useState('');
  const term = normalize(query.trim());

  const sections = useMemo(() => {
    const entries = Object.entries(HELP_SECTIONS);
    if (!term) return entries;
    return entries.filter(([, s]) => {
      const hay = [s.title, s.what, ...(s.how || []), ...(s.tips || [])].map(normalize).join(' ');
      return hay.includes(term);
    });
  }, [term]);

  const glossary = useMemo(() => {
    if (!term) return GLOSSARY;
    return GLOSSARY.filter((g) => normalize(`${g.term} ${g.def}`).includes(term));
  }, [term]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div className="admin-panel" style={{ display: 'grid', gap: '0.65rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h1 className="display-heading" style={{ fontSize: '1.6rem', margin: 0 }}>
            Ajuda &amp; Glossário do Painel
          </h1>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {sections.length} guias · {glossary.length} termos
          </span>
        </div>
        <label htmlFor="admin-help-search" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
          Buscar no manual ou glossário
        </label>
        <input
          id="admin-help-search"
          type="search"
          className="admin-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ex.: sangria, SKU, NF-e, rastreio, webhook..."
        />
      </div>

      <section aria-label="Guias por aba" style={{ display: 'grid', gap: '0.9rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Guias por aba</h2>
        {sections.length === 0 ? (
          <p className="admin-panel" style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Nenhum guia encontrado para “{query}”.
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '0.9rem' }}>
            {sections.map(([id, sec]) => (
              <article key={id} className="admin-panel" style={{ display: 'grid', gap: '0.55rem', alignContent: 'start' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>{sec.title}</h3>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{sec.what}</p>
                <ol style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.84rem', display: 'grid', gap: '0.3rem' }}>
                  {sec.how.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
                {sec.tips?.length ? (
                  <div style={{ marginTop: '0.25rem', padding: '0.5rem 0.65rem', borderRadius: '0.4rem', background: 'var(--bg-surface)', fontSize: '0.8rem' }}>
                    <strong>Dica:</strong> {sec.tips.join(' ')}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Glossário" className="admin-panel" style={{ display: 'grid', gap: '0.75rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Glossário</h2>
        {glossary.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Nenhum termo encontrado para “{query}”.
          </p>
        ) : (
          <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem 1.25rem' }}>
            {glossary.map((item) => (
              <div key={item.term} style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
                <dt style={{ fontWeight: 700, fontSize: '0.88rem' }}>{item.term}</dt>
                <dd style={{ margin: '0.2rem 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>{item.def}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </div>
  );
}
