import React, { useEffect, useMemo, useState } from 'react';
import { Button, ListBox, Select } from '@heroui/react';

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const MAX_MODEL_BYTES = 3 * 1024 * 1024;

/** Converte "129,90" ou "129.90" em centavos. Vazio vira 0. */
function toCents(text) {
  const n = Number(String(text || '').replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

function reais(cents) {
  return (Number(cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function Section({ step, title, sub, children }) {
  return (
    <section className="rg-section">
      <header className="rg-section-head">
        <span className="rg-step">{step}</span>
        <div>
          <h3>{title}</h3>
          {sub ? <p>{sub}</p> : null}
        </div>
      </header>
      {children}
    </section>
  );
}

function Field({ label, required, hint, wide, children }) {
  return (
    <div className={`rg-field${wide ? ' rg-field--wide' : ''}`}>
      <span className="rg-label">
        {label}
        {required ? <em aria-hidden="true"> *</em> : null}
      </span>
      {children}
      {hint ? <span className="rg-hint">{hint}</span> : null}
    </div>
  );
}

/**
 * Cadastro de produto em etapas claras: dados, apresentação e preço, foto e modelo 3D (opcional).
 * O envio sobe a foto e o .glb antes de gravar o produto.
 */
export function ProductRegisterForm({ categories, storeAreas, onUpload, onSave }) {
  const firstCategory = categories[0] ? String(categories[0].id) : '';
  const [form, setForm] = useState({
    name: '',
    description: '',
    category_id: firstCategory,
    store_area: 'farmacia',
    sku: '',
    model: '',
    size: '',
    color_name: '',
    stock_qty: '5',
    cost: '',
    price: '',
  });
  const [photo, setPhoto] = useState(null);
  const [model3d, setModel3d] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!photo) {
      setPhotoPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const priceCents = useMemo(() => toCents(form.price), [form.price]);
  const costCents = useMemo(() => toCents(form.cost), [form.cost]);

  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    setError('');
    if (!file) return;
    if (!['image/webp', 'image/jpeg', 'image/png'].includes(file.type)) {
      setError('A foto precisa ser WebP, JPG ou PNG.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError('A foto passa de 4 MB. Reduza o tamanho e envie de novo.');
      return;
    }
    setPhoto(file);
  };

  const pickModel = (e) => {
    const file = e.target.files?.[0];
    setError('');
    if (!file) return;
    if (!/\.glb$/i.test(file.name)) {
      setError('O modelo 3D precisa ser um arquivo .glb.');
      return;
    }
    if (file.size > MAX_MODEL_BYTES) {
      setError('O modelo 3D passa de 3 MB. Reduza a malha ou as texturas e tente de novo.');
      return;
    }
    setModel3d(file);
  };

  const reset = () => {
    setForm({ ...form, name: '', description: '', sku: '', model: '', size: '', color_name: '', stock_qty: '5', cost: '', price: '' });
    setPhoto(null);
    setModel3d(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Informe o nome do produto.');
    if (!form.category_id) return setError('Escolha a categoria.');
    if (form.sku.trim().length < 2) return setError('Informe o SKU (código de estoque).');
    if (priceCents <= 0) return setError('Informe o preço de venda.');
    try {
      let image_url = '';
      let model_3d_url = '';
      if (photo) {
        setBusy('Enviando a foto…');
        image_url = await onUpload(photo, 'image');
      }
      if (model3d) {
        setBusy('Enviando o modelo 3D…');
        model_3d_url = await onUpload(model3d, 'model');
      }
      setBusy('Cadastrando o produto…');
      await onSave({
        name: form.name.trim(),
        description: form.description.trim(),
        category_id: Number(form.category_id),
        store_area: form.store_area,
        sku: form.sku.trim().toUpperCase(),
        model: form.model.trim(),
        size: form.size.trim() || '60 cápsulas',
        color_name: form.color_name.trim() || 'Frasco',
        stock_qty: Math.max(0, Math.round(Number(form.stock_qty || 0))),
        cost_cents: costCents,
        price_cents: priceCents,
        image_url,
        model_3d_url,
      });
      reset();
    } catch (err) {
      setError(err.message || 'Não foi possível cadastrar o produto.');
    } finally {
      setBusy('');
    }
  };

  return (
    <form className="rg" onSubmit={submit} id="adm-new-product" aria-label="Cadastrar produto">
      <Section step="1" title="Dados do produto" sub="O que o cliente vê na loja.">
        <div className="rg-grid">
          <Field label="Nome do produto" required wide>
            <input className="admin-input" value={form.name} onChange={set('name')} placeholder="Ex.: Metabolismo Ativo" />
          </Field>
          <Field label="Descrição" wide hint="Uma ou duas frases sobre o produto. Aparece na página do produto.">
            <textarea
              className="admin-input rg-textarea"
              rows={3}
              value={form.description}
              onChange={set('description')}
              placeholder="Ex.: Fórmula com ativos termogênicos para apoiar o metabolismo."
            />
          </Field>
          <Field label="Categoria" required>
            <select className="admin-input" value={form.category_id} onChange={set('category_id')}>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Área da loja">
            <select className="admin-input" value={form.store_area} onChange={set('store_area')}>
              {storeAreas.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </Field>
        </div>
      </Section>

      <Section step="2" title="Apresentação, estoque e preço" sub="Os códigos internos ficam só no painel.">
        <div className="rg-grid">
          <Field label="SKU (código de estoque)" required hint="Único. Ex.: COL-MET-60">
            <input className="admin-input" value={form.sku} onChange={set('sku')} placeholder="COL-MET-60" />
          </Field>
          <Field label="Modelo" hint="Nome comercial que o cliente procura.">
            <input className="admin-input" value={form.model} onChange={set('model')} placeholder="Ex.: Metabolismo Ativo 60" />
          </Field>
          <Field label="Apresentação">
            <input className="admin-input" value={form.size} onChange={set('size')} placeholder="Ex.: 60 cápsulas" />
          </Field>
          <Field label="Embalagem">
            <input className="admin-input" value={form.color_name} onChange={set('color_name')} placeholder="Ex.: Pote" />
          </Field>
          <Field label="Estoque inicial" hint="Quantidade em unidades.">
            <input className="admin-input" type="number" min="0" inputMode="numeric" value={form.stock_qty} onChange={set('stock_qty')} />
          </Field>
          <Field label="Custo" hint={costCents ? `= ${reais(costCents)}` : 'Ex.: 40,00'}>
            <input className="admin-input" inputMode="decimal" value={form.cost} onChange={set('cost')} placeholder="0,00" />
          </Field>
          <Field label="Preço de venda" required hint={priceCents ? `= ${reais(priceCents)}` : 'Ex.: 89,90'}>
            <input className="admin-input" inputMode="decimal" value={form.price} onChange={set('price')} placeholder="0,00" />
          </Field>
        </div>
      </Section>

      <Section step="3" title="Foto do produto" sub="Foto de frente, fundo claro. WebP, JPG ou PNG, até 4 MB.">
        <div className="rg-media">
          <div className="rg-preview">
            {photoPreview ? <img src={photoPreview} alt="Pré-visualização da foto" /> : <span>Sem foto</span>}
          </div>
          <label className="rg-drop">
            <input type="file" accept="image/webp,image/jpeg,image/png" onChange={pickPhoto} />
            <strong>{photo ? photo.name : 'Escolher foto'}</strong>
            <span>{photo ? 'Trocar a foto' : 'Clique para selecionar'}</span>
          </label>
        </div>
      </Section>

      <Section step="4" title="Modelo 3D (opcional)" sub="Arquivo .glb com até 3 MB. Se não tiver, o produto aparece só com a foto.">
        <div className="rg-media">
          <div className="rg-preview rg-preview--3d">
            <span>{model3d ? '3D' : 'Sem 3D'}</span>
          </div>
          <label className="rg-drop">
            <input type="file" accept=".glb,model/gltf-binary" onChange={pickModel} />
            <strong>{model3d ? model3d.name : 'Escolher modelo .glb'}</strong>
            <span>{model3d ? `${(model3d.size / 1024 / 1024).toFixed(2)} MB` : 'Clique para selecionar'}</span>
          </label>
        </div>
      </Section>

      {error ? (
        <p className="rg-error" role="alert">{error}</p>
      ) : null}

      <div className="rg-footer">
        <span className="rg-status" aria-live="polite">{busy}</span>
        <Button type="submit" variant="primary" isDisabled={Boolean(busy)} className="rounded-sm font-semibold">
          Cadastrar produto
        </Button>
      </div>
    </form>
  );
}
