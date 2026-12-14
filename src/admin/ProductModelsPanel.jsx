import React, { useMemo, useRef, useState } from 'react';
import { Button } from '@heroui/react';
import { Plus, ArrowRotateRight, TrashBin } from '@gravity-ui/icons';

const MAX_MODEL_BYTES = 3 * 1024 * 1024;

/** Lista de produtos com o status do modelo 3D e as ações de enviar, trocar e remover. */
export function ProductModelsPanel({ products, onUpload, onRemove }) {
  const [filter, setFilter] = useState('todos');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const inputs = useRef({});

  const withModel = products.filter((p) => p.model_3d_url).length;
  const visible = useMemo(() => {
    if (filter === 'com') return products.filter((p) => p.model_3d_url);
    if (filter === 'sem') return products.filter((p) => !p.model_3d_url);
    return products;
  }, [products, filter]);

  const pick = (product) => async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setError('');
    if (!file) return;
    if (!/\.glb$/i.test(file.name)) return setError('O modelo 3D precisa ser um arquivo .glb.');
    if (file.size > MAX_MODEL_BYTES) return setError('O modelo 3D passa de 3 MB. Reduza a malha ou as texturas e tente de novo.');
    setBusyId(product.id);
    try {
      await onUpload(product, file);
    } catch (err) {
      setError(err.message || 'Não foi possível enviar o modelo.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (product) => {
    if (!window.confirm(`Remover o modelo 3D de ${product.name}? A foto continua no site.`)) return;
    setBusyId(product.id);
    try {
      await onRemove(product);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="pm">
      <div className="pm-toolbar">
        <div className="pm-filters" role="group" aria-label="Filtrar produtos">
          {[
            { id: 'todos', label: `Todos (${products.length})` },
            { id: 'com', label: `Com 3D (${withModel})` },
            { id: 'sem', label: `Sem 3D (${products.length - withModel})` },
          ].map((f) => (
            <Button
              key={f.id}
              size="sm"
              variant={filter === f.id ? 'primary' : 'outline'}
              aria-pressed={filter === f.id}
              onPress={() => setFilter(f.id)}
            >
              {f.label}
            </Button>
          ))}
        </div>
        <p className="pm-hint">Arquivos .glb de até 3 MB. Produtos sem 3D continuam com a foto.</p>
      </div>

      {error ? <p className="pm-error" role="alert">{error}</p> : null}

      {visible.length ? (
        <ul className="pm-list">
          {visible.map((p) => {
            const photo = (p.images || []).find((i) => i.view_type === 'frente') || (p.images || [])[0];
            const has = Boolean(p.model_3d_url);
            const busy = busyId === p.id;
            return (
              <li key={p.id} className={`pm-row${has ? ' has-3d' : ''}`}>
                <div className="pm-thumb">
                  {photo?.url_thumb || photo?.url_card ? (
                    <img src={photo.url_thumb || photo.url_card} alt="" loading="lazy" />
                  ) : (
                    <span>Sem foto</span>
                  )}
                </div>
                <div className="pm-info">
                  <strong>{p.name}</strong>
                  <span className={`pm-status${has ? ' is-on' : ''}`}>
                    {has ? 'Modelo 3D cadastrado' : 'Sem modelo 3D'}
                  </span>
                </div>
                <div className="pm-actions">
                  <input
                    ref={(el) => (inputs.current[p.id] = el)}
                    type="file"
                    accept=".glb,model/gltf-binary"
                    hidden
                    onChange={pick(p)}
                  />
                  <Button
                    size="sm"
                    variant={has ? 'outline' : 'primary'}
                    isDisabled={busy}
                    onPress={() => inputs.current[p.id]?.click()}
                  >
                    {has ? <ArrowRotateRight /> : <Plus />}
                    {busy ? 'Enviando…' : has ? 'Trocar modelo' : 'Enviar .glb'}
                  </Button>
                  {has ? (
                    <Button size="sm" variant="ghost" isDisabled={busy} onPress={() => remove(p)}>
                      <TrashBin />
                      Remover
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="pm-empty">Nenhum produto nesse filtro.</p>
      )}
    </div>
  );
}
