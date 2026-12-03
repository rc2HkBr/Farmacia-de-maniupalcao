import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Chip } from '@heroui/react';
import { formatBRL, showToast } from '../utils/format.js';
import { brand } from '../config/brand.js';

async function adminFetch(url, options = {}) {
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
    const err = new Error(data.error || `Erro HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

const STATUS_FILTERS = [
  { id: '', label: 'Todas' },
  { id: 'recebida', label: 'Recebidas' },
  { id: 'em_analise', label: 'Em análise' },
  { id: 'orcamento_enviado', label: 'Orçamento enviado' },
  { id: 'aprovada', label: 'Aprovadas' },
  { id: 'em_manipulacao', label: 'Em manipulação' },
  { id: 'pronta', label: 'Prontas' },
  { id: 'entregue', label: 'Entregues' },
  { id: 'cancelada', label: 'Canceladas' },
];

function emptyQuoteLine() {
  return {
    description: '',
    excipient: '',
    capsule_type: '',
    quantity: 1,
    cost_cents: 0,
    margin_bps: 10000,
    unit_price_cents: 0,
  };
}

function toDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function PrescriptionPanel() {
  const [list, setList] = useState([]);
  const [counts, setCounts] = useState({});
  const [statusFilter, setStatusFilter] = useState('');
  const [term, setTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    status: 'recebida',
    quote_items: [],
    quote_notes: '',
    quote_valid_until: '',
    manipulation_days: 1,
    admin_notes: '',
  });

  const loadList = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (term.trim()) params.set('q', term.trim());
      const res = await adminFetch(`/api/admin/prescriptions?${params.toString()}`);
      setList(res.prescriptions || []);
      setCounts(res.queue_counts || res.counts || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, [statusFilter]);

  const openPrescription = async (id) => {
    setDetailLoading(true);
    setError('');
    try {
      const res = await adminFetch(`/api/admin/prescriptions?id=${id}`);
      setSelected(res);
      setForm({
        status: res.prescription.status,
        quote_items:
          Array.isArray(res.prescription.quote_items) && res.prescription.quote_items.length
            ? res.prescription.quote_items.map((line) => ({
                ...emptyQuoteLine(),
                ...line,
              }))
            : [emptyQuoteLine()],
        quote_notes: res.prescription.quote_notes || '',
        quote_valid_until: toDateInput(res.prescription.quote_valid_until),
        manipulation_days: Number(res.prescription.manipulation_days || 1),
        admin_notes: res.prescription.admin_notes || '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const updateLine = (index, patch) => {
    setForm((prev) => ({
      ...prev,
      quote_items: prev.quote_items.map((line, idx) => {
        if (idx !== index) return line;
        const next = { ...line, ...patch };
        if (patch.cost_cents !== undefined || patch.margin_bps !== undefined) {
          const cost = Math.max(0, Number(next.cost_cents || 0));
          const bps = Math.max(0, Number(next.margin_bps || 0));
          if (cost > 0) {
            next.unit_price_cents = Math.round(cost * (1 + bps / 10000));
          }
        }
        return next;
      }),
    }));
  };

  const quoteTotalCents = form.quote_items.reduce(
    (sum, line) => sum + Math.max(0, Number(line.quantity || 0)) * Math.max(0, Number(line.unit_price_cents || 0)),
    0
  );

  const handleSave = async (statusOverride) => {
    if (!selected) return;
    const nextStatus = typeof statusOverride === 'string' ? statusOverride : form.status;
    setSaving(true);
    setError('');
    try {
      const res = await adminFetch('/api/admin/prescriptions', {
        method: 'PATCH',
        body: JSON.stringify({
          id: selected.prescription.id,
          status: nextStatus,
          quote_items: form.quote_items.filter((line) => String(line.description || '').trim()),
          quote_notes: form.quote_notes,
          quote_valid_until: form.quote_valid_until || null,
          manipulation_days: Number(form.manipulation_days || 1),
          admin_notes: form.admin_notes,
        }),
      });
      setSelected(res);
      setForm((prev) => ({ ...prev, status: res.prescription.status }));
      showToast('Receita e orçamento atualizados.', { variant: 'success' });
      loadList();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSendQuote = async () => {
    if (!selected) return;
    setForm((prev) => ({ ...prev, status: 'orcamento_enviado' }));
    await handleSave('orcamento_enviado');
  };

  const prescription = selected?.prescription;
  const files = selected?.files || [];
  const events = selected?.events || [];

  const fullPaymentLink =
    prescription?.payment_url && typeof window !== 'undefined'
      ? `${window.location.origin}${prescription.payment_url}`
      : prescription?.payment_url || '';

  const whatsappDigits = String(prescription?.customer_phone || '').replace(/\D+/g, '');
  const whatsappText = encodeURIComponent(
    [
      `Olá ${prescription?.customer_name || ''}! Seu orçamento da ${brand.name} está pronto.`,
      `Protocolo: ${prescription?.protocol || ''}`,
      `Total: ${formatBRL(quoteTotalCents)} · Prazo de manipulação: ${form.manipulation_days || 1} dia(s) útil(eis).`,
      fullPaymentLink ? `Link para aprovar e pagar (Pix/Cartão): ${fullPaymentLink}` : '',
      prescription?.is_controlled
        ? 'Lembrete ANVISA: receita com controlado/antimicrobiano exige apresentação da via original (ou ICP-Brasil) na entrega/retirada.'
        : '',
      'Podemos confirmar?',
    ]
      .filter(Boolean)
      .join('\n')
  );

  return (
    <div>
      <h1 className="display-heading" style={{ fontSize: '2rem', marginBottom: '0.35rem' }}>
        Receitas &amp; Orçamentos ({counts.total || list.length})
      </h1>
      <p style={{ marginTop: 0, marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
        Fila de receitas enviadas pelo site. Confira a prescrição, monte o orçamento linha a linha
        com custo/margem, gere o link de pagamento e envie no WhatsApp antes de manipular.
      </p>

      <div className="rx-admin-toolbar">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filtrar por status">
          {STATUS_FILTERS.map((filter) => (
            <option key={filter.id} value={filter.id}>
              {filter.label}
            </option>
          ))}
        </select>
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Buscar protocolo, nome ou telefone…"
          onKeyDown={(e) => {
            if (e.key === 'Enter') loadList();
          }}
        />
        <Button type="button" variant="outline" size="sm" onPress={loadList}>
          Buscar
        </Button>
        <Button type="button" variant="secondary" size="sm" onPress={() => { setStatusFilter(''); setTerm(''); loadList(); }}>
          Limpar
        </Button>
      </div>

      {error ? (
        <Alert status="danger" className="mb-4">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      <div className="rx-admin-grid">
        <div className="rx-admin-list">
          {loading ? <p style={{ color: 'var(--text-secondary)' }}>Carregando receitas…</p> : null}
          {!loading && !list.length ? (
            <Card className="admin-panel rounded-none shadow-none">
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                Nenhuma receita neste filtro ainda. Os envios do site aparecem aqui automaticamente.
              </p>
            </Card>
          ) : null}

          {list.map((item) => (
            <button
              key={item.id}
              type="button"
              className="rx-admin-card"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: prescription?.id === item.id ? 'var(--accent-primary)' : undefined,
              }}
              onClick={() => openPrescription(item.id)}
            >
              <div className="rx-admin-card-head">
                <strong>{item.protocol}</strong>
                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  {item.is_controlled ? (
                    <Chip size="sm" variant="soft" color="danger">
                      Controlado
                    </Chip>
                  ) : null}
                  <Chip size="sm" variant="soft" color={item.status === 'recebida' ? 'warning' : 'success'}>
                    {item.status_label}
                  </Chip>
                </div>
              </div>
              <div className="rx-admin-card-body" style={{ paddingTop: '0.6rem' }}>
                <div style={{ fontSize: '0.82rem' }}>
                  <strong>{item.customer_name}</strong> · {item.customer_phone}
                </div>
                <div className="rx-admin-meta">
                  <span>Paciente: <b>{item.patient_name || '—'}</b></span>
                  <span>Cidade: <b>{item.city || '—'}</b></span>
                  <span>Arquivos: <b>{item.files_count}</b></span>
                  <span>Orçamento: <b>{formatBRL(item.quoted_total_cents)}</b></span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  Recebida em {new Date(item.created_at).toLocaleString('pt-BR')}
                </div>
              </div>
            </button>
          ))}
        </div>

        <div>
          {detailLoading ? <p style={{ color: 'var(--text-secondary)' }}>Abrindo receita…</p> : null}
          {!detailLoading && !prescription ? (
            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.25rem', marginBottom: '0.4rem' }}>
                Selecione uma receita
              </h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                Clique em um card à esquerda para ver os arquivos (com registro em auditoria),
                montar o orçamento e atualizar o status.
              </p>
            </Card>
          ) : null}

          {!detailLoading && prescription ? (
            <Card className="admin-panel rounded-none shadow-none">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.55rem', marginBottom: '0.75rem' }}>
                <div>
                  <h2 className="display-heading" style={{ fontSize: '1.35rem', margin: 0 }}>
                    {prescription.protocol}
                  </h2>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {prescription.customer_name} · {prescription.customer_phone}
                    {prescription.customer_email ? ` · ${prescription.customer_email}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  {prescription.is_controlled ? (
                    <Chip size="sm" variant="soft" color="danger">
                      Controlado / Antimicrobiano
                    </Chip>
                  ) : null}
                  <Chip size="sm" variant="soft">{prescription.status}</Chip>
                </div>
              </div>

              {prescription.is_controlled ? (
                <Alert status="warning" className="mb-3">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>Receita Controlada / Antimicrobiano (Portaria 344/98)</Alert.Title>
                    <Alert.Description>
                      Exigir a via física original ou receita digital ICP-Brasil com QR Code válido
                      na entrega ou retirada antes da liberação.
                    </Alert.Description>
                  </Alert.Content>
                </Alert>
              ) : null}

              <div className="rx-admin-meta" style={{ marginBottom: '0.75rem' }}>
                <span>Paciente: <b>{prescription.patient_name || '—'}</b></span>
                <span>CPF: <b>***.***.***-{prescription.customer_cpf_last4 || '—'}</b></span>
                <span>CEP: <b>{prescription.cep || '—'}</b></span>
                <span>Bairro: <b>{prescription.neighborhood || '—'}</b></span>
                <span>Cidade: <b>{prescription.city || '—'}</b></span>
                <span>Preferência: <b>{prescription.delivery_preference || '—'}</b></span>
              </div>

              {prescription.notes ? (
                <div className="rx-warning" style={{ marginBottom: '0.75rem' }}>
                  <strong>Observações do cliente:</strong> {prescription.notes}
                </div>
              ) : null}

              <div className="rx-file-preview" style={{ marginBottom: '0.8rem' }}>
                {files.length === 0 ? (
                  <span>Nenhum arquivo anexado. Use as observações para montar o orçamento.</span>
                ) : (
                  <div style={{ display: 'grid', gap: '0.6rem', width: '100%' }}>
                    {files.map((file) => (
                      <div key={file.id}>
                        {String(file.mime_type).startsWith('image/') ? (
                          <img
                            src={file.file_url}
                            alt={file.filename ? `Receita ${file.filename}` : 'Arquivo da receita'}
                            width="1200"
                            height="1600"
                            loading="lazy"
                          />
                        ) : (
                          <iframe src={file.file_url} title={file.filename} />
                        )}
                        <div style={{ fontSize: '0.7rem', padding: '0.3rem 0.5rem', color: 'var(--text-secondary)' }}>
                          {file.filename}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rx-quote-form">
                <strong style={{ fontSize: '0.8rem' }}>
                  Itens do orçamento (ativo/dose · excipiente · cápsula · custo · margem bps → preço em centavos)
                </strong>
                {form.quote_items.map((line, index) => (
                  <div
                    key={index}
                    style={{
                      display: 'grid',
                      gap: '0.4rem',
                      padding: '0.5rem',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface)',
                    }}
                  >
                    <div className="rx-quote-line" style={{ gridTemplateColumns: '2fr 1fr 1fr auto' }}>
                      <input
                        value={line.description}
                        onChange={(e) => updateLine(index, { description: e.target.value })}
                        placeholder="Ativo + dosagem (ex.: Magnésio Quelato 300mg)"
                      />
                      <input
                        value={line.excipient || ''}
                        onChange={(e) => updateLine(index, { excipient: e.target.value })}
                        placeholder="Excipiente (ex.: Sem lactose)"
                      />
                      <input
                        value={line.capsule_type || ''}
                        onChange={(e) => updateLine(index, { capsule_type: e.target.value })}
                        placeholder="Cápsula/Forma (ex.: Vegetal 60cp)"
                      />
                      <button
                        type="button"
                        aria-label="Remover item"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            quote_items: prev.quote_items.filter((_, idx) => idx !== index),
                          }))
                        }
                      >
                        ×
                      </button>
                    </div>
                    <div className="rx-quote-line" style={{ gridTemplateColumns: 'repeat(4, 1fr) auto' }}>
                      <label style={{ fontSize: '0.7rem', display: 'grid', gap: '0.2rem' }}>
                        Qtd
                        <input
                          type="number"
                          min="1"
                          value={line.quantity}
                          onChange={(e) => updateLine(index, { quantity: Number(e.target.value) })}
                        />
                      </label>
                      <label style={{ fontSize: '0.7rem', display: 'grid', gap: '0.2rem' }}>
                        Custo (centavos)
                        <input
                          type="number"
                          min="0"
                          value={line.cost_cents || 0}
                          onChange={(e) => updateLine(index, { cost_cents: Number(e.target.value) })}
                        />
                      </label>
                      <label style={{ fontSize: '0.7rem', display: 'grid', gap: '0.2rem' }}>
                        Margem (bps)
                        <input
                          type="number"
                          min="0"
                          value={line.margin_bps || 0}
                          onChange={(e) => updateLine(index, { margin_bps: Number(e.target.value) })}
                        />
                      </label>
                      <label style={{ fontSize: '0.7rem', display: 'grid', gap: '0.2rem' }}>
                        Preço unit. (centavos)
                        <input
                          type="number"
                          min="0"
                          value={line.unit_price_cents}
                          onChange={(e) => updateLine(index, { unit_price_cents: Number(e.target.value) })}
                        />
                      </label>
                      <span className="tabular-nums" style={{ fontSize: '0.76rem', alignSelf: 'end', paddingBottom: '0.4rem' }}>
                        <strong>{formatBRL(Number(line.quantity || 0) * Number(line.unit_price_cents || 0))}</strong>
                      </span>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="rx-quote-add"
                  onClick={() => setForm((prev) => ({ ...prev, quote_items: [...prev.quote_items, emptyQuoteLine()] }))}
                >
                  + Adicionar fórmula / item
                </button>

                <div className="rx-quote-total">
                  <span>Total do orçamento</span>
                  <strong className="tabular-nums">{formatBRL(quoteTotalCents)}</strong>
                </div>

                {fullPaymentLink ? (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.55rem 0.7rem',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.76rem',
                    }}
                  >
                    <span style={{ wordBreak: 'break-all' }}>
                      <strong>Link único de pagamento:</strong> {fullPaymentLink}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onPress={async () => {
                        try {
                          await navigator.clipboard.writeText(fullPaymentLink);
                          showToast('Link de pagamento copiado!', { variant: 'success' });
                        } catch {
                          showToast('Copie o link manualmente.', { variant: 'warning' });
                        }
                      }}
                    >
                      Copiar link
                    </Button>
                  </div>
                ) : null}

                <div className="rx-form-grid" style={{ marginTop: 0 }}>
                  <div className="rx-field">
                    <label htmlFor="rx-status">Status</label>
                    <select
                      id="rx-status"
                      value={form.status}
                      onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                    >
                      {STATUS_FILTERS.filter((s) => s.id).map((status) => (
                        <option key={status.id} value={status.id}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="rx-field">
                    <label htmlFor="rx-valid">Válido até</label>
                    <input
                      id="rx-valid"
                      type="date"
                      value={form.quote_valid_until}
                      onChange={(e) => setForm((prev) => ({ ...prev, quote_valid_until: e.target.value }))}
                    />
                  </div>
                  <div className="rx-field">
                    <label htmlFor="rx-manip-days">Prazo manipulação (dias úteis)</label>
                    <input
                      id="rx-manip-days"
                      type="number"
                      min="0"
                      max="30"
                      value={form.manipulation_days}
                      onChange={(e) => setForm((prev) => ({ ...prev, manipulation_days: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="rx-field rx-span-2">
                    <label htmlFor="rx-quote-notes">Observação do farmacêutico (visível ao paciente)</label>
                    <textarea
                      id="rx-quote-notes"
                      rows={2}
                      value={form.quote_notes}
                      onChange={(e) => setForm((prev) => ({ ...prev, quote_notes: e.target.value }))}
                      placeholder={`Ex.: prazo de manipulação, posologia orientada, retirada na ${brand.address.street} ${brand.address.number}.`}
                    />
                  </div>
                  <div className="rx-field rx-span-2">
                    <label htmlFor="rx-admin-notes">Notas internas da bancada</label>
                    <textarea
                      id="rx-admin-notes"
                      rows={2}
                      value={form.admin_notes}
                      onChange={(e) => setForm((prev) => ({ ...prev, admin_notes: e.target.value }))}
                      placeholder="Visível apenas para a equipe da farmácia."
                    />
                  </div>
                </div>

                <div className="rx-quote-actions">
                  <Button type="button" variant="primary" isDisabled={saving} onPress={() => handleSave()}>
                    {saving ? 'Salvando…' : 'Salvar orçamento'}
                  </Button>
                  <Button type="button" variant="secondary" isDisabled={saving} onPress={handleSendQuote}>
                    Aprovar orçamento e gerar link
                  </Button>
                  {whatsappDigits ? (
                    <a
                      href={`https://wa.me/55${whatsappDigits}?text=${whatsappText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Enviar no WhatsApp
                    </a>
                  ) : null}
                </div>
              </div>

              <div style={{ marginTop: '1rem' }}>
                <strong style={{ fontSize: '0.8rem' }}>Histórico</strong>
                <div className="rx-timeline">
                  {events.map((event) => (
                    <div className="rx-timeline-step is-done" key={event.id}>
                      <span>
                        {new Date(event.created_at).toLocaleString('pt-BR')} · {event.status}
                        {event.note ? ` — ${event.note}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
