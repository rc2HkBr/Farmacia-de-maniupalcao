import React, { useEffect, useState } from 'react';
import { brand } from '../config/brand.js';

const STATUS_LABEL = {
  autorizado: 'Autorizada',
  processando_autorizacao: 'Em processamento',
  erro_autorizacao: 'Rejeitada',
  denegado: 'Denegada',
  cancelado: 'Cancelada',
  cancelamento_solicitado: 'Cancelamento solicitado',
};

const brl = (cents) => (Number(cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Erro ${res.status}`), { errors: data.errors });
  return data;
}

/**
 * Nota fiscal (NF-e) — opcional. Quando desligada, o painel só mostra a chave de ativação.
 */
export function FiscalPanel() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [justificativa, setJustificativa] = useState('');

  const load = async () => {
    try {
      const res = await api('GET', '/api/admin/nfe');
      setData(res);
      setForm((f) => f || res.settings);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (type, text) => setMsg({ type, text });

  const saveSettings = async (e) => {
    e.preventDefault();
    setBusy('save');
    try {
      await api('POST', '/api/admin/nfe', { action: 'save_settings', settings: form });
      flash('success', 'Configuração fiscal salva.');
      await load();
    } catch (err) {
      flash('error', err.message);
    } finally {
      setBusy('');
    }
  };

  const openPreview = async (order) => {
    setSelected(order);
    setPreview(null);
    setJustificativa('');
    try {
      const res = await api('GET', `/api/admin/nfe?action=preview&order_id=${order.id}`);
      setPreview(res);
    } catch (err) {
      flash('error', err.message);
    }
  };

  const run = async (action, extra = {}) => {
    setBusy(action);
    try {
      const res = await api('POST', '/api/admin/nfe', { action, order_id: selected.id, ...extra });
      flash(res.nfe?.status === 'erro_autorizacao' ? 'error' : 'success',
        res.nfe?.status === 'erro_autorizacao'
          ? `SEFAZ recusou: ${res.nfe.mensagem || 'veja o motivo'}`
          : `${STATUS_LABEL[res.nfe?.status] || 'Atualizado'}${res.nfe?.numero ? ` · nº ${res.nfe.numero}` : ''}`);
      await load();
      await openPreview({ id: selected.id });
    } catch (err) {
      flash('error', err.message + (err.errors ? ` (${err.errors.length} pendência(s))` : ''));
    } finally {
      setBusy('');
    }
  };

  if (!data || !form) {
    return <section className="admin-panel">{msg.text || 'Carregando configuração fiscal…'}</section>;
  }

  return (
    <>
      <section className="admin-panel" aria-labelledby="fiscal-settings-title">
        <h2 id="fiscal-settings-title" className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.35rem' }}>
          Nota fiscal eletrônica (NF-e)
        </h2>
        <p style={{ margin: '0 0 0.9rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          Opcional. Enquanto estiver desligada, o site e os pedidos funcionam normalmente. Ao ligar, cada nota
          passa por uma conferência antes de ser enviada à SEFAZ. Use o ambiente de <strong>homologação</strong> para testar.
        </p>

        <details style={{ margin: '0 0 1rem', maxWidth: '720px' }} open>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Como ativar a nota fiscal (passo a passo)</summary>
          <ol style={{ margin: '0.6rem 0 0', paddingLeft: '1.3rem', display: 'grid', gap: '0.5rem', fontSize: '0.86rem', lineHeight: 1.5 }}>
            <li>
              <strong>Tenha em mãos:</strong> CNPJ ativo da empresa, inscrição estadual, e o certificado digital A1
              (arquivo .pfx) da empresa. Sem o certificado a SEFAZ não aceita a nota.
            </li>
            <li>
              <strong>Crie a conta na Focus NFe</strong> (focusnfe.com.br). Cadastre a empresa, envie o certificado A1
              e copie o <em>token</em> de homologação na área de integração da conta.
            </li>
            <li>
              <strong>Guarde o token na Vercel</strong>, não aqui: projeto {brand.name} → Settings → Environment Variables,
              nome <code>NFE_API_TOKEN</code>. Depois faça um novo deploy.
            </li>
            <li>
              <strong>Preencha os dados acima:</strong> razão social, CNPJ (só números), inscrição estadual, UF da empresa
              e a série (use 1 se for a primeira nota).
            </li>
            <li>
              <strong>Deixe o ambiente em “Homologação (testes)”</strong> e clique em <em>Salvar configuração</em>.
            </li>
            <li>
              <strong>Marque “Ativar emissão de NF-e”</strong> e salve de novo. A lista de pedidos pagos aparece abaixo.
            </li>
            <li>
              <strong>Teste com um pedido:</strong> clique em <em>Conferir</em>. Se aparecer alguma pendência em vermelho,
              corrija o produto (NCM) ou o pedido e confira de novo. Quando estiver “pronto para emitir”, clique em
              <em>Emitir NF-e</em>. Em homologação a nota não tem valor fiscal, serve só para testar.
            </li>
            <li>
              <strong>Só então passe para “Produção (notas válidas)”.</strong> Antes disso, peça ao contador para conferir
              os NCMs e a tributação do Simples Nacional. Notas emitidas em produção são válidas e não se apagam.
            </li>
          </ol>
          <p style={{ margin: '0.7rem 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Cancelamento: só é possível em nota já autorizada, com justificativa de pelo menos 15 caracteres.
          </p>
        </details>

        <form onSubmit={saveSettings} style={{ display: 'grid', gap: '0.7rem', maxWidth: '640px' }}>
          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 600 }}>
            <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
            Ativar emissão de NF-e
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.6rem' }}>
            <label>Razão social<input className="admin-input" value={form.legal_name} onChange={(e) => setForm({ ...form, legal_name: e.target.value })} /></label>
            <label>CNPJ (só números)<input className="admin-input" inputMode="numeric" value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} /></label>
            <label>Inscrição estadual<input className="admin-input" value={form.state_registration} onChange={(e) => setForm({ ...form, state_registration: e.target.value })} /></label>
            <label>UF da empresa<input className="admin-input" maxLength={2} value={form.uf} onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })} /></label>
            <label>Série da NF-e<input className="admin-input" type="number" min={1} value={form.nfe_series} onChange={(e) => setForm({ ...form, nfe_series: e.target.value })} /></label>
            <label>Ambiente
              <select className="admin-select" value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })}>
                <option value="homologacao">Homologação (testes)</option>
                <option value="producao">Produção (notas válidas)</option>
              </select>
            </label>
          </div>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Regime tributário: Simples Nacional. O token da Focus NFe fica nas variáveis de ambiente (NFE_API_TOKEN), nunca aqui.
          </p>
          <div>
            <button type="submit" className="btn btn-primary" disabled={busy === 'save'}>
              {busy === 'save' ? 'Salvando…' : 'Salvar configuração'}
            </button>
          </div>
        </form>
      </section>

      {msg.text ? (
        <div role="status" style={{ marginBottom: '1rem', fontSize: '0.9rem', color: msg.type === 'error' ? 'var(--color-danger, #b4152b)' : 'var(--color-success, #1f7a4d)' }}>
          {msg.text}
        </div>
      ) : null}

      {!data.settings.enabled ? (
        <section className="admin-panel">
          <p style={{ margin: 0 }}>A emissão está desligada. Ative acima quando quiser usar.</p>
        </section>
      ) : (
        <section className="admin-panel" aria-labelledby="fiscal-orders-title">
          <h2 id="fiscal-orders-title" className="display-heading" style={{ fontSize: '1.2rem', marginBottom: '0.6rem' }}>
            Pedidos pagos
          </h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>NF-e</th><th>Ação</th></tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id}>
                    <td>{o.order_number}</td>
                    <td>{o.customer_name}</td>
                    <td>{brl(o.total_cents)}</td>
                    <td>{STATUS_LABEL[o.nfe_status] || 'Não emitida'}{o.nfe_number ? ` · nº ${o.nfe_number}` : ''}</td>
                    <td><button type="button" className="btn btn-ghost" onClick={() => openPreview(o)}>Conferir</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selected && preview ? (
        <section className="admin-panel" aria-labelledby="fiscal-preview-title">
          <h2 id="fiscal-preview-title" className="display-heading" style={{ fontSize: '1.2rem' }}>
            Conferência · {preview.order_number}
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Ambiente: <strong>{preview.environment === 'producao' ? 'PRODUÇÃO' : 'homologação'}</strong> · Situação: {STATUS_LABEL[preview.nfe_status] || 'não emitida'}
          </p>

          {preview.errors.length ? (
            <div role="alert" style={{ color: 'var(--color-danger, #b4152b)', marginBottom: '0.8rem' }}>
              <strong>Corrija antes de emitir:</strong>
              <ul>{preview.errors.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          ) : (
            <p style={{ color: 'var(--color-success, #1f7a4d)', fontWeight: 600 }}>Dados conferidos. Pronto para emitir.</p>
          )}

          {preview.payload ? (
            <details style={{ marginBottom: '0.8rem' }}>
              <summary>Ver dados que serão enviados</summary>
              <pre style={{ fontSize: '0.75rem', overflow: 'auto', maxHeight: '260px' }}>{JSON.stringify(preview.payload, null, 2)}</pre>
            </details>
          ) : null}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            {preview.ready && preview.nfe_status !== 'autorizado' ? (
              <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => run('emit')}>
                {busy === 'emit' ? 'Emitindo…' : 'Emitir NF-e'}
              </button>
            ) : null}
            {preview.nfe_status && preview.nfe_status !== 'autorizado' ? (
              <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => run('consult')}>
                Consultar situação
              </button>
            ) : null}
          </div>

          {preview.nfe_status === 'autorizado' ? (
            <div style={{ marginTop: '1rem', display: 'grid', gap: '0.6rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {selected.nfe_xml_url ? <a className="btn btn-ghost" href={selected.nfe_xml_url} target="_blank" rel="noreferrer">Baixar XML</a> : null}
                {selected.nfe_danfe_url ? <a className="btn btn-ghost" href={selected.nfe_danfe_url} target="_blank" rel="noreferrer">Abrir DANFE (PDF)</a> : null}
              </div>
              <label>Motivo do cancelamento (mín. 15 caracteres)
                <input className="admin-input" value={justificativa} onChange={(e) => setJustificativa(e.target.value)} />
              </label>
              <div>
                <button type="button" className="btn btn-ghost" disabled={!!busy || justificativa.trim().length < 15} onClick={() => run('cancel', { justificativa })}>
                  Cancelar NF-e
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
