import React, { useEffect, useMemo, useState } from 'react';
import { apiClient } from '../api/client.js';
import { Card } from '@heroui/react';

/** Página pública "Modelos 3D": todos os produtos que têm modelo 3D cadastrado. */
export function ModelsPage() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    apiClient
      .getProducts({})
      .then((res) => {
        if (alive) setProducts(res?.products || res?.items || []);
      })
      .catch(() => {
        if (alive) setError('Não foi possível carregar os modelos agora.');
      });
    return () => {
      alive = false;
    };
  }, []);

  const withModel = useMemo(
    () => (products || []).filter((p) => p.model_3d_url),
    [products]
  );

  return (
    <main className="models-page">
      <header className="models-head">
        <span className="models-kicker">Visualização 3D</span>
        <h1>Modelos 3D dos produtos</h1>
        <p>Veja cada produto girando na tela antes de comprar. Escolha um produto para abrir o modelo.</p>
      </header>

      {error ? <p className="models-msg" role="alert">{error}</p> : null}
      {!error && products === null ? <p className="models-msg">Carregando…</p> : null}
      {products && !withModel.length ? (
        <p className="models-msg">Nenhum produto com modelo 3D ainda. Em breve.</p>
      ) : null}

      {withModel.length ? (
        <ul className="models-grid">
          {withModel.map((p) => {
            const photo = (p.images || [])[0];
            return (
              <li key={p.id}>
                <a className="models-card" href={`/produto/${p.slug}`}>
                  <Card>
                    <Card.Content className="models-card-body">
                      <span className="models-thumb">
                        {photo?.url_card || photo?.url_thumb ? (
                          <img src={photo.url_card || photo.url_thumb} alt={p.name} loading="lazy" />
                        ) : (
                          <span>3D</span>
                        )}
                        <span className="models-badge">3D</span>
                      </span>
                      <strong>{p.name}</strong>
                      <span className="models-cta">Ver em 3D →</span>
                    </Card.Content>
                  </Card>
                </a>
              </li>
            );
          })}
        </ul>
      ) : null}
    </main>
  );
}
