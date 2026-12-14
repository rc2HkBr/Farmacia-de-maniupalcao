import React, { useEffect, useState } from 'react';
import { AdminPageHero } from './AdminPageHero.jsx';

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

/** Nomes dos papéis para a equipe. O boss (owner) não aparece aqui: ele não é criado pela tela. */
export const ROLE_LABELS = {
  mantenedor: 'Mantenedor (acesso total)',
  gerente: 'Gerente',
  vendedor: 'Vendedor',
  farmaceutico: 'Farmacêutico',
};

const roleOptions = [
  { value: 'farmaceutico', label: 'Farmacêutico (receitas e pedidos de manipulação)' },
  { value: 'vendedor', label: 'Vendedor (pedidos, caixa, sem margem)' },
  { value: 'gerente', label: 'Gerente (opera a loja, vê fiscal e auditoria)' },
  { value: 'mantenedor', label: 'Mantenedor (acesso total, técnico)' },
];

function formatDate(value) {
  if (!value) return 'nunca';
  return new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/**
 * Equipe & Acessos (só o dono). Cria o login do farmacêutico que confere as receitas.
 * A senha provisória aparece uma única vez; o farmacêutico ativa o 2FA no primeiro acesso.
 */
export function StaffPanel() {
  const [staff, setStaff] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', crf: '', role: 'vendedor' });
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = async () => {
    try {
      const res = await api('GET', '/api/admin/staff');
      setStaff(res.staff);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    setCreated(null);
    try {
      const res = await api('POST', '/api/admin/staff', form);
      setCreated(res);
      setForm({ name: '', email: '', crf: '', role: 'vendedor' });
      await load();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async (member) => {
    if (!window.confirm(`Desativar o acesso de ${member.name}? As sessões abertas dele serão encerradas.`)) return;
    setBusy(true);
    try {
      await api('POST', '/api/admin/staff', { action: 'deactivate', id: member.id });
      setMsg({ type: 'success', text: `Acesso de ${member.name} desativado.` });
      await load();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-panel" aria-labelledby="staff-title">
      <AdminPageHero kicker="Acessos" title="Equipe & Acessos" id="staff-title" />
      <p style={{ margin: '0 0 1.2rem', fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: '640px' }}>
        Cada perfil vê só o que precisa. Farmacêutico: receitas e pedidos. Vendedor: pedidos, caixa e plantão, sem margem.
        Gerente: opera a loja, sem equipe nem integrações. Mantenedor e dono: acesso total e gestão da equipe.
      </p>

      <form onSubmit={submit} style={{ display: 'grid', gap: '0.8rem', maxWidth: '640px', marginBottom: '1.5rem' }}>
        <h2 className="display-heading" style={{ fontSize: '1.2rem', margin: 0 }}>
          Novo acesso
        </h2>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          <span style={{ fontWeight: 600 }}>Nome completo</span>
          <input
            className="admin-input"
            required
            minLength={3}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          <span style={{ fontWeight: 600 }}>E-mail de acesso</span>
          <input
            className="admin-input"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          <span style={{ fontWeight: 600 }}>Papel</span>
          <select className="admin-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {roleOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          <span style={{ fontWeight: 600 }}>
            CRF (registro profissional){form.role === 'farmaceutico' ? '' : ' — opcional'}
          </span>
          <input
            className="admin-input"
            required={form.role === 'farmaceutico'}
            placeholder="Ex.: CRF-MG 12345"
            value={form.crf}
            onChange={(e) => setForm({ ...form, crf: e.target.value })}
          />
        </label>
        <div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Criando…' : 'Criar acesso'}
          </button>
        </div>
      </form>

      {created ? (
        <div role="status" className="admin-panel" style={{ maxWidth: '640px', marginBottom: '1.2rem' }}>
          <strong>Acesso criado para {created.email}.</strong>
          <p style={{ margin: '0.5rem 0', fontSize: '0.85rem' }}>
            Senha provisória (mostrada só agora). Envie ao farmacêutico e peça para ativar o 2FA no primeiro acesso:
          </p>
          <code style={{ fontSize: '1rem', fontWeight: 700 }}>{created.temporary_password}</code>
        </div>
      ) : null}

      <h2 className="display-heading" style={{ fontSize: '1.2rem', marginBottom: '0.6rem' }}>
        Equipe ({staff ? staff.length : '…'})
      </h2>
      {!staff ? (
        <p>Carregando…</p>
      ) : staff.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>Ninguém cadastrado ainda.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.6rem', maxWidth: '640px' }}>
          {staff.map((member) => (
            <li key={member.id} className="admin-panel" style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
              <div>
                <strong>{member.name}</strong> · {ROLE_LABELS[member.role] || member.role}
                {member.crf ? ` · ${member.crf}` : ''}
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {member.email} · último acesso: {formatDate(member.last_login_at)} ·{' '}
                  {member.totp_enabled ? '2FA ativo' : '2FA pendente'} · {member.active ? 'ativo' : 'desativado'}
                </div>
              </div>
              {member.active ? (
                <button type="button" className="btn" disabled={busy} onClick={() => deactivate(member)}>
                  Desativar
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {msg.text ? (
        <p role="status" style={{ marginTop: '0.9rem', color: msg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)' }}>
          {msg.text}
        </p>
      ) : null}
    </section>
  );
}
