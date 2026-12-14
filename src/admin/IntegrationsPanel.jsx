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

/**
 * Integrações. Hoje: Mercado Livre. As chaves são gravadas criptografadas e não aparecem de volta.
 * Campo vazio = mantém o valor atual.
 */
function MercadoLivreSection() {
  const [keys, setKeys] = useState(null);
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [connection, setConnection] = useState(null);

  const load = async () => {
    try {
      const res = await api('GET', '/api/admin/integrations?provider=mercadolivre');
      setKeys(res.keys);
      const conn = await api('GET', '/api/admin/mercadolivre');
      setConnection(conn);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const connect = async () => {
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await api('POST', '/api/admin/mercadolivre', { action: 'connect_url' });
      window.location.href = res.url;
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await api('POST', '/api/admin/integrations', { provider: 'mercadolivre', values });
      setKeys(res.keys);
      setValues({});
      setMsg({ type: 'success', text: res.changed.length ? 'Chaves salvas com segurança.' : 'Nada novo para salvar.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-panel" aria-labelledby="ml-title">
      <h2 id="ml-title" className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.35rem' }}>
        Mercado Livre (marketplace)
      </h2>
      <p style={{ margin: '0 0 0.9rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
        Cole as chaves do aplicativo criado no painel de desenvolvedores do Mercado Livre. Depois de salvas, a chave
        secreta não aparece mais na tela: só mostramos se está configurada e os últimos 4 caracteres.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', margin: '0 0 1rem' }}>
        <strong style={{ color: connection?.connected ? 'var(--color-success)' : 'var(--text-secondary)' }}>
          {connection?.connected ? 'Conta conectada' : 'Conta não conectada'}
        </strong>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={connect}>
          {connection?.connected ? 'Reconectar conta' : 'Conectar conta do Mercado Livre'}
        </button>
      </div>

      {!keys ? (
        <p>Carregando…</p>
      ) : (
        <form onSubmit={save} style={{ display: 'grid', gap: '0.8rem', maxWidth: '640px' }}>
          {keys.map((k) => (
            <label key={k.key} style={{ display: 'grid', gap: '0.25rem' }}>
              <span style={{ fontWeight: 600 }}>
                {k.label}{' '}
                <small style={{ fontWeight: 400, color: k.configured ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                  {k.configured ? `· configurada (…${k.last4})` : '· não configurada'}
                </small>
              </span>
              <input
                className="admin-input"
                type={k.secret ? 'password' : 'text'}
                autoComplete="off"
                placeholder={k.configured ? 'Deixe vazio para manter' : ''}
                value={values[k.key] || ''}
                onChange={(e) => setValues({ ...values, [k.key]: e.target.value })}
              />
            </label>
          ))}
          <div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Salvando…' : 'Salvar chaves'}
            </button>
          </div>
        </form>
      )}

      {msg.text ? (
        <p role="status" style={{ marginTop: '0.8rem', color: msg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)' }}>
          {msg.text}
        </p>
      ) : null}
    </section>
  );
}

/**
 * Pagamentos online (Mercado Pago). As chaves ficam criptografadas no servidor; a tela só mostra
 * se estão configuradas e os últimos 4 caracteres. O webhook confirma o pagamento sozinho.
 */
function MercadoPagoSection() {
  const [keys, setKeys] = useState(null);
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [test, setTest] = useState(null);
  const [copied, setCopied] = useState(false);

  const webhookUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/mercadopago` : '';

  const load = async () => {
    try {
      const res = await api('GET', '/api/admin/integrations?provider=mercadopago');
      setKeys(res.keys);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await api('POST', '/api/admin/integrations', { provider: 'mercadopago', values });
      setKeys(res.keys);
      setValues({});
      setMsg({ type: 'success', text: res.changed.length ? 'Chaves salvas com segurança.' : 'Nada novo para salvar.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const testConnection = async () => {
    setBusy(true);
    setTest(null);
    try {
      const res = await api('POST', '/api/admin/integrations', { action: 'test_mercadopago' });
      setTest({ ok: true, text: `Conectado à conta ${res.nickname || 'Mercado Pago'} (ambiente ${res.environment}).` });
    } catch (err) {
      setTest({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const copyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="admin-panel" aria-labelledby="mp-title" style={{ marginBottom: '2rem' }}>
      <h2 id="mp-title" className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.35rem' }}>
        Pagamentos online (Mercado Pago)
      </h2>
      <p style={{ margin: '0 0 0.9rem', fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: '640px' }}>
        Pix e cartão direto no site. Sem chave configurada, os pedidos seguem pela retirada ou entrega.
        Use o token de <strong>teste</strong> (começa com TEST-) até validar um pedido, depois troque para o de produção (APP_USR-).
      </p>

      <ol style={{ margin: '0 0 1rem', paddingLeft: '1.2rem', fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: '640px' }}>
        <li>Crie uma aplicação em mercadopago.com.br/developers (produto Checkout Pro) ou abra a que já existe.</li>
        <li>Copie o Access Token em Credenciais e cole abaixo. Clique em Testar conexão.</li>
        <li>Em Webhooks, cole a URL abaixo, marque o evento Pagamentos e copie a assinatura secreta para cá.</li>
      </ol>

      <div style={{ display: 'grid', gap: '0.4rem', maxWidth: '640px', marginBottom: '1rem' }}>
        <span style={{ fontWeight: 600 }}>URL de notificação (cole no Mercado Pago)</span>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <code style={{ flex: 1, minWidth: '240px', padding: '0.5rem', wordBreak: 'break-all' }}>{webhookUrl}</code>
          <button type="button" className="btn" onClick={copyWebhook}>
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      </div>

      {!keys ? (
        <p>Carregando…</p>
      ) : (
        <form onSubmit={save} style={{ display: 'grid', gap: '0.8rem', maxWidth: '640px' }}>
          {keys.map((k) => (
            <label key={k.key} style={{ display: 'grid', gap: '0.25rem' }}>
              <span style={{ fontWeight: 600 }}>
                {k.label}{' '}
                <small style={{ fontWeight: 400, color: k.configured ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                  {k.configured ? `· configurada (…${k.last4})` : '· não configurada'}
                </small>
              </span>
              <input
                className="admin-input"
                type={k.secret ? 'password' : 'text'}
                autoComplete="off"
                placeholder={k.configured ? 'Deixe vazio para manter' : ''}
                value={values[k.key] || ''}
                onChange={(e) => setValues({ ...values, [k.key]: e.target.value })}
              />
            </label>
          ))}
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Salvando…' : 'Salvar chaves'}
            </button>
            <button type="button" className="btn" disabled={busy} onClick={testConnection}>
              Testar conexão
            </button>
          </div>
        </form>
      )}

      {test ? (
        <p role="status" style={{ marginTop: '0.8rem', color: test.ok ? 'var(--color-success)' : 'var(--color-danger)' }}>
          {test.text}
        </p>
      ) : null}
      {msg.text ? (
        <p role="status" style={{ marginTop: '0.8rem', color: msg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)' }}>
          {msg.text}
        </p>
      ) : null}
    </section>
  );
}

/**
 * Frete (Melhor Envio). O token fica criptografado no servidor; a tela só mostra os últimos dígitos.
 */
function MelhorEnvioSection() {
  const [keys, setKeys] = useState(null);
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [test, setTest] = useState(null);

  const load = async () => {
    try {
      const res = await api('GET', '/api/admin/integrations?provider=melhorenvio');
      setKeys(res.keys);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await api('POST', '/api/admin/integrations', { provider: 'melhorenvio', values });
      setKeys(res.keys);
      setValues({});
      setMsg({ type: 'success', text: res.changed.length ? 'Token salvo com segurança.' : 'Nada novo para salvar.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const testConnection = async () => {
    setBusy(true);
    setTest(null);
    try {
      const res = await api('POST', '/api/admin/integrations', { action: 'test_melhorenvio' });
      setTest({ ok: true, text: `Conectado à conta ${res.nickname || 'Melhor Envio'}.` });
    } catch (err) {
      setTest({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-panel" aria-labelledby="me-title" style={{ marginBottom: '2rem' }}>
      <h2 id="me-title" className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.35rem' }}>
        Frete (Melhor Envio · Correios)
      </h2>
      <p style={{ margin: '0 0 0.9rem', fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: '640px' }}>
        Com o token, o checkout mostra o valor real de PAC, SEDEX e Mini Envios. Sem token, o site usa a tabela de estimativa.
      </p>

      <ol style={{ margin: '0 0 1rem', paddingLeft: '1.2rem', fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: '640px' }}>
        <li>Crie a conta de empresa no Melhor Envio e cadastre o CNPJ da loja.</li>
        <li>Gere o token de acesso (Integrações → Token) e cole abaixo.</li>
        <li>Clique em Testar conexão. Depois, confira um CEP real no checkout.</li>
      </ol>

      {!keys ? (
        <p>Carregando…</p>
      ) : (
        <form onSubmit={save} style={{ display: 'grid', gap: '0.8rem', maxWidth: '640px' }}>
          {keys.map((k) => (
            <label key={k.key} style={{ display: 'grid', gap: '0.25rem' }}>
              <span style={{ fontWeight: 600 }}>
                {k.label}{' '}
                <small style={{ fontWeight: 400, color: k.configured ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                  {k.configured ? `· configurado (…${k.last4})` : '· não configurado'}
                </small>
              </span>
              <input
                className="admin-input"
                type="password"
                autoComplete="off"
                placeholder={k.configured ? 'Deixe vazio para manter' : ''}
                value={values[k.key] || ''}
                onChange={(e) => setValues({ ...values, [k.key]: e.target.value })}
              />
            </label>
          ))}
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Salvando…' : 'Salvar token'}
            </button>
            <button type="button" className="btn" disabled={busy} onClick={testConnection}>
              Testar conexão
            </button>
          </div>
        </form>
      )}

      {test ? (
        <p role="status" style={{ marginTop: '0.8rem', color: test.ok ? 'var(--color-success)' : 'var(--color-danger)' }}>
          {test.text}
        </p>
      ) : null}
      {msg.text ? (
        <p role="status" style={{ marginTop: '0.8rem', color: msg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)' }}>
          {msg.text}
        </p>
      ) : null}
    </section>
  );
}

export function IntegrationsPanel() {
  return (
    <div>
      <MelhorEnvioSection />
      <MercadoPagoSection />
      <MercadoLivreSection />
    </div>
  );
}
