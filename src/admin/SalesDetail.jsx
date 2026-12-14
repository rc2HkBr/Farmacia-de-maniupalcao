import React from 'react';

const brl = (cents) =>
  (Number(cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const METHOD_LABELS = {
  pix: 'Pix',
  credit_card: 'Cartão de crédito',
  debit_card: 'Cartão de débito',
  boleto: 'Boleto',
  cash: 'Dinheiro',
  dinheiro: 'Dinheiro',
  card: 'Cartão',
  outro: 'Outro',
};

const STATUS_LABELS = {
  recebido: 'Recebido',
  aprovado: 'Aprovado',
  pagamento_confirmado: 'Pagamento confirmado',
  em_conferencia_farmaceutica: 'Conferência farmacêutica',
  em_manipulacao: 'Em manipulação',
  controle_de_qualidade: 'Controle de qualidade',
  pronto_para_retirada: 'Pronto p/ retirada',
  saiu_para_entrega: 'Saiu para entrega',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

const PAY_LABELS = {
  pending: 'Aguardando',
  approved: 'Pago',
  rejected: 'Recusado',
  cancelled: 'Cancelado',
  expired: 'Expirado',
  refunded: 'Devolvido',
};

const cardStyle = { padding: '1rem', border: '1px solid var(--border-color, #e5e5e5)', background: 'var(--surface, #fff)' };

function Stat({ label, value, hint, tone }) {
  return (
    <div style={cardStyle}>
      <div style={{ fontSize: '0.75rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
        {label}
      </div>
      <div className="tabular-nums" style={{ fontSize: '1.45rem', fontWeight: 700, color: tone || 'inherit', marginTop: '0.25rem' }}>
        {value}
      </div>
      {hint ? <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{hint}</div> : null}
    </div>
  );
}

/**
 * Vendas detalhadas: quanto vendeu, quanto entrou, por dia, por forma de pagamento
 * e a lista de atendimentos (pedidos) com status de pagamento e de entrega.
 */
export function SalesDetail({ detail }) {
  if (!detail) return null;
  const t = detail.totals;
  const maxDay = Math.max(1, ...detail.by_day.map((d) => d.cents));
  const methods = Object.entries(detail.by_method).sort((a, b) => b[1].cents - a[1].cents);

  return (
    <section className="admin-panel" aria-labelledby="sales-detail-title" style={{ marginBottom: '1rem' }}>
      <h2 id="sales-detail-title" className="display-heading" style={{ fontSize: '1.35rem', marginBottom: '0.35rem' }}>
        Vendas e entradas
      </h2>
      <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
        Quanto vendeu é a soma de todos os pedidos ativos. Quanto entrou é o que já foi pago. O resto ainda precisa ser cobrado.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '0.8rem', marginBottom: '1.2rem' }}>
        <Stat label="Quanto vendeu" value={brl(t.sold_cents)} hint={`${t.total_count} atendimento(s) no total`} />
        <Stat label="Quanto entrou" value={brl(t.entered_cents)} hint={`${t.paid_count} pago(s)`} tone="var(--color-success, #15803d)" />
        <Stat label="A receber" value={brl(t.to_collect_cents)} hint={`${t.open_count} aguardando pagamento`} tone="var(--color-warning, #b45309)" />
        <Stat label="Cancelado / expirado" value={brl(t.cancelled_cents)} hint="não entra no caixa" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: '1rem', marginBottom: '1.2rem' }}>
        <div style={cardStyle}>
          <h3 style={{ fontSize: '1rem', margin: '0 0 0.6rem' }}>Últimos 14 dias (pagos)</h3>
          <div style={{ display: 'grid', gap: '0.35rem' }}>
            {detail.by_day.map((d) => (
              <div key={d.date} style={{ display: 'grid', gridTemplateColumns: '64px 1fr 110px', gap: '0.5rem', alignItems: 'center', fontSize: '0.8rem' }}>
                <span className="tabular-nums">{d.date.slice(5).split('-').reverse().join('/')}</span>
                <div style={{ background: 'var(--surface-2, #f3f4f6)', height: '10px', position: 'relative' }}>
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: `${Math.round((d.cents / maxDay) * 100)}%`,
                      background: 'var(--color-success, #15803d)',
                    }}
                  />
                </div>
                <span className="tabular-nums" style={{ textAlign: 'right' }}>
                  {brl(d.cents)} · {d.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div style={cardStyle}>
          <h3 style={{ fontSize: '1rem', margin: '0 0 0.6rem' }}>Por forma de pagamento (pagos)</h3>
          {methods.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Nenhum pagamento confirmado ainda.</p>
          ) : (
            <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '0.3rem 0' }}>Forma</th>
                  <th>Pedidos</th>
                  <th style={{ textAlign: 'right' }}>Valor</th>
                </tr>
              </thead>
              <tbody>
                {methods.map(([key, v]) => (
                  <tr key={key}>
                    <td style={{ padding: '0.3rem 0' }}>{METHOD_LABELS[key] || key}</td>
                    <td>{v.count}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{brl(v.cents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div style={{ marginTop: '0.8rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Pelo site: {detail.by_mode.online.count} pedido(s) · {brl(detail.by_mode.online.cents)}
            <br />
            Na loja (retirada/balcão): {detail.by_mode.in_person.count} pedido(s) · {brl(detail.by_mode.in_person.cents)}
          </div>
        </div>
      </div>

      <h3 style={{ fontSize: '1rem', margin: '0 0 0.6rem' }}>Atendimentos recentes</h3>
      {detail.recent_orders.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Nenhum pedido ainda.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', fontSize: '0.84rem', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color, #e5e5e5)' }}>
                <th style={{ padding: '0.4rem 0.3rem' }}>Pedido</th>
                <th>Data</th>
                <th>Cliente</th>
                <th>Forma</th>
                <th>Pagamento</th>
                <th>Andamento</th>
                <th style={{ textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {detail.recent_orders.map((o) => (
                <tr key={o.order_number} style={{ borderBottom: '1px solid var(--border-color, #eee)' }}>
                  <td style={{ padding: '0.4rem 0.3rem' }} className="tabular-nums">{o.order_number}</td>
                  <td className="tabular-nums">{new Date(o.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td>{o.customer_name || '—'}</td>
                  <td>
                    {METHOD_LABELS[o.payment_method] || o.payment_method || '—'}
                    {o.payment_mode === 'in_person' ? ' · loja' : ' · site'}
                  </td>
                  <td>{PAY_LABELS[o.payment_status] || o.payment_status}</td>
                  <td>{STATUS_LABELS[o.order_status] || o.order_status}</td>
                  <td className="tabular-nums" style={{ textAlign: 'right' }}>{brl(o.total_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
