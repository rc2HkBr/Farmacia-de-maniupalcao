import React, { useEffect, useRef, useState } from 'react';
import { NumberSubtleChange } from '../components/NumberSubtleChange.jsx';
import { Alert, Button, Card, Chip, Input, Label, ListBox, Select, TextField } from '@heroui/react';
import { PhotoBulkUpload } from './PhotoBulkUpload.jsx';
import { FiscalPanel } from './FiscalPanel.jsx';
import { IntegrationsPanel } from './IntegrationsPanel.jsx';
import { PdvPanel } from './erp/PdvPanel.jsx';
import { AbcPanel } from './erp/AbcPanel.jsx';
import { HelpPanel } from './HelpPanel.jsx';
import { PrescriptionPanel } from './PrescriptionPanel.jsx';
import {
  bindErrorClearOnInput,
  formatBRL,
  formatCashLine,
  renderReasoningStreamMarkup,
  renderThinkingStatesMarkup,
  showToast,
  startReasoningStream,
  triggerErrorShake,
} from '../utils/format.js';
import { ThemeToggleButton } from '../components/ThemeToggleButton.jsx';
import { AdminAuthSkeleton, AdminModuleSkeleton } from '../components/PageLoaders.jsx';
import { brand, brandHelpers } from '../config/brand.js';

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

const ADMIN_FIELD_LABEL_STYLE = {
  display: 'flex',
  alignItems: 'flex-end',
  minHeight: '2.5em',
  fontSize: '0.82rem',
  fontWeight: 600,
  marginBottom: '0.3rem',
};

function AdminTextField({ name, label, type = 'text', placeholder, defaultValue, required = false, ...inputProps }) {
  return (
    <TextField
      name={name}
      type={type}
      defaultValue={defaultValue}
      isRequired={required}
      validationBehavior="native"
      className="w-full"
    >
      <Label style={ADMIN_FIELD_LABEL_STYLE}>{label}</Label>
      <Input className="admin-input" placeholder={placeholder} {...inputProps} />
    </TextField>
  );
}

function AdminSelect({ name, label, defaultSelectedKey, children }) {
  return (
    <Select
      name={name}
      defaultSelectedKey={defaultSelectedKey}
      className="w-full"
    >
      <Label style={ADMIN_FIELD_LABEL_STYLE}>{label}</Label>
      <Select.Trigger className="admin-select">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>{children}</ListBox>
      </Select.Popover>
    </Select>
  );
}

const ADMIN_TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'prescriptions', label: 'Receitas & Orçamentos' },
  { id: 'orders', label: 'Pedidos & Logística' },
  { id: 'products', label: 'Produtos & Estoque' },
  { id: 'import', label: 'Importação CSV / Sync' },
  { id: 'fiscal', label: 'Nota Fiscal (NF-e)' },
  { id: 'integrations', label: 'Integrações' },
  { id: 'pdv', label: 'PDV (Caixa)' },
  { id: 'abc', label: 'Curva ABC & Margem' },
  { id: 'shipping', label: `Bairros ${brand.address.city} & Frete` },
  { id: 'duty', label: 'Plantão' },
  { id: 'marketing', label: 'Cupons, Q&A & Trocas' },
  { id: 'audit', label: 'Auditoria & Webhooks' },
  { id: 'ajuda', label: 'Ajuda & Glossário' },
];

const SAMPLE_CSV = [
  'sku,produto,categoria,genero,cor,cor_hex,tamanho,modalidade,estoque,custo_centavos,preco_centavos,codigo_fornecedor',
  'FC-VITD3-60,Vitamina D3 2000UI + K2 MK-7,imunidade-vitaminas,unissex,Frasco Âmbar,#2F5D46,60 cápsulas,pronta_entrega_unai,15,2400,6990,COL-VITD3-60',
].join('\n');

const MAGISTRAL_ORDER_STATUSES = [
  'recebido',
  'pagamento_confirmado',
  'aprovado',
  'em_conferencia_farmaceutica',
  'em_manipulacao',
  'controle_de_qualidade',
  'pronto_para_retirada',
  'saiu_entrega_unai',
  'postado',
  'em_transito',
  'entregue',
  'cancelado',
];

