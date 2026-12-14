import React, { useEffect, useState } from 'react';

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
  return data;
}

function parseIds(raw) {
  try {
    const list = typeof raw === 'string' ? JSON.parse(raw || '[]') : raw || [];
    return Array.isArray(list) ? list.map(Number) : [];
  } catch {
    return [];
  }
}

/**
 * Escolhe os produtos da prateleira "Mais vendidos" da home, na ordem que aparecem.
 * Sem nenhum escolhido, a vitrine usa os mais vendidos automaticamente.
 */
export function HomeFeaturedPicker({ products = [] }) {
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    api('GET', '/api/admin/settings')
      .then((res) => setSelected(parseIds(res.settings?.home_featured_product_ids)))
      .catch((err) => {
        setSelected([]);
        setMsg({ type: 'error', text: err.message });
      });
  }, []);

  if (selected === null) return null;

  const toggle = (id) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id].slice(0, 24)));

  const move = (id, dir) =>
    setSelected((s) => {
      const i = s.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= s.length) return s;
      const copy = [...s];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  const save = async () => {
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await api('POST', '/api/admin/settings', { action: 'update_home_featured', product_ids: selected });
      setMsg({ type: 'success', text: 'Vitrine salva. A prateleira "Mais vendidos" da home já mostra estes produtos.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const byId = new Map(products.map((p) => [Number(p.id), p]));
  const chosen = selected.map((id) => byId.get(id)).filter(Boolean);

  return (
    <section className="admin-panel" style={{ padding: '1rem', marginBottom: '1rem' }} aria-labelledby="home-featured-title">
      <h2 id="home-featured-title" className="display-heading" style={{ fontSize: '1.3rem', margin: '0 0 0.35rem' }}>
        Vitrine: produtos em destaque
      </h2>
      <p style={{ margin: '0 0 0.8rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
        Marque os produtos que aparecem em "Mais vendidos" na página inicial e use as setas para ordenar.
        Se nenhum for marcado, a loja mostra os mais vendidos automaticamente. Com menos de 5 marcados, a loja completa
        a prateleira com os mais vendidos, depois dos seus.
      </p>

      <h3 style={{ fontSize: '0.95rem', margin: '0 0 0.4rem' }}>Ordem na vitrine ({chosen.length})</h3>
      {chosen.length ? (
        <ol style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem', display: 'grid', gap: '0.4rem' }}>
          {chosen.map((p) => (
            <li key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              {p.images?.[0]?.url_thumb ? (
                <img src={p.images[0].url_thumb} alt="" width="44" height="44" style={{ objectFit: 'contain', background: '#fff' }} />
              ) : (
                <span style={{ width: 44, height: 44, background: 'var(--bg-surface)', display: 'inline-block' }} aria-hidden="true" />
              )}
              <span style={{ flex: 1, fontSize: '0.88rem' }}>{p.name}</span>
              <button type="button" className="btn" onClick={() => move(p.id, -1)} aria-label={`Subir ${p.name}`}>↑</button>
              <button type="button" className="btn" onClick={() => move(p.id, 1)} aria-label={`Descer ${p.name}`}>↓</button>
              <button type="button" className="btn" onClick={() => toggle(p.id)}>Tirar</button>
            </li>
          ))}
        </ol>
      ) : (
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Nenhum produto escolhido. A loja usa os mais vendidos.</p>
      )}

      <h3 style={{ fontSize: '0.95rem', margin: '0 0 0.4rem' }}>Todos os produtos</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.5rem', maxHeight: '340px', overflowY: 'auto' }}>
        {products.map((p) => {
          const on = selected.includes(Number(p.id));
          return (
            <label
              key={p.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.4rem',
                border: on ? '2px solid var(--accent)' : '1px solid var(--border-subtle)',
                cursor: 'pointer',
                fontSize: '0.84rem',
              }}
            >
              <input type="checkbox" checked={on} onChange={() => toggle(Number(p.id))} />
              {p.images?.[0]?.url_thumb ? (
                <img src={p.images[0].url_thumb} alt="" width="36" height="36" style={{ objectFit: 'contain', background: '#fff' }} />
              ) : null}
              <span>{p.name}</span>
            </label>
          );
        })}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginTop: '0.9rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>
          {busy ? 'Salvando…' : 'Salvar vitrine'}
        </button>
        {msg.text ? (
          <span role="status" style={{ fontSize: '0.85rem', color: msg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)' }}>
            {msg.text}
          </span>
        ) : null}
      </div>
    </section>
  );
}
