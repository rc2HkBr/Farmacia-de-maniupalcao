import React, { useEffect, useState } from 'react';
import { Modal } from '@heroui/react';
import { brand } from '../config/brand.js';

function toReais(cents) {
  return (Number(cents || 0) / 100).toFixed(2);
}

function toCents(value) {
  const normalized = String(value ?? '').replace(',', '.');
  return Math.max(0, Math.round(Number(normalized) * 100) || 0);
}

export function ProductEditModal({ product, onClose, onSave }) {
  const [name, setName] = useState('');
  const [mode, setMode] = useState('pronta_entrega_unai');
  const [variants, setVariants] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!product) return;
    setName(product.name || '');
    setMode(product.default_stock_mode || 'pronta_entrega_unai');
    setVariants(
      (product.variants || []).map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        size: variant.size,
        color_name: variant.color_name,
        stock_qty: String(variant.stock_qty ?? 0),
        cost: toReais(variant.cost_cents),
        price: toReais(variant.price_cents),
      }))
    );
    setError('');
  }, [product]);

  const updateVariant = (id, field, value) => {
    setVariants((current) =>
      current.map((variant) => (variant.id === id ? { ...variant, [field]: value } : variant))
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!product) return;
    setSaving(true);
    setError('');
    try {
      await onSave({
        id: Number(product.id),
        name: name.trim(),
        default_stock_mode: mode,
        variants: variants.map((variant) => ({
          id: Number(variant.id),
          stock_qty: Math.max(0, Math.round(Number(variant.stock_qty) || 0)),
          cost_cents: toCents(variant.cost),
          price_cents: Math.max(100, toCents(variant.price)),
          stock_mode: mode,
        })),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Não foi possível salvar as alterações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(product)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Modal.Backdrop>
        <Modal.Container size="lg" placement="center">
          <Modal.Dialog className="admin-product-modal">
            <form onSubmit={handleSubmit} className="admin-product-form">
              <Modal.Header className="admin-product-modal__head">
                <div>
                  <span className="admin-product-modal__eyebrow">Estoque, custo e preço</span>
                  <Modal.Heading className="admin-product-modal__title">
                    {product?.name || 'Editar produto'}
                  </Modal.Heading>
                </div>
                <Modal.CloseTrigger aria-label="Fechar edição do produto" />
              </Modal.Header>

              <Modal.Body className="admin-product-modal__body">
                {error ? (
                  <p className="admin-form-error" role="alert">
                    {error}
                  </p>
                ) : null}

                <div className="admin-product-fields">
                  <label className="admin-field">
                    <span>Nome do produto</span>
                    <input
                      className="admin-input"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </label>

                  <label className="admin-field">
                    <span>Modalidade</span>
                    <select
                      className="admin-select"
                      value={mode}
                      onChange={(event) => setMode(event.target.value)}
                    >
                      <option value="pronta_entrega_unai">Pronta entrega {brand.address.city}</option>
                      <option value="dropshipping">Dropshipping fornecedor</option>
                    </select>
                  </label>
                </div>

                <div className="admin-variant-editor-wrap">
                  <table className="admin-table admin-variant-editor">
                    <thead>
                      <tr>
                        <th>SKU / apresentação</th>
                        <th>Estoque</th>
                        <th>Custo (R$)</th>
                        <th>Preço (R$)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {variants.length ? (
                        variants.map((variant) => (
                          <tr key={variant.id}>
                            <td data-label="Variação">
                              <strong>{variant.sku}</strong>
                              <span>
                                {variant.color_name} · {variant.size}
                              </span>
                            </td>
                            <td data-label="Estoque">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                className="admin-input admin-input--compact"
                                value={variant.stock_qty}
                                onChange={(event) =>
                                  updateVariant(variant.id, 'stock_qty', event.target.value)
                                }
                                aria-label={`Estoque de ${variant.sku}`}
                              />
                            </td>
                            <td data-label="Custo (R$)">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="admin-input admin-input--compact"
                                value={variant.cost}
                                onChange={(event) =>
                                  updateVariant(variant.id, 'cost', event.target.value)
                                }
                                aria-label={`Custo de ${variant.sku}`}
                              />
                            </td>
                            <td data-label="Preço (R$)">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="admin-input admin-input--compact"
                                value={variant.price}
                                onChange={(event) =>
                                  updateVariant(variant.id, 'price', event.target.value)
                                }
                                aria-label={`Preço de ${variant.sku}`}
                              />
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4}>Este produto ainda não tem variações cadastradas.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="admin-product-modal__hint">
                  Estoque zerado marca a variação como esgotada automaticamente na loja.
                </p>
              </Modal.Body>

              <Modal.Footer className="admin-product-modal__footer">
                <button type="button" className="admin-modal-btn" onClick={onClose} disabled={saving}>
                  Cancelar
                </button>
                <button type="submit" className="admin-modal-btn admin-modal-btn--primary" disabled={saving}>
                  {saving ? 'Salvando…' : 'Salvar alterações'}
                </button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
