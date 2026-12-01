import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PAYMENT_METHODS, cartTotals, cashChange } from './erpLogic.js';

const brl = (cents) => (Number(cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const parseBRL = (text) => Math.max(0, Math.round(Number(String(text || '').replace(',', '.')) * 100) || 0);

async function pdvFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro HTTP ${res.status}`);
  }
  return data;
}

/**
 * Frente de caixa (PDV) integrada ao Postgres via /api/admin/pdv.
 * Atalhos: F2 busca · F4 remove último item · F8 desconto · F10 finaliza.
 */
export function PdvPanel() {
  const [session, setSession] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [busy, setBusy] = useState(false);

  const [cart, setCart] = useState([]);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [discount, setDiscount] = useState('');
  const [payment, setPayment] = useState('dinheiro');
  const [received, setReceived] = useState('');

  const [opening, setOpening] = useState('100,00');
  const [counted, setCounted] = useState('');
  const [closingSummary, setClosingSummary] = useState(null);

  const [movKind, setMovKind] = useState('suprimento');
  const [movAmount, setMovAmount] = useState('');
  const [movReason, setMovReason] = useState('');

  const [sales, setSales] = useState([]);
  const [message, setMessage] = useState({ type: '', text: '' });
  const inputRef = useRef(null);

  const focusSearch = useCallback(() => setTimeout(() => inputRef.current?.focus(), 0), []);

  const loadSession = useCallback(async () => {
    setLoadingSession(true);
    try {
      const data = await pdvFetch('/api/admin/pdv');
      setSession(data.session || null);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
    inputRef.current?.focus();
  }, [loadSession]);

  const totals = useMemo(() => cartTotals(cart, parseBRL(discount)), [cart, discount]);
  const change = payment === 'dinheiro' && received ? safeChange(totals.total, parseBRL(received)) : null;

  const addVariantToCart = useCallback((variant) => {
    if (!session) {
      setMessage({ type: 'error', text: 'Abra o caixa antes de vender.' });
      return;
    }
    const available = Number(variant.stock_qty ?? 0);
    if (available <= 0) {
      setMessage({ type: 'error', text: `Estoque insuficiente para ${variant.product_name} (${variant.sku}).` });
      return;
    }
    const label = `${variant.product_name} ${variant.color_name || ''} ${variant.size || ''}`.trim();
    let blocked = false;
    setCart((prev) => {
      const idx = prev.findIndex((item) =>
        variant.prescription_protocol
          ? item.prescription_protocol === variant.prescription_protocol
          : item.variant_id === variant.variant_id
      );
      if (idx >= 0) {
        const nextQty = prev[idx].qty + 1;
        if (nextQty > available) {
          blocked = true;
          return prev;
        }
        return prev.map((item, i) => (i === idx ? { ...item, qty: nextQty } : item));
      }
      return [
        ...prev,
        {
          variant_id: variant.variant_id,
          prescription_protocol: variant.prescription_protocol || '',
          sku: variant.sku,
          name: label,
          unit_cents: Number(variant.price_cents),
          stock_qty: available,
          qty: 1,
        },
      ];
    });
    if (blocked) {
      setMessage({ type: 'error', text: `Estoque máximo atingido para ${label} (${available} un.).` });
    } else {
      setMessage({ type: 'ok', text: `${label} adicionado.` });
      setQuery('');
      setSearchResults([]);
    }
    focusSearch();
  }, [session, focusSearch]);

  const scan = async (text) => {
    const term = String(text || '').trim();
    if (!term) return;
    if (!session) {
      setMessage({ type: 'error', text: 'Abra o caixa antes de vender.' });
      return;
    }
    setBusy(true);
    try {
      const data = await pdvFetch(`/api/admin/pdv?action=search&q=${encodeURIComponent(term)}`);
      const items = data.items || [];
      if (!items.length) {
        setSearchResults([]);
        setMessage({ type: 'error', text: `Produto não encontrado: “${term}”.` });
        return;
      }
      const upper = term.toUpperCase();
      const exact = items.find((i) => i.ean === term || String(i.sku || '').toUpperCase() === upper);
      if (exact || items.length === 1) {
        addVariantToCart(exact || items[0]);
      } else {
        setSearchResults(items);
        setMessage({ type: 'ok', text: `${items.length} variações encontradas. Selecione abaixo.` });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const removeLast = useCallback(() => {
    setCart((c) => {
      if (!c.length) return c;
      const last = c[c.length - 1];
      return last.qty > 1 ? [...c.slice(0, -1), { ...last, qty: last.qty - 1 }] : c.slice(0, -1);
    });
    focusSearch();
  }, [focusSearch]);

  const finalize = useCallback(async () => {
    if (busy) return;
    if (!session) return setMessage({ type: 'error', text: 'Caixa fechado. Abra o caixa para vender.' });
    if (!cart.length) return setMessage({ type: 'error', text: 'A venda está vazia.' });
    const receivedCents = payment === 'dinheiro' ? parseBRL(received) : totals.total;
    if (payment === 'dinheiro') {
      try {
        cashChange(totals.total, receivedCents);
      } catch (err) {
        return setMessage({ type: 'error', text: err.message });
      }
    }

    setBusy(true);
    try {
      const data = await pdvFetch('/api/admin/pdv', {
        method: 'POST',
        body: JSON.stringify({
          action: 'sale',
          items: cart.map((i) => ({
            variant_id: i.variant_id,
            prescription_protocol: i.prescription_protocol || '',
            qty: i.qty,
          })),
          discount_cents: totals.discount,
          payment,
          received_cents: receivedCents,
        }),
      });
      const sale = data.sale;
      setSales((prev) => [
        {
          id: sale.id,
          at: new Date(sale.created_at || Date.now()).toLocaleTimeString('pt-BR'),
          payment: sale.payment_method,
          total: sale.total_cents,
          change: sale.change_cents,
        },
        ...prev,
      ]);
      setCart([]);
      setDiscount('');
      setReceived('');
      setSearchResults([]);
      setMessage({
        type: 'ok',
        text: `Venda #${sale.id} registrada.${sale.change_cents ? ` Troco: ${brl(sale.change_cents)}` : ''}`,
      });
      focusSearch();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }, [busy, session, cart, payment, received, totals, focusSearch]);

  const handleOpenCash = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await pdvFetch('/api/admin/pdv', {
        method: 'POST',
        body: JSON.stringify({ action: 'open', fund_cents: parseBRL(opening) }),
      });
      setSession(data.session);
      setClosingSummary(null);
      setMessage({ type: 'ok', text: `Caixa #${data.session.id} aberto com fundo de ${brl(data.session.opening_cents)}.` });
      focusSearch();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleCloseCash = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await pdvFetch('/api/admin/pdv', {
        method: 'POST',
        body: JSON.stringify({ action: 'close', counted_cents: parseBRL(counted) }),
      });
      setClosingSummary(data.session);
      setSession(null);
      setCounted('');
      setCart([]);
      setMessage({ type: 'ok', text: `Caixa #${data.session.id} fechado.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleMovement = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const data = await pdvFetch('/api/admin/pdv', {
        method: 'POST',
        body: JSON.stringify({
          action: 'movement',
          kind: movKind,
          amount_cents: parseBRL(movAmount),
          reason: movReason,
        }),
      });
      setMovAmount('');
      setMovReason('');
      setMessage({
        type: 'ok',
        text: `${data.movement.kind === 'sangria' ? 'Sangria' : 'Suprimento'} de ${brl(data.movement.amount_cents)} registrado.`,
      });
      focusSearch();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F2') { e.preventDefault(); inputRef.current?.focus(); }
      if (e.key === 'F4') { e.preventDefault(); removeLast(); }
      if (e.key === 'F8') { e.preventDefault(); document.getElementById('pdv-discount')?.focus(); }
      if (e.key === 'F10') { e.preventDefault(); finalize(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [removeLast, finalize]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 360px', gap: '1rem', alignItems: 'start' }}>
      <section className="admin-panel" aria-label="Venda atual">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <h2 className="display-heading" style={{ fontSize: '1.3rem' }}>Frente de caixa</h2>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: session ? 'var(--color-success, #1f7a4d)' : 'var(--text-secondary)' }}>
            {loadingSession ? 'Verificando caixa...' : session ? `● Caixa #${session.id} aberto` : '○ Caixa fechado'}
          </span>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); scan(query); }} style={{ marginTop: '0.75rem' }}>
          <label htmlFor="pdv-search" style={{ fontSize: '0.8rem', fontWeight: 700 }}>Código de barras, SKU, nome ou orçamento RX-... (F2)</label>
          <input
            id="pdv-search"
            ref={inputRef}
            className="admin-input"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ fontSize: '1.15rem', padding: '0.8rem 0.9rem' }}
            placeholder="Bipe o produto, digite RX-XXXXXXXX ou nome e pressione Enter"
          />
        </form>

        {searchResults.length > 0 ? (
          <div style={{ marginTop: '0.5rem', border: '1px solid var(--border-subtle)', borderRadius: '0.5rem', overflow: 'hidden' }}>
            {searchResults.map((v) => (
              <button
                key={v.prescription_protocol || v.variant_id}
                type="button"
                onClick={() => addVariantToCart(v)}
                style={{
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.55rem 0.75rem',
                  background: 'var(--bg-elevated)',
                  border: 0,
                  borderBottom: '1px solid var(--border-subtle)',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <span>
                  <strong>{v.product_name}</strong> · {v.color_name} {v.size} <small>({v.sku})</small>
                </span>
                <span>
                  <strong>{brl(v.price_cents)}</strong> · <small>Est: {v.stock_qty}</small>
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {message.text ? (
          <p role="status" style={{ margin: '0.6rem 0', color: message.type === 'error' ? 'var(--color-danger, #b4152b)' : 'var(--color-success, #1f7a4d)', fontWeight: 600 }}>
            {message.text}
          </p>
        ) : null}

        <div className="admin-table-wrap" style={{ marginTop: '0.75rem' }}>
          <table className="admin-table">
            <thead><tr><th>Item</th><th>Qtd</th><th>Unit.</th><th>Subtotal</th></tr></thead>
            <tbody>
              {cart.length === 0 ? (
                <tr><td colSpan={4} style={{ color: 'var(--text-secondary)' }}>Nenhum item na venda.</td></tr>
              ) : cart.map((i) => (
                <tr key={i.variant_id}><td>{i.name}</td><td>{i.qty}</td><td>{brl(i.unit_cents)}</td><td>{brl(i.unit_cents * i.qty)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: '1rem', display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
          <div>Subtotal: <strong>{brl(totals.subtotal)}</strong></div>
          <div>Desconto: <strong>{brl(totals.discount)}</strong></div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800 }}>Total: {brl(totals.total)}</div>
        </div>
      </section>

      <section className="admin-panel" aria-label="Pagamento e caixa">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginTop: 0 }}>Pagamento</h3>
        <div style={{ display: 'grid', gap: '0.6rem' }}>
          <label>Desconto em R$ (F8)
            <input id="pdv-discount" className="admin-input" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0,00" />
          </label>
          <label>Forma de pagamento
            <select className="admin-select" value={payment} onChange={(e) => setPayment(e.target.value)}>
              {PAYMENT_METHODS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          {payment === 'dinheiro' ? (
            <>
              <label>Valor recebido em R$
                <input className="admin-input" inputMode="decimal" value={received} onChange={(e) => setReceived(e.target.value)} placeholder="0,00" />
              </label>
              <div style={{ fontWeight: 700 }}>Troco: {change === null ? '—' : brl(change)}</div>
            </>
          ) : null}
          <button type="button" className="btn btn-primary" onClick={finalize} disabled={busy || !cart.length || !session}>
            {busy ? 'Processando...' : 'Finalizar venda (F10)'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={removeLast} disabled={busy || !cart.length}>
            Remover último item (F4)
          </button>
        </div>

        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginTop: '1.25rem' }}>Turno do caixa</h3>
        {!session ? (
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            <label>Fundo de troco (R$)
              <input className="admin-input" inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} />
            </label>
            <button type="button" className="btn btn-primary" onClick={handleOpenCash} disabled={busy || loadingSession}>
              Abrir caixa
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <form onSubmit={handleMovement} style={{ display: 'grid', gap: '0.45rem', padding: '0.65rem', border: '1px solid var(--border-subtle)', borderRadius: '0.5rem' }}>
              <strong style={{ fontSize: '0.85rem' }}>Movimentação (Sangria / Suprimento)</strong>
              <select className="admin-select" value={movKind} onChange={(e) => setMovKind(e.target.value)}>
                <option value="suprimento">Suprimento (+)</option>
                <option value="sangria">Sangria (-)</option>
              </select>
              <input className="admin-input" inputMode="decimal" value={movAmount} onChange={(e) => setMovAmount(e.target.value)} placeholder="Valor em R$" />
              <input className="admin-input" value={movReason} onChange={(e) => setMovReason(e.target.value)} placeholder="Motivo (ex.: troco, pagamento)" />
              <button type="submit" className="btn btn-ghost" disabled={busy}>Registrar movimento</button>
            </form>

            <div style={{ display: 'grid', gap: '0.45rem' }}>
              <label>Valor contado na gaveta (R$)
                <input className="admin-input" inputMode="decimal" value={counted} onChange={(e) => setCounted(e.target.value)} placeholder="0,00" />
              </label>
              <button type="button" className="btn btn-ghost" onClick={handleCloseCash} disabled={busy}>
                Fechar caixa
              </button>
            </div>
          </div>
        )}

        {closingSummary ? (
          <div style={{ marginTop: '0.75rem', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-subtle)', fontSize: '0.85rem', display: 'grid', gap: '0.2rem' }}>
            <strong>Resumo do fechamento (#{closingSummary.id})</strong>
            <span>Esperado: <strong>{brl(closingSummary.expected_cents)}</strong></span>
            <span>Contado: <strong>{brl(closingSummary.counted_cents)}</strong></span>
            <span style={{ color: closingSummary.difference_cents < 0 ? 'var(--color-danger, #b4152b)' : 'var(--color-success, #1f7a4d)' }}>
              Diferença (quebra): <strong>{brl(closingSummary.difference_cents)}</strong>
            </span>
          </div>
        ) : null}

        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginTop: '1.25rem' }}>Vendas desta sessão</h3>
        <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.85rem' }}>
          {sales.length === 0 ? <li style={{ color: 'var(--text-secondary)' }}>Nenhuma venda ainda.</li> : null}
          {sales.map((s) => (
            <li key={s.id}>
              #{s.id} · {s.at} · {brl(s.total)} · {PAYMENT_METHODS.find((m) => m.id === s.payment)?.label || s.payment}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function safeChange(total, received) {
  try {
    return cashChange(total, received);
  } catch {
    return null;
  }
}