function escHtml(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openWeighingSheetPrint(order) {
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) {
    showToast('Permita pop-ups para imprimir a Ficha de Pesagem.', { variant: 'warning' });
    return;
  }
  const itemsHtml = (order.items || [])
    .map(
      (it, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${escHtml(it.product_name)}</strong><br><small>SKU: ${escHtml(it.sku)}</small></td>
          <td>${escHtml(it.color_name)} / ${escHtml(it.size)}</td>
          <td>${Number(it.quantity || 1)}</td>
          <td>_____________</td>
          <td>____/____/____</td>
        </tr>`
    )
    .join('');

  win.document.write(`<!doctype html>
  <html lang="pt-BR"><head><meta charset="utf-8" />
  <title>Ficha de Pesagem — ${escHtml(order.order_number)}</title>
  <style>
    body { font-family: system-ui, sans-serif; color: #111; padding: 24px; max-width: 780px; margin: 0 auto; }
    h1 { font-size: 18px; margin: 0 0 4px; }
    .meta { font-size: 12px; color: #444; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 12px; }
    th, td { border: 1px solid #bbb; padding: 8px; text-align: left; }
    th { background: #f2f2f2; }
    .box { border: 1px solid #999; padding: 10px; font-size: 12px; margin-top: 12px; }
    .qr { float: right; border: 1px solid #111; padding: 8px 12px; font-family: monospace; font-size: 11px; text-align: center; }
    @media print { button { display: none; } }
  </style></head><body>
    <div class="qr">CONF: ${escHtml(order.order_number)}<br>${order.prescription_protocol ? `RX: ${escHtml(order.prescription_protocol)}` : 'PADRONIZADO'}</div>
    <h1>${brand.name} — Ordem de Manipulação / Ficha de Pesagem</h1>
    <div class="meta">${brand.legalName} · CNPJ ${brand.cnpj} · ${brand.address.street}, ${brand.address.number} — ${brand.address.district}, ${brandHelpers.cityUfDash}</div>
    <p style="font-size:13px;"><strong>Pedido:</strong> ${escHtml(order.order_number)} &nbsp;|&nbsp; <strong>Paciente/Cliente:</strong> ${escHtml(order.customer_name)} &nbsp;|&nbsp; <strong>Telefone:</strong> ${escHtml(order.customer_phone)}</p>
    <p style="font-size:12px;"><strong>Entrega:</strong> ${escHtml(order.shipping_carrier)} — ${escHtml(order.shipping_street)}, ${escHtml(order.shipping_number)} (${escHtml(order.shipping_neighborhood)}, ${escHtml(order.shipping_city)}/${escHtml(order.shipping_state)})</p>
    <table>
      <thead><tr><th>#</th><th>Fórmula / Ativo</th><th>Emb. / Apres.</th><th>Qtd</th><th>Lote Insumo</th><th>Validade</th></tr></thead>
      <tbody>${itemsHtml}</tbody>
    </table>
    <div class="box">
      <strong>Excipiente / Observações de Bancada:</strong> ________________________________________________<br><br>
      <strong>Conferência Pesagem:</strong> _______________________ &nbsp;&nbsp; <strong>Controle de Qualidade / RT:</strong> _______________________
    </div>
    <p style="margin-top:16px;"><button onclick="window.print()">Imprimir Ficha</button></p>
  </body></html>`);
  win.document.close();
}

/** Data 'YYYY-MM-DD' → 'sex, 18/12/2026' (pt-BR). */
function formatDutyDate(iso) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Data de hoje no fuso local, 'YYYY-MM-DD'. */
function localIsoDate() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function openMotoboyManifestPrint(manifest = []) {
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) return;
  const rowsHtml = manifest
    .map(
      (m) => `<tr>
        <td><strong>${escHtml(m.order_number)}</strong></td>
        <td>${escHtml(m.customer_name)}<br><small>${escHtml(m.customer_phone)}</small></td>
        <td><strong>${escHtml(m.neighborhood)}</strong> — ${escHtml(m.address)}</td>
        <td>${escHtml(m.payment_note)}</td>
        <td>${escHtml(m.items_summary)}</td>
      </tr>`
    )
    .join('');
  win.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" />
    <title>Romaneio Motoboy ${brand.address.city} — ${brand.name}</title>
    <style>body{font-family:system-ui,sans-serif;padding:24px;font-size:12px;} table{width:100%;border-collapse:collapse;margin-top:12px;} th,td{border:1px solid #bbb;padding:7px;text-align:left;} th{background:#f2f2f2;} @media print{button{display:none;}}</style>
    </head><body>
    <h1 style="font-size:18px;margin:0 0 4px;">Romaneio Motoboy ${brandHelpers.cityUfDash} — ${brand.name}</h1>
    <div>Saída ${brand.address.street}, ${brand.address.number} — ${brand.address.district} · Gerado em ${new Date().toLocaleString('pt-BR')}</div>
    <table><thead><tr><th>Pedido</th><th>Cliente</th><th>Bairro / Endereço</th><th>Cobrança</th><th>Itens</th></tr></thead><tbody>${rowsHtml}</tbody></table>
    <p style="margin-top:14px;"><button onclick="window.print()">Imprimir Romaneio</button></p>
    </body></html>`);
  win.document.close();
}

export function AdminApp() {
  const [admin, setAdmin] = useState(null);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showTotpField, setShowTotpField] = useState(false);
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [tabData, setTabData] = useState(null);
  const [tabError, setTabError] = useState('');
  const [dashboardRefreshing, setDashboardRefreshing] = useState(false);
  const [orderStageFilter, setOrderStageFilter] = useState('');

  // Import CSV state
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [csvMarkMissing, setCsvMarkMissing] = useState(false);
  const [csvResult, setCsvResult] = useState(null);

  // 2FA activation state (when admin logs in before enabling TOTP)
  const [totpSetup, setTotpSetup] = useState({ secret: '', otpauthUrl: '', code: '', error: '', loading: false });

  const totpWrapRef = useRef(null);
  const auditStreamRef = useRef(null);

  useEffect(() => {
    adminFetch('/api/admin/auth')
      .then((res) => {
        if (res.authenticated) setAdmin(res.admin);
      })
      .catch(() => {})
      .finally(() => setBootstrapped(true));
  }, []);

  useEffect(() => {
    if (totpWrapRef.current) {
      bindErrorClearOnInput(totpWrapRef.current);
      if (loginError) triggerErrorShake(totpWrapRef.current, loginError);
    }
  }, [loginError, admin]);

  const loadTabData = async (tab = currentTab) => {
    setTabError('');
    setTabData(null);
    if (tab === 'import' || tab === 'fiscal' || tab === 'integrations' || tab === 'pdv' || tab === 'ajuda' || tab === 'prescriptions') return;
    try {
      const endpointMap = {
        dashboard: '/api/admin/dashboard',
        orders: '/api/admin/orders',
        products: '/api/admin/products',
        shipping: '/api/admin/settings',
        duty: '/api/admin/duty',
        marketing: '/api/admin/settings',
        audit: '/api/admin/audit',
        abc: '/api/admin/dashboard?view=abc',
      };
      const res = await adminFetch(endpointMap[tab]);
      setTabData(res);
    } catch (err) {
      if (err.status === 401) {
        setAdmin(null);
        setLoginError('Sessão expirada. Faça login novamente.');
        return;
      }
      setTabError(err.message);
    }
  };

  useEffect(() => {
    if (admin) loadTabData(currentTab);
  }, [admin, currentTab]);

  useEffect(() => {
    if (currentTab !== 'audit' || !tabData || !auditStreamRef.current) return undefined;
    const box = auditStreamRef.current.querySelector('#admin-audit-stream');
    const ctrl = box ? startReasoningStream(box) : null;
    return () => ctrl?.stop?.();
  }, [currentTab, tabData]);

  if (!bootstrapped) {
    return <AdminAuthSkeleton />;
  }

  if (!admin) {
    const handleLogin = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      setLoginError('');
      try {
        const res = await adminFetch('/api/admin/auth', {
          method: 'POST',
          body: JSON.stringify({
            email: fd.get('email'),
            password: fd.get('password'),
            totp_code: fd.get('totp_code'),
          }),
        });
        setAdmin(res.admin);
      } catch (err) {
        if (/2FA|TOTP/i.test(err.message)) {
          setShowTotpField(true);
        }
        setLoginError(err.message);
      }
    };

    return (
      <main className="admin-login-wrap">
        <Card className="admin-login-card rounded-xl shadow-md border border-[var(--border)] bg-[var(--surface)]">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <div className="brand-wordmark">
              Farmácia <span>{brand.shortName}</span>
            </div>
            <ThemeToggleButton id="theme-toggle-admin-login" variant="header" />
          </div>
          <h1 className="display-heading" style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
            Painel Administrativo
          </h1>
          <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
            Acesso administrativo {brand.name}.
          </p>

          {loginError ? (
            <Alert status="danger" className="mb-4">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{loginError}</Alert.Description>
              </Alert.Content>
            </Alert>
          ) : null}

          <form id="admin-login-form" onSubmit={handleLogin} style={{ display: 'grid', gap: '0.85rem' }}>
            <div>
              <label htmlFor="adm-email" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                E-mail
              </label>
              <input id="adm-email" name="email" type="email" required className="admin-input" placeholder="seu@email.com" autoComplete="username" />
            </div>
            <div>
              <label htmlFor="adm-password" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Senha
              </label>
              <input id="adm-password" name="password" type="password" required autoComplete="current-password" className="admin-input" />
            </div>
            {showTotpField ? (
              <div className={`t-input-wrap ${loginError ? 'is-error' : ''}`} id="adm-totp-wrap" ref={totpWrapRef}>
                <label htmlFor="adm-totp" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                  Código 2FA (6 dígitos)
                </label>
                <input
                  id="adm-totp"
                  name="totp_code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  maxLength={6}
                  className={`admin-input t-input tabular-nums ${loginError ? 'is-error' : ''}`}
                  placeholder="000000"
                />
                <p className="t-error-msg">{loginError || 'Credenciais ou código 2FA inválidos.'}</p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowTotpField(true)}
                style={{
                  justifySelf: 'start',
                  background: 'none',
                  border: 0,
                  padding: 0,
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                Tenho código 2FA (opcional)
              </button>
            )}
            <Button type="submit" variant="primary" fullWidth className="rounded-sm font-semibold">
              Entrar no Painel
            </Button>
          </form>
        </Card>
      </main>
    );
  }

  const handleLogout = async () => {
    await adminFetch('/api/admin/auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) });
    setAdmin(null);
    setLoginError('');
  };

  const handleRevokeAll = async () => {
    await adminFetch('/api/admin/auth', { method: 'POST', body: JSON.stringify({ action: 'revoke_all' }) });
    setAdmin(null);
    setLoginError('Todas as sessões administrativas foram encerradas.');
  };

  const handleStartTotpSetup = async () => {
    setTotpSetup((prev) => ({ ...prev, error: '', loading: true }));
    try {
      const res = await adminFetch('/api/admin/auth', {
        method: 'POST',
        body: JSON.stringify({ action: 'setup_2fa' }),
      });
      setTotpSetup({ secret: res.secret, otpauthUrl: res.otpauth_url, code: '', error: '', loading: false });
    } catch (err) {
      setTotpSetup((prev) => ({ ...prev, error: err.message, loading: false }));
    }
  };

  const handleConfirmTotpSetup = async (e) => {
    e.preventDefault();
    setTotpSetup((prev) => ({ ...prev, error: '', loading: true }));
    try {
      await adminFetch('/api/admin/auth', {
        method: 'POST',
        body: JSON.stringify({ action: 'enable_2fa', totp_code: totpSetup.code }),
      });
      setAdmin((prev) => (prev ? { ...prev, totp_enabled: true } : prev));
      setTotpSetup({ secret: '', otpauthUrl: '', code: '', error: '', loading: false });
      showToast('2FA ativado com sucesso! Próximos logins exigirão o código de 6 dígitos.', { variant: 'success' });
    } catch (err) {
      setTotpSetup((prev) => ({ ...prev, error: err.message, loading: false }));
    }
  };

  const handleOrderPatch = async (orderId, version, e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await adminFetch('/api/admin/orders', {
      method: 'PATCH',
      body: JSON.stringify({
        order_id: orderId,
        version,
        order_status: fd.get('order_status'),
        tracking_code: fd.get('tracking_code'),
        nfe_number: fd.get('nfe_number'),
      }),
    });
    showToast('Pedido atualizado!', { variant: 'success' });
    loadTabData('orders');
  };

  const handleConfirmInPersonPayment = async (orderId, version) => {
    await adminFetch('/api/admin/orders', {
      method: 'POST',
      body: JSON.stringify({
        action: 'confirm_in_person_payment',
        order_id: orderId,
        version,
        status: 'approved',
      }),
    });
    showToast('Pagamento presencial confirmado!', { variant: 'success' });
    loadTabData('orders');
  };

  const handleDeleteOrder = async (orderId) => {
    await adminFetch('/api/admin/orders', {
      method: 'POST',
      body: JSON.stringify({ action: 'delete_order', order_id: orderId }),
    });
    showToast('Pedido removido e estoque estornado.', { variant: 'success' });
    loadTabData('orders');
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    const formEl = e.target;
    const fd = new FormData(formEl);
    await adminFetch('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(Object.fromEntries(fd.entries())),
    });
    showToast('Fórmula/produto cadastrado no catálogo!', { variant: 'success' });
    formEl.reset();
    loadTabData('products');
  };

  const handleSaveRawMaterial = async (e) => {
    e.preventDefault();
    const formEl = e.target;
    const fd = new FormData(formEl);
    try {
      await adminFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          action: 'save_raw_material',
          code: fd.get('code'),
          name: fd.get('name'),
          kind: fd.get('kind'),
          unit: fd.get('unit'),
          stock_qty: Number(fd.get('stock_qty')),
          min_stock_qty: Number(fd.get('min_stock_qty')),
          supplier_lot: fd.get('supplier_lot'),
          expires_at: fd.get('expires_at') || null,
          equivalence_factor: Number(fd.get('equivalence_factor') || 1),
          cost_per_unit_cents: Number(fd.get('cost_per_unit_cents') || 0),
        }),
      });
      showToast('Insumo salvo com sucesso!', { variant: 'success' });
      formEl.reset();
      loadTabData('products');
    } catch (err) {
      showToast(err.message, { variant: 'danger' });
    }
  };

  const handleToggleProduct = async (prod) => {
    await adminFetch('/api/admin/products', {
      method: 'PATCH',
      body: JSON.stringify({ id: Number(prod.id), active: !prod.active }),
    });
    showToast(prod.active ? 'Produto desativado' : 'Produto reativado', { variant: 'success' });
    loadTabData('products');
  };

  const handleCsvPreview = async () => {
    const res = await adminFetch('/api/admin/import', {
      method: 'POST',
      body: JSON.stringify({ mode: 'preview', raw_text: csvText }),
    });
    setCsvResult({ type: 'preview', ...res });
  };

  const handleCsvApply = async () => {
    try {
      const res = await adminFetch('/api/admin/import', {
        method: 'POST',
        body: JSON.stringify({ mode: 'apply', raw_text: csvText, mark_missing_out_of_stock: csvMarkMissing }),
      });
      setCsvResult({ type: 'apply', ...res });
      showToast('Catálogo CSV sincronizado!', { variant: 'success' });
    } catch (err) {
      setCsvResult({ type: 'error', message: err.message });
    }
  };

  const handleSaveStoreSettings = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await adminFetch('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({
        action: 'update_store',
        settings: {
          announcement_text: fd.get('announcement_text'),
          free_shipping_unai_cents: Number(fd.get('free_shipping_unai_cents')),
          free_shipping_national_cents: Number(fd.get('free_shipping_national_cents')),
          pix_discount_bps: Number(fd.get('pix_discount_bps')),
          local_pickup_enabled: Boolean(fd.get('local_pickup_enabled')),
          pharmacist_name: fd.get('pharmacist_name'),
          pharmacist_crf: fd.get('pharmacist_crf'),
          phone_primary: fd.get('phone_primary'),
          phone_secondary: fd.get('phone_secondary'),
          support_hours: fd.get('support_hours'),
          quote_validity_days: Number(fd.get('quote_validity_days') || 7),
          anvisa_notice: fd.get('anvisa_notice'),
        },
      }),
    });
    showToast('Configurações salvas!', { variant: 'success' });
    loadTabData('shipping');
  };

  const handleSaveNeighborhood = async (id, feeCents) => {
    await adminFetch('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_neighborhood', id, fee_cents: Number(feeCents) }),
    });
    showToast('Taxa do bairro atualizada!', { variant: 'success' });
    loadTabData('shipping');
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    const formEl = e.target;
    const fd = new FormData(formEl);
    await adminFetch('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({
        action: 'create_coupon',
        code: fd.get('code'),
        discount_type: fd.get('discount_type'),
        discount_value: Number(fd.get('discount_value')),
        min_order_cents: Number(fd.get('min_order_cents')),
        unai_only: Boolean(fd.get('unai_only')),
      }),
    });
    showToast('Cupom criado!', { variant: 'success' });
    formEl.reset();
    loadTabData('marketing');
  };

  const handleAnswerQuestion = async (id, e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await adminFetch('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({ action: 'answer_question', id, answer: fd.get('answer') }),
    });
    showToast('Resposta publicada na loja!', { variant: 'success' });
    loadTabData('marketing');
  };

  const handleSaveDuty = async (e) => {
    e.preventDefault();
    const formEl = e.target;
    const fd = new FormData(formEl);
    try {
      const res = await adminFetch('/api/admin/duty', {
        method: 'POST',
        body: JSON.stringify({
          duty_date: fd.get('duty_date'),
          starts_at: fd.get('starts_at'),
          ends_at: fd.get('ends_at'),
          note: fd.get('note'),
        }),
      });
      setTabData({ shifts: res.shifts });
      formEl.reset();
      showToast('Plantão salvo!', { variant: 'success' });
    } catch (err) {
      showToast(err.message, { variant: 'danger' });
    }
  };

  const handleDeleteDuty = async (shift) => {
    if (!window.confirm(`Remover o plantão de ${formatDutyDate(shift.duty_date)}?`)) return;
    try {
      const res = await adminFetch(`/api/admin/duty?id=${encodeURIComponent(shift.id)}`, { method: 'DELETE' });
      setTabData({ shifts: res.shifts });
      showToast('Plantão removido.', { variant: 'success' });
    } catch (err) {
      showToast(err.message, { variant: 'danger' });
    }
  };

  const refreshDashboard = async () => {
    setDashboardRefreshing(true);
    try {
      await loadTabData('dashboard');
    } finally {
      setDashboardRefreshing(false);
    }
  };

  let auditStreamLines = [];
  if (currentTab === 'audit' && tabData) {
    auditStreamLines = [
      ...(tabData.audit_logs || []).slice(0, 8).map(
        (a) => `✓ Auditoria: ${a.admin_email} executou "${a.action}" em ${a.entity_type} #${a.entity_id}`
      ),
      ...(tabData.webhook_events || []).slice(0, 8).map(
        (w) => `• Webhook ${w.event_id} (${w.resource_id}) — HMAC ${w.signature_valid ? 'válida' : 'inválida'}`
      ),
    ];

  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="brand-wordmark" style={{ color: '#FFFFFF', marginBottom: '0.25rem' }}>
          Farmácia <span>{brand.shortName}</span>
        </div>
        <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.68)', marginBottom: '1rem' }}>
          {admin.email}
        </div>
        {ADMIN_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`admin-nav-btn ${currentTab === t.id ? 'is-active' : ''}`}
            data-tab={t.id}
            onClick={() => {
              // Limpa os dados da aba anterior na mesma ação, senão a nova aba
              // renderiza com dados de outra aba e a tela quebra.
              setTabData(null);
              setTabError('');
              setCurrentTab(t.id);
            }}
          >
            {t.label}
          </button>
        ))}

        <div
          style={{
            marginTop: 'auto',
            paddingTop: '1rem',
            borderTop: '1px solid rgba(255,255,255,0.14)',
            display: 'grid',
            gap: '0.5rem',
          }}
        >
          <ThemeToggleButton id="theme-toggle-admin" variant="admin" />
          <a href="/" className="admin-nav-btn" style={{ textAlign: 'center', border: '1px solid rgba(255,255,255,0.2)' }}>
            Ver Loja
          </a>
          <button type="button" id="adm-revoke-all" className="admin-nav-btn" style={{ color: '#FCA5A5' }} onClick={handleRevokeAll}>
            Encerrar todas sessões
          </button>
          <button type="button" id="adm-logout" className="admin-nav-btn" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </aside>

      <main className="admin-main" id="admin-content">
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
          <span className="admin-env-label">Painel operacional</span>
        </div>
        {!admin.totp_enabled ? (
          <Card className="admin-panel rounded-none shadow-none mb-4" style={{ borderColor: 'var(--color-warning, #d97706)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div>
                <h2 className="display-heading" style={{ fontSize: '1.2rem' }}>
                  Ativar autenticação 2FA (TOTP)
                </h2>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Seu usuário ainda não possui 2FA ativo. Ative agora para proteger os próximos acessos ao painel.
                </p>
              </div>
              {!totpSetup.secret ? (
                <Button type="button" variant="primary" size="sm" isDisabled={totpSetup.loading} onPress={handleStartTotpSetup}>
                  {totpSetup.loading ? 'Gerando chave…' : 'Ativar 2FA agora'}
                </Button>
              ) : null}
            </div>

            {totpSetup.secret ? (
              <form onSubmit={handleConfirmTotpSetup} style={{ marginTop: '0.9rem', display: 'grid', gap: '0.75rem' }}>
                <div style={{ fontSize: '0.84rem', background: 'var(--bg-surface)', padding: '0.75rem', border: '1px solid var(--border-subtle)' }}>
                  <div>
                    <strong>Chave manual (Google Authenticator / Authy):</strong>{' '}
                    <code className="tabular-nums" style={{ fontWeight: 700 }}>{totpSetup.secret}</code>
                  </div>
                  <div style={{ marginTop: '0.35rem', wordBreak: 'break-all', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    URI: {totpSetup.otpauthUrl}
                  </div>
                </div>
                {totpSetup.error ? (
                  <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Description>{totpSetup.error}</Alert.Description>
                    </Alert.Content>
                  </Alert>
                ) : null}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    className="admin-input tabular-nums"
                    style={{ maxWidth: '180px' }}
                    placeholder="Código 6 dígitos"
                    value={totpSetup.code}
                    onChange={(e) => setTotpSetup((prev) => ({ ...prev, code: e.target.value }))}
                  />
                  <Button type="submit" variant="primary" size="sm" isDisabled={totpSetup.loading}>
                    {totpSetup.loading ? 'Validando…' : 'Confirmar e ativar 2FA'}
                  </Button>
                </div>
              </form>
            ) : null}
          </Card>
        ) : null}

        {tabError ? (
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>Erro: {tabError}</Alert.Description>
            </Alert.Content>
          </Alert>
        ) : currentTab !== 'import' && currentTab !== 'fiscal' && currentTab !== 'integrations' && currentTab !== 'pdv' && currentTab !== 'abc' && currentTab !== 'ajuda' && currentTab !== 'prescriptions' && !tabData ? (
          <AdminModuleSkeleton />
        ) : null}

        {/* DASHBOARD */}
        {currentTab === 'dashboard' && tabData ? (
          <>
            <header className="admin-dashboard-heading">
              <h1 className="display-heading" style={{ fontSize: '2rem' }}>
                Visão Geral {brand.name}
              </h1>
              <div className="admin-refresh-controls">
                <Button type="button" variant="outline" size="sm" isDisabled={dashboardRefreshing} onPress={refreshDashboard}>
                  Atualizar painel
                </Button>
                {dashboardRefreshing && (
                  <span dangerouslySetInnerHTML={{ __html: renderThinkingStatesMarkup(['Consultando indicadores…']) }} />
                )}
              </div>
            </header>
            <div className="kpi-grid">
              <Card className="kpi-card rounded-none shadow-none">
                <div className="kpi-label">Vendas Hoje</div>
                <div className="kpi-value"><NumberSubtleChange value={tabData.metrics.sales_today_cents} format={formatBRL} /></div>
              </Card>
              <Card className="kpi-card rounded-none shadow-none">
                <div className="kpi-label">Vendas Mês</div>
                <div className="kpi-value"><NumberSubtleChange value={tabData.metrics.sales_month_cents} format={formatBRL} /></div>
              </Card>
              <Card className="kpi-card rounded-none shadow-none">
                <div className="kpi-label">Ticket Médio</div>
                <div className="kpi-value"><NumberSubtleChange value={tabData.metrics.ticket_avg_cents} format={formatBRL} /></div>
              </Card>
              <Card className="kpi-card rounded-none shadow-none">
                <div className="kpi-label">Margem Bruta Est.</div>
                <div className="kpi-value" style={{ color: 'var(--color-success)' }}>
                  <NumberSubtleChange value={tabData.metrics.gross_margin_cents} format={formatBRL} />
                </div>
              </Card>
              <Card className="kpi-card rounded-none shadow-none">
                <div className="kpi-label">Cancelamento</div>
                <div className="kpi-value"><NumberSubtleChange value={tabData.metrics.cancellation_rate_pct} format={(value) => `${value}%`} /></div>
              </Card>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '1rem' }}>
              <Card className="admin-panel rounded-none shadow-none">
                <h2 className="display-heading" style={{ fontSize: '1.35rem', marginBottom: '0.6rem' }}>
                  {brandHelpers.cityUfDash} vs. Brasil (Correios)
                </h2>
                <p style={{ margin: '0.35rem 0' }}>
                  <strong>{brandHelpers.cityUfDash}:</strong> {tabData.metrics.region_comparison.unai.count} pedidos aprovados (
                  {formatBRL(tabData.metrics.region_comparison.unai.revenue_cents)})
                </p>
                <p style={{ margin: '0.35rem 0' }}>
                  <strong>Brasil:</strong> {tabData.metrics.region_comparison.brasil.count} pedidos aprovados (
                  {formatBRL(tabData.metrics.region_comparison.brasil.revenue_cents)})
                </p>
              </Card>
              <Card className="admin-panel rounded-none shadow-none">
                <h2 className="display-heading" style={{ fontSize: '1.35rem', marginBottom: '0.6rem' }}>
                  Alertas Operacionais &amp; Bancada
                </h2>
                <p style={{ margin: '0.35rem 0' }}>
                  • Receitas aguardando orçamento:{' '}
                  <strong>{tabData.alerts.pending_prescriptions_count ?? 0}</strong>
                </p>
                <p style={{ margin: '0.35rem 0' }}>
                  • Pedidos em bancada de manipulação:{' '}
                  <strong>{tabData.alerts.in_manipulation_count ?? 0}</strong>
                </p>
                <p style={{ margin: '0.35rem 0' }}>
                  • Pedidos pagos aguardando despacho: <strong>{tabData.alerts.awaiting_dispatch_count}</strong>
                </p>
                <p style={{ margin: '0.35rem 0' }}>
                  • Insumos/frascos abaixo do mínimo:{' '}
                  <strong>{tabData.alerts.low_raw_materials_count ?? 0}</strong>
                </p>
                <p style={{ margin: '0.35rem 0' }}>
                  • Variações com estoque baixo / esgotado: <strong>{tabData.alerts.low_stock_count}</strong>
                </p>
                <p style={{ margin: '0.35rem 0' }}>
                  • Trocas / ocorrências pendentes: <strong>{tabData.alerts.pending_returns_count}</strong>
                </p>
              </Card>
            </div>

            {tabData.alerts.low_raw_materials?.length ? (
              <Card className="admin-panel rounded-none shadow-none">
                <h2 className="display-heading" style={{ fontSize: '1.25rem', marginBottom: '0.6rem' }}>
                  Insumos / Frascos Abaixo do Estoque Mínimo
                </h2>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Insumo</th>
                      <th>Tipo</th>
                      <th>Lote</th>
                      <th>Estoque / Mínimo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tabData.alerts.low_raw_materials.map((rm) => (
                      <tr key={rm.code}>
                        <td><code>{rm.code}</code></td>
                        <td>{rm.name}</td>
                        <td>{rm.kind}</td>
                        <td>{rm.supplier_lot || '—'}</td>
                        <td>
                          <strong>{rm.stock_qty} {rm.unit}</strong> / mín. {rm.min_stock_qty} {rm.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ) : null}

            {tabData.alerts.low_stock?.length ? (
              <Card className="admin-panel rounded-none shadow-none">
                <h2 className="display-heading" style={{ fontSize: '1.25rem', marginBottom: '0.6rem' }}>
                  Estoque Crítico / Esgotado
                </h2>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Produto</th>
                      <th>Cor / Tam</th>
                      <th>Modalidade</th>
                      <th>Qtd</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tabData.alerts.low_stock.map((item) => (
                      <tr key={item.sku}>
                        <td>{item.sku}</td>
                        <td>{item.product_name}</td>
                        <td>
                          {item.color_name} / {item.size}
                        </td>
                        <td>{item.stock_mode}</td>
                        <td>
                          <strong>{item.stock_qty}</strong> ({item.status})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ) : null}
          </>
        ) : null}

        {/* ORDERS */}
        {currentTab === 'orders' && tabData ? (
          <>
            <h1 className="display-heading" style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>
              Pedidos &amp; Bancada Magistral ({tabData.orders.length})
            </h1>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
              {[
                { id: '', label: 'Todos' },
                { id: 'em_conferencia_farmaceutica', label: 'Em conferência' },
                { id: 'em_manipulacao', label: 'Em manipulação' },
                { id: 'controle_de_qualidade', label: 'Controle de qualidade' },
                { id: 'pronto_para_retirada', label: 'Pronto p/ retirada' },
                { id: 'postado', label: 'Postado' },
              ].map((st) => (
                <Button
                  key={st.id || 'all'}
                  type="button"
                  size="sm"
                  variant={orderStageFilter === st.id ? 'primary' : 'outline'}
                  onPress={() => setOrderStageFilter(st.id)}
                >
                  {st.label}
                </Button>
              ))}
            </div>
            {tabData.motoboy_manifest?.length ? (
              <Card className="admin-panel rounded-none shadow-none" style={{ borderLeft: '4px solid var(--color-success)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <h2 className="display-heading" style={{ fontSize: '1.35rem', margin: 0 }}>
                    Romaneio Motoboy {brandHelpers.cityUfDash} ({tabData.motoboy_manifest.length})
                  </h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onPress={() => openMotoboyManifestPrint(tabData.motoboy_manifest)}
                  >
                    Imprimir Romaneio
                  </Button>
                </div>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Pedido</th>
                      <th>Cliente</th>
                      <th>Bairro / Endereço</th>
                      <th>Pagamento</th>
                      <th>Itens</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tabData.motoboy_manifest.map((m) => (
                      <tr key={m.order_number}>
                        <td>
                          <strong>{m.order_number}</strong>
                        </td>
                        <td>
                          {m.customer_name}
                          <br />
                          <small>{m.customer_phone}</small>
                        </td>
                        <td>
                          <strong>{m.neighborhood}</strong> — {m.address}
                        </td>
                        <td>{m.payment_note || 'Pago online'}</td>
                        <td>{m.items_summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ) : null}

            <Card className="admin-panel rounded-none shadow-none" style={{ overflowX: 'auto' }}>
              {tabData.orders.filter((o) => !orderStageFilter || o.order_status === orderStageFilter).length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>Nenhum pedido neste filtro.</p>
              ) : (
                tabData.orders
                  .filter((o) => !orderStageFilter || o.order_status === orderStageFilter)
                  .map((o) => (
                  <div
                    key={o.id}
                    style={{ border: '1px solid var(--border-subtle)', padding: '1rem', marginBottom: '0.85rem' }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <strong>
                          {o.order_number} • {o.customer_name}
                        </strong>
                        <Chip color={o.is_unai ? 'success' : 'default'} variant="soft" size="sm">
                          {o.is_unai ? brandHelpers.cityUfDash : 'Brasil'}
                        </Chip>
                      </div>
                      <div className="tabular-nums">
                        <strong>{formatBRL(o.total_cents)}</strong> ({o.payment_method} • {o.payment_status} •{' '}
                        <strong>{o.order_status}</strong>)
                      </div>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                      Entrega: {o.shipping_carrier} — {o.shipping_neighborhood}, {o.shipping_city}/{o.shipping_state}
                      {o.payment_method === 'cash' ? (
                        <>
                          {' '}
                          • <strong>Dinheiro · {o.cash_line || formatCashLine(o.cash)}</strong>
                        </>
                      ) : null}
                      {o.tracking_code ? (
                        <>
                          {' '}
                          • Rastreio: <strong>{o.tracking_code}</strong>
                        </>
                      ) : null}
                      {o.nfe_number ? (
                        <>
                          {' '}
                          • NF-e: <strong>{o.nfe_number}</strong>
                        </>
                      ) : null}
                      {o.amount_mismatch ? (
                        <> • <strong style={{ color: 'var(--color-danger)' }}>Divergência de valor MP</strong></>
                      ) : null}
                      {o.paid_after_cancel ? (
                        <> • <strong style={{ color: 'var(--color-warning)' }}>Pago após cancelamento</strong></>
                      ) : null}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onPress={() => openWeighingSheetPrint(o)}
                      >
                        Imprimir Ficha de Pesagem
                      </Button>
                      {o.payment_mode === 'in_person' && o.payment_status !== 'approved' ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onPress={() => handleConfirmInPersonPayment(o.id, o.version)}
                        >
                          Confirmar pagamento presencial
                        </Button>
                      ) : null}
                      {o.payment_status !== 'approved' ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          onPress={() => handleDeleteOrder(o.id)}
                        >
                          Apagar pedido
                        </Button>
                      ) : null}
                    </div>
                    <form
                      className="order-action-form"
                      onSubmit={(e) => handleOrderPatch(o.id, o.version, e)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))',
                        gap: '0.5rem',
                        marginTop: '0.75rem',
                      }}
                    >
                      <select name="order_status" className="admin-select" aria-label="Status do pedido" defaultValue={o.order_status}>
                        {MAGISTRAL_ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <input
                        name="tracking_code"
                        className="admin-input"
                        aria-label="Código de rastreio dos Correios" placeholder="Código Correios (ex.: AA123456789BR)"
                        defaultValue={o.tracking_code || ''}
                      />
                      <input
                        name="nfe_number"
                        className="admin-input"
                        aria-label="Número da NF-e" placeholder="Número NF-e"
                        defaultValue={o.nfe_number || ''}
                      />
                      <Button type="submit" variant="secondary" className="btn-dark rounded-sm font-semibold">
                        Salvar Alteração
                      </Button>
                    </form>
                    <details style={{ marginTop: '0.65rem' }}>
                      <summary style={{ cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}>
                        Ver Ordem de Compra p/ Fornecedor ({o.items.length} itens)
                      </summary>
                      <pre style={{ background: 'var(--bg-surface)', padding: '0.75rem', fontSize: '0.78rem', overflowX: 'auto', marginTop: '0.4rem' }}>
                        {o.supplier_po_text}
                      </pre>
                    </details>
                  </div>
                ))
              )}
            </Card>
          </>
        ) : null}

        {/* PRODUCTS */}
        {currentTab === 'products' && tabData ? (
          <>
            <h1 className="display-heading" style={{ fontSize: '2rem', marginBottom: '1rem' }}>
              Produtos &amp; Estoque ({tabData.products.length})
            </h1>
            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.35rem' }}>
                Cadastro dos produtos da farmácia
              </h2>
              <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Aplica o nome do modelo e o NCM (classificação fiscal) a cada produto da vitrine. Não altera preço, estoque nem fotos.
                O NCM deve ser conferido com o contador antes da primeira NF-e em produção.
              </p>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onPress={async () => {
                  try {
                    const res = await adminFetch('/api/admin/products', {
                      method: 'POST',
                      body: JSON.stringify({ action: 'apply_catalog' }),
                    });
                    showToast(`Cadastro aplicado em ${res.updated} produto(s).${res.missing?.length ? ` Não encontrados: ${res.missing.join(', ')}` : ''}`, { variant: 'success' });
                    loadTabData('products');
                  } catch (err) {
                    showToast(err.message, { variant: 'danger' });
                  }
                }}
              >
                Aplicar modelo e NCM a todos
              </Button>
            </Card>
            <PhotoBulkUpload />
            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.75rem' }}>
                Novo Produto Rápido
              </h2>
              <form
                id="adm-new-product"
                onSubmit={handleCreateProduct}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: '0.65rem' }}
              >
                <AdminTextField name="name" label="Nome do produto" required placeholder="Nome do produto" />
                <AdminTextField name="sku" label="SKU" required placeholder="SKU (ex.: CS-NOV-01-M)" />
                <AdminSelect
                  name="category_id"
                  label="Categoria"
                  defaultSelectedKey={
                    tabData.categories[0] ? String(tabData.categories[0].id) : undefined
                  }
                >
                  {tabData.categories.map((c) => (
                    <ListBox.Item key={c.id} id={String(c.id)} textValue={c.name}>
                      {c.name}
                    </ListBox.Item>
                  ))}
                </AdminSelect>
                <AdminSelect name="default_stock_mode" label="Modalidade" defaultSelectedKey="pronta_entrega_unai">
                  <ListBox.Item id="pronta_entrega_unai" textValue={`Pronta Entrega ${brand.address.city}`}>
                    Pronta Entrega {brand.address.city}
                  </ListBox.Item>
                  <ListBox.Item id="dropshipping" textValue="Dropshipping Fornecedor">
                    Dropshipping Fornecedor
                  </ListBox.Item>
                </AdminSelect>
                <AdminTextField name="color_name" label="Embalagem" required placeholder="Embalagem (ex.: Frasco)" />
                <AdminTextField name="size" label="Apresentação" required placeholder="Apresentação (ex.: 60 cápsulas)" />
                <AdminTextField name="stock_qty" type="number" label="Estoque" required placeholder="Estoque" defaultValue={5} />
                <AdminTextField name="cost_cents" type="number" label="Custo (centavos)" required placeholder="Custo em centavos" defaultValue={5000} />
                <AdminTextField name="price_cents" type="number" label="Preço (centavos)" required placeholder="Preço venda centavos" defaultValue={12990} />
                <Button type="submit" variant="primary" className="self-end rounded-sm font-semibold">
                  Cadastrar Produto
                </Button>
              </form>
            </Card>

            <Card className="admin-panel rounded-none shadow-none" style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Modalidade</th>
                    <th>Variações &amp; Estoque</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tabData.products.length ? (
                    tabData.products.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                        <br />
                        <small>{p.slug}</small>
                      </td>
                      <td>{p.default_stock_mode}</td>
                      <td>
                        {(p.variants || []).map((v) => (
                          <div key={v.id} style={{ fontSize: '0.78rem', marginBottom: '0.2rem' }}>
                            <code>{v.sku}</code> ({v.color_name}/{v.size}) — Qtd: <strong>{v.stock_qty}</strong> • Venda:{' '}
                            {formatBRL(v.price_cents)} • Custo: {formatBRL(v.cost_cents)}
                          </div>
                        ))}
                      </td>
                      <td>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-sm"
                          onPress={() => handleToggleProduct(p)}
                        >
                          {p.active ? 'Ativo (Desativar)' : 'Inativo (Ativar)'}
                        </Button>
                      </td>
                    </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ color: 'var(--text-secondary)' }}>
                        Nenhum produto cadastrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Card>
            <Card className="admin-panel rounded-none shadow-none" style={{ overflowX: 'auto' }}>
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.75rem' }}>
                Matérias-Primas, Excipientes &amp; Embalagens ({(tabData.raw_materials || []).length})
              </h2>
              <form
                id="adm-raw-material"
                onSubmit={handleSaveRawMaterial}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '0.55rem', marginBottom: '1rem' }}
              >
                <AdminTextField name="code" label="Código" required placeholder="Código (ex.: MP-ZN-01)" />
                <AdminTextField name="name" label="Ativo / insumo" required placeholder="Nome do ativo / insumo" />
                <AdminSelect name="kind" label="Tipo" defaultSelectedKey="ativo">
                  <ListBox.Item id="ativo" textValue="Ativo">Ativo</ListBox.Item>
                  <ListBox.Item id="excipiente" textValue="Excipiente">Excipiente</ListBox.Item>
                  <ListBox.Item id="capsula" textValue="Cápsula">Cápsula</ListBox.Item>
                  <ListBox.Item id="embalagem" textValue="Embalagem / Frasco">Embalagem / Frasco</ListBox.Item>
                </AdminSelect>
                <AdminSelect name="unit" label="Unidade" defaultSelectedKey="g">
                  <ListBox.Item id="g" textValue="g (gramas)">g (gramas)</ListBox.Item>
                  <ListBox.Item id="mg" textValue="mg">mg</ListBox.Item>
                  <ListBox.Item id="ml" textValue="ml">ml</ListBox.Item>
                  <ListBox.Item id="un" textValue="un (unidades)">un (unidades)</ListBox.Item>
                </AdminSelect>
                <AdminTextField name="stock_qty" type="number" label="Estoque atual" required placeholder="Estoque atual" defaultValue={500} />
                <AdminTextField name="min_stock_qty" type="number" label="Estoque mínimo" required placeholder="Estoque mínimo" defaultValue={100} />
                <AdminTextField name="supplier_lot" label="Lote do fornecedor" placeholder="Lote fornecedor" />
                <AdminTextField name="expires_at" type="date" label="Validade do lote" />
                <AdminTextField name="equivalence_factor" type="number" step="0.01" label="Fator de equivalência" placeholder="Fator equiv. (1.0)" defaultValue="1.0" />
                <AdminTextField name="cost_per_unit_cents" type="number" label="Custo por unidade (centavos)" placeholder="Custo/un (centavos)" defaultValue={15} />
                <Button type="submit" variant="primary" className="self-end rounded-sm font-semibold">
                  Salvar Insumo
                </Button>
              </form>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Insumo</th>
                    <th>Tipo</th>
                    <th>Estoque / Mín.</th>
                    <th>Lote &amp; Validade</th>
                    <th>Fator Eq.</th>
                  </tr>
                </thead>
                <tbody>
                  {(tabData.raw_materials || []).length ? (
                    (tabData.raw_materials || []).map((rm) => (
                    <tr key={rm.code}>
                      <td><code>{rm.code}</code></td>
                      <td><strong>{rm.name}</strong></td>
                      <td>{rm.kind}</td>
                      <td>
                        <strong style={{ color: Number(rm.stock_qty) <= Number(rm.min_stock_qty) ? 'var(--color-danger)' : 'inherit' }}>
                          {rm.stock_qty} {rm.unit}
                        </strong>{' '}
                        / {rm.min_stock_qty} {rm.unit}
                      </td>
                      <td>{rm.supplier_lot || '—'} · {rm.expires_at ? String(rm.expires_at).slice(0, 10) : '—'}</td>
                      <td>{rm.equivalence_factor || 1}</td>
                    </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>
                        Nenhum insumo cadastrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Card>
          </>
        ) : null}

        {/* IMPORT CSV */}
        {currentTab === 'prescriptions' ? <PrescriptionPanel /> : null}
        {currentTab === 'fiscal' ? <FiscalPanel /> : null}
        {currentTab === 'integrations' ? <IntegrationsPanel /> : null}
        {currentTab === 'pdv' ? <PdvPanel /> : null}
        {currentTab === 'abc' && tabData ? <AbcPanel sales={tabData.sales} /> : null}
        {currentTab === 'ajuda' ? <HelpPanel /> : null}
        {currentTab === 'import' ? (
          <>
            <h1 className="display-heading" style={{ fontSize: '2rem', marginBottom: '1rem' }}>
              Importação CSV / Planilha &amp; Sincronização
            </h1>
            <Card className="admin-panel rounded-none shadow-none">
              <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                Cole linhas CSV ou diretamente do Excel/Google Sheets (separado por vírgula, ponto e vírgula ou tabulação). Clique em{' '}
                <strong>Pré-visualizar</strong> para conferir erros antes de gravar.
              </p>
              <textarea
                id="csv-input"
                rows={7}
                className="admin-textarea"
                style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.85rem', alignItems: 'center' }}>
                <label style={{ fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <input
                    type="checkbox"
                    id="csv-mark-missing"
                    checked={csvMarkMissing}
                    onChange={(e) => setCsvMarkMissing(e.target.checked)}
                  />
                  Marcar como esgotado o que o fornecedor não enviou
                </label>
                <Button type="button" variant="outline" id="csv-preview-btn" onPress={handleCsvPreview}>
                  Pré-visualizar Erros
                </Button>
                <Button type="button" variant="primary" id="csv-apply-btn" onPress={handleCsvApply}>
                  Importar e Sincronizar
                </Button>
              </div>
              {csvResult ? (
                <div id="csv-result" style={{ marginTop: '1rem' }}>
                  {csvResult.type === 'preview' ? (
                    <div style={{ padding: '0.85rem', background: 'var(--bg-surface)' }}>
                      <strong>Prévia:</strong> {csvResult.valid_count} linhas válidas •{' '}
                      <strong style={{ color: csvResult.error_count ? 'var(--color-danger)' : 'var(--color-success)' }}>
                        {csvResult.error_count} erros
                      </strong>
                      {csvResult.errors?.length ? (
                        <ul>
                          {csvResult.errors.map((err, i) => (
                            <li key={i}>
                              Linha {err.line}: {err.message}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ) : null}
                  {csvResult.type === 'apply' ? (
                    <Alert status="success">
                      <Alert.Indicator />
                      <Alert.Content>
                        <Alert.Description>
                          Sincronização concluída! {csvResult.log.updated_rows} variações atualizadas ({csvResult.log.out_of_stock_count} esgotadas).
                        </Alert.Description>
                      </Alert.Content>
                    </Alert>
                  ) : null}
                  {csvResult.type === 'error' ? (
                    <Alert status="danger">
                      <Alert.Indicator />
                      <Alert.Content>
                        <Alert.Description>{csvResult.message}</Alert.Description>
                      </Alert.Content>
                    </Alert>
                  ) : null}
                </div>
              ) : null}
            </Card>
          </>
        ) : null}

        {/* SHIPPING SETTINGS */}
        {currentTab === 'shipping' && tabData ? (
          <>
            <h1 className="display-heading" style={{ fontSize: '2rem', marginBottom: '1rem' }}>
              Logística {brandHelpers.cityUfDash} &amp; Frete
            </h1>
            <Card className="admin-panel rounded-none shadow-none">
              <form id="adm-store-settings" onSubmit={handleSaveStoreSettings} style={{ display: 'grid', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                    Faixa superior do site (Announcement Bar)
                  </label>
                  <input name="announcement_text" className="admin-input" defaultValue={tabData.settings.announcement_text || ''} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Frete Grátis {brand.address.city} (centavos)</label>
                    <input
                      name="free_shipping_unai_cents"
                      type="number"
                      className="admin-input"
                      defaultValue={Number(tabData.settings.free_shipping_unai_cents || 19900)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Frete Grátis Brasil (centavos)</label>
                    <input
                      name="free_shipping_national_cents"
                      type="number"
                      className="admin-input"
                      defaultValue={Number(tabData.settings.free_shipping_national_cents || 39900)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Desconto Pix (bps, ex 500 = 5%)</label>
                    <input
                      name="pix_discount_bps"
                      type="number"
                      className="admin-input"
                      defaultValue={Number(tabData.settings.pix_discount_bps || 0)}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Responsável Técnico (Nome Completo)</label>
                    <input
                      name="pharmacist_name"
                      className="admin-input"
                      defaultValue={tabData.settings.pharmacist_name || brand.pharmacist.name}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>CRF-MG (ANVISA RDC 67/2007)</label>
                    <input
                      name="pharmacist_crf"
                      className="admin-input"
                      defaultValue={tabData.settings.pharmacist_crf || brand.pharmacist.crf}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Telefone Principal</label>
                    <input
                      name="phone_primary"
                      className="admin-input"
                      defaultValue={tabData.settings.phone_primary || brand.phones[0]}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Telefone Secundário</label>
                    <input
                      name="phone_secondary"
                      className="admin-input"
                      defaultValue={tabData.settings.phone_secondary || brand.phones[1]}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Horário de Atendimento</label>
                    <input
                      name="support_hours"
                      className="admin-input"
                      defaultValue={tabData.settings.support_hours || brand.hours.full}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Validade do Orçamento (dias)</label>
                    <input
                      name="quote_validity_days"
                      type="number"
                      className="admin-input"
                      defaultValue={Number(tabData.settings.quote_validity_days || 7)}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Aviso Padrão ANVISA (Rodapé)</label>
                  <input
                    name="anvisa_notice"
                    className="admin-input"
                    defaultValue={tabData.settings.anvisa_notice || ''}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem' }}>
                  <input
                    type="checkbox"
                    name="local_pickup_enabled"
                    defaultChecked={Boolean(tabData.settings.local_pickup_enabled)}
                  />
                  Retirada Local na {brand.name} ({brand.address.street}, {brand.address.number} — {brand.address.district}, {brandHelpers.cityUfDash})
                </label>
                <Button type="submit" variant="primary" className="justify-self-start rounded-sm font-semibold">
                  Salvar Configurações
                </Button>
              </form>
            </Card>

            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.35rem', marginBottom: '0.75rem' }}>
                Taxas por Bairro de {brandHelpers.cityUfDash}
              </h2>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Bairro</th>
                    <th>Zona</th>
                    <th>Taxa Motoboy</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {tabData.neighborhoods.map((nb) => (
                    <tr key={nb.id}>
                      <td>
                        <strong>{nb.name}</strong>
                      </td>
                      <td>{nb.zone}</td>
                      <td>
                        <input
                          id={`nb-fee-${nb.id}`}
                          type="number"
                          className="admin-input"
                          defaultValue={nb.fee_cents}
                          style={{ maxWidth: '120px' }}
                        />
                      </td>
                      <td>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onPress={() => {
                            const val = document.getElementById(`nb-fee-${nb.id}`)?.value;
                            handleSaveNeighborhood(nb.id, val);
                          }}
                        >
                          Salvar
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </>
        ) : null}

        {/* MARKETING & RETURNS */}
        {currentTab === 'marketing' && tabData ? (
          <>
            <h1 className="display-heading" style={{ fontSize: '2rem', marginBottom: '1rem' }}>
              Cupons, Perguntas &amp; Trocas
            </h1>
            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.65rem' }}>
                Novo Cupom
              </h2>
              <form
                id="adm-new-coupon"
                onSubmit={handleCreateCoupon}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '0.6rem' }}
              >
                <AdminTextField name="code" label="Código do cupom" required placeholder={`Código (ex.: ${brand.copy.localCoupon})`} />
                <AdminSelect name="discount_type" label="Tipo de desconto" defaultSelectedKey="percent">
                  <ListBox.Item id="percent" textValue="Percentual (bps)">Percentual (bps)</ListBox.Item>
                  <ListBox.Item id="fixed" textValue="Valor fixo (centavos)">Valor fixo (centavos)</ListBox.Item>
                </AdminSelect>
                <AdminTextField name="discount_value" type="number" label="Valor do desconto" required placeholder="1500 = 15% ou R$15" />
                <AdminTextField name="min_order_cents" type="number" label="Pedido mínimo (centavos)" placeholder="Mínimo centavos" defaultValue={10000} />
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', alignSelf: 'end', paddingBottom: '0.55rem' }}>
                  <input type="checkbox" name="unai_only" /> Só {brand.address.city}
                </label>
                <Button type="submit" variant="primary" className="self-end rounded-sm font-semibold">
                  Criar Cupom
                </Button>
              </form>
              <div style={{ marginTop: '0.85rem' }}>
                {tabData.coupons.length ? (
                  tabData.coupons.map((c) => (
                    <div key={c.code}>
                      <code>{c.code}</code> — {c.discount_type} ({c.discount_value}) • usos: {c.uses_count}
                      {c.unai_only ? ` • ${brandHelpers.cityUfDash}` : ''}
                    </div>
                  ))
                ) : (
                  <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Nenhum cupom cadastrado.</p>
                )}
              </div>
            </Card>

            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.65rem' }}>
                Perguntas Pendentes / Moderadas ({tabData.questions.length})
              </h2>
              {tabData.questions.length ? (
                tabData.questions.map((q) => (
                  <form
                    key={q.id}
                    className="adm-answer-q"
                    onSubmit={(e) => handleAnswerQuestion(q.id, e)}
                    style={{ borderBottom: '1px solid var(--border-subtle)', paddingBlock: '0.65rem', display: 'grid', gap: '0.4rem' }}
                  >
                    <div>
                      <strong>{q.customer_name}:</strong> {q.question}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
                      <div style={{ flex: 1 }}>
                        <AdminTextField
                          name="answer"
                          label="Resposta à pergunta"
                          placeholder="Responder e publicar na loja..."
                          defaultValue={q.answer || ''}
                        />
                      </div>
                      <Button type="submit" variant="secondary" className="btn-dark rounded-sm font-semibold">
                        Publicar
                      </Button>
                    </div>
                  </form>
                ))
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>Nenhuma pergunta pendente.</p>
              )}
            </Card>

            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.65rem' }}>
                Chamados de Troca e Devolução ({tabData.returns?.length || 0})
              </h2>
              {tabData.returns?.length ? (
                tabData.returns.map((r) => (
                  <div key={r.protocol_number} style={{ borderBottom: '1px solid var(--border-subtle)', paddingBlock: '0.65rem' }}>
                    <strong>{r.protocol_number}</strong> • {r.request_type} • Status: <strong>{r.status}</strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{r.reason}</div>
                  </div>
                ))
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>Nenhuma solicitação de troca aberta.</p>
              )}
            </Card>
          </>
        ) : null}

        {/* PLANTÃO */}
        {currentTab === 'duty' && tabData ? (
          <>
            <h1 className="display-heading" style={{ fontSize: '2rem', marginBottom: '1rem' }}>
              Escala de plantão
            </h1>
            <Card className="admin-panel rounded-none shadow-none">
              <p style={{ margin: '0 0 0.85rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Cadastre os dias em que a farmácia está de plantão. O aviso aparece sozinho no site no dia do plantão e some no dia seguinte.
              </p>
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.65rem' }}>
                Novo plantão
              </h2>
              <form
                id="adm-new-duty"
                onSubmit={handleSaveDuty}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '0.6rem', alignItems: 'end' }}
              >
                <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.82rem' }}>
                  Data
                  <input type="date" name="duty_date" required className="admin-input" />
                </label>
                <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.82rem' }}>
                  Início
                  <input type="time" name="starts_at" required defaultValue="07:00" className="admin-input tabular-nums" />
                </label>
                <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.82rem' }}>
                  Término
                  <input type="time" name="ends_at" required defaultValue="22:00" className="admin-input tabular-nums" />
                </label>
                <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.82rem' }}>
                  Observação
                  <input
                    type="text"
                    name="note"
                    maxLength={140}
                    className="admin-input"
                    placeholder="Ex.: plantão da escala municipal"
                  />
                </label>
                <Button type="submit" variant="primary" className="rounded-sm font-semibold">
                  Salvar plantão
                </Button>
              </form>
            </Card>

            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>
                Próximos plantões ({tabData.shifts?.length || 0})
              </h2>
              {tabData.shifts?.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Data</th>
                        <th>Horário</th>
                        <th>Observação</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tabData.shifts.map((s) => {
                        const isToday = s.duty_date === localIsoDate();
                        const dateLabel = formatDutyDate(s.duty_date);
                        return (
                          <tr key={s.id} style={isToday ? { background: 'var(--bg-surface)', fontWeight: 600 } : undefined}>
                            <td>
                              {dateLabel}{' '}
                              {isToday ? (
                                <Chip color="success" variant="soft" size="sm">
                                  Hoje
                                </Chip>
                              ) : null}
                            </td>
                            <td className="tabular-nums">
                              {String(s.starts_at).slice(0, 5)}–{String(s.ends_at).slice(0, 5)}
                            </td>
                            <td>{s.note || '—'}</td>
                            <td>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                aria-label={`Remover plantão de ${dateLabel}`}
                                onPress={() => handleDeleteDuty(s)}
                              >
                                Remover
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>Nenhum plantão cadastrado. Adicione o primeiro acima.</p>
              )}
            </Card>
          </>
        ) : null}

        {/* AUDIT */}
        {currentTab === 'audit' && tabData ? (
          <>
            <h1 className="display-heading" style={{ fontSize: '2rem', marginBottom: '1rem' }}>
              Auditoria, Webhooks &amp; Logs
            </h1>
            <Card className="admin-panel rounded-none shadow-none" ref={auditStreamRef}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                <h2 className="display-heading" style={{ fontSize: '1.3rem', margin: 0 }}>
                  Atividade recente
                </h2>
              </div>
              {auditStreamLines.length ? (
                <div
                  dangerouslySetInnerHTML={{
                    __html: renderReasoningStreamMarkup(auditStreamLines, { id: 'admin-audit-stream' }),
                  }}
                />
              ) : (
                <p>Nenhum evento recente registrado.</p>
              )}
            </Card>

            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>
                Auditoria de Alterações ({tabData.audit_logs.length})
              </h2>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Admin</th>
                    <th>Ação</th>
                    <th>Entidade</th>
                  </tr>
                </thead>
                <tbody>
                  {tabData.audit_logs.slice(0, 20).map((a, idx) => (
                    <tr key={idx}>
                      <td>{a.created_at}</td>
                      <td>{a.admin_email}</td>
                      <td>{a.action}</td>
                      <td>
                        {a.entity_type} #{a.entity_id}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <Card className="admin-panel rounded-none shadow-none">
              <h2 className="display-heading" style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>
                Webhooks Mercado Pago ({tabData.webhook_events.length})
              </h2>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Evento</th>
                    <th>Recurso</th>
                    <th>HMAC</th>
                    <th>Processado</th>
                  </tr>
                </thead>
                <tbody>
                  {tabData.webhook_events.slice(0, 20).map((w, idx) => (
                    <tr key={idx}>
                      <td>{w.event_id}</td>
                      <td>{w.resource_id}</td>
                      <td>{w.signature_valid ? 'Válida' : 'Inválida'}</td>
                      <td>{w.processed ? 'Sim' : 'Não'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </>
        ) : null}
      </main>
    </div>
  );
}
