import React, { useMemo, useState } from 'react';
import { abcCurve, priceFromMargin, marginFromPrice } from './erpLogic.js';

const brl = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = (text) => Number(String(text).replace(',', '.'));

/** Curva ABC (faturamento dos últimos 30 dias) e calculadora de margem para o cadastro. */
export function AbcPanel({ sales }) {
  const curve = useMemo(() => abcCurve(sales || []), [sales]);
  const [cost, setCost] = useState('54,00');
  const [margin, setMargin] = useState('40');
  const [price, setPrice] = useState('90,00');

  const priceCalc = (() => {
    try { return priceFromMargin(Math.round(num(cost) * 100), num(margin)); } catch { return null; }
  })();
  const marginCalc = (() => {
    try { return marginFromPrice(Math.round(num(cost) * 100), Math.round(num(price) * 100)); } catch { return null; }
  })();

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <section className="admin-panel" aria-labelledby="abc-title">
        <h2 id="abc-title" className="display-heading" style={{ fontSize: '1.3rem' }}>Curva ABC · últimos 30 dias</h2>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 0.75rem' }}>
          Vendas brutas por SKU no balcão e na loja online, antes de descontos e frete.
        </p>
        {sales && curve.length === 0 && <p>Nenhuma venda de produto registrada no período.</p>}
        {curve.length > 0 && <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Classe</th><th>Produto</th><th>Faturamento</th><th>Participação</th><th>Acumulado</th></tr></thead>
            <tbody>
              {curve.map((i) => (
                <tr key={i.sku}>
                  <td><strong>{i.class}</strong></td>
                  <td>{i.name}</td>
                  <td>{brl(i.revenue_cents)}</td>
                  <td>{(i.share * 100).toFixed(1)}%</td>
                  <td>{(i.cumulative * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
      </section>

      <section className="admin-panel" aria-labelledby="margin-title">
        <h2 id="margin-title" className="display-heading" style={{ fontSize: '1.3rem' }}>Calculadora de margem</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', alignItems: 'end' }}>
          <label>Custo (R$)<input className="admin-input" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} /></label>
          <label>Margem desejada (%)<input className="admin-input" inputMode="decimal" value={margin} onChange={(e) => setMargin(e.target.value)} /></label>
          <div><strong>Preço sugerido:</strong> {priceCalc === null ? '—' : brl(priceCalc)}</div>
          <label>Preço de venda (R$)<input className="admin-input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
          <div><strong>Margem real:</strong> {marginCalc === null ? '—' : `${marginCalc.toFixed(1)}%`}</div>
        </div>
      </section>
    </div>
  );
}
