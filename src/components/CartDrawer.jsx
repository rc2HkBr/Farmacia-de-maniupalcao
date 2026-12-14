import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '@heroui/react';
import { Shine } from '@animate-ui/react/primitives/effects/shine';
import { apiClient } from '../api/client.js';
import { navigate } from '../router.js';
import { cartStore } from '../store/cart.js';
import { formatBRL, showToast } from '../utils/format.js';
import { brand, brandHelpers } from '../config/brand.js';
import '../styles/cart-modal.css';

// Mesmas chaves do CheckoutPage: o que a pessoa preenche aqui já chega
// preenchido no pagamento online.
const DRAFT_KEY = 'store_checkout_draft_v1';
const REMEMBER_KEY = 'store_remember_customer_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

let cachedBumps = null;

async function fetchOrderBumps() {
  if (cachedBumps) return cachedBumps;
  try {
    const home = await apiClient.getHome();
    cachedBumps = home.sections?.orderBumps || [];
  } catch {
    cachedBumps = [];
  }
  return cachedBumps;
}

function loadRemembered() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(REMEMBER_KEY) || 'null');
    if (!parsed || (parsed._ts && Date.now() - parsed._ts > 30 * DAY_MS)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveRemembered(data, enabled) {
  try {
    if (!enabled) {
      window.localStorage.removeItem(REMEMBER_KEY);
      return;
    }
    const prev = loadRemembered() || {};
    window.localStorage.setItem(REMEMBER_KEY, JSON.stringify({ ...prev, ...data, _ts: Date.now() }));
  } catch {
    // armazenamento indisponível: segue sem lembrar
  }
}

function saveCheckoutDraft(data) {
  try {
    const prev = JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) || '{}') || {};
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...prev, ...data, _ts: Date.now() }));
  } catch {
    // ignore
  }
}

const formatPhone = (value) => {
  const d = String(value || '').replace(/\D+/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

export function calcLocalKitDiscount(items) {
  const byProduct = new Map();
  for (const item of items) {
    const isFormula =
      item.product_kind === 'formula' ||
      item.category_slug === 'protocolos' ||
      item.product_kind === 'dermocosmetico' ||
      item.product_kind === 'floral' ||
      item.product_kind === 'homeopatia';
    if (!isFormula) continue;
    const pid = Number(item.product_id || 0);
    const price = Number(item.price_cents || 0);
    if (!pid || price <= 0) continue;
    if (!byProduct.has(pid) || price < byProduct.get(pid)) byProduct.set(pid, price);
  }
  const prices = [...byProduct.values()].sort((a, b) => a - b);
  const sets = Math.floor(prices.length / 3);
  if (sets <= 0) return 0;
  let discount = 0;
  for (let s = 0; s < sets; s++) {
    const sum3 = prices[s * 3] + prices[s * 3 + 1] + prices[s * 3 + 2];
    discount += Math.round(sum3 * 0.1);
  }
  return discount;
}

const STEPS = ['Você', 'Entrega', 'Pagamento'];

const Ico = {
  close: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  ),
  arrow: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  ),
  back: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5m6 6-6-6 6-6" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 5 6v6c0 4 3 7.5 7 9 4-1.5 7-5 7-9V6z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  bag: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="7" width="16" height="14" rx="3" />
      <path d="M8 10V6a4 4 0 0 1 8 0v4" />
    </svg>
  ),
  chevron: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  store: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6" />
    </svg>
  ),
  moto: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="6" cy="17" r="3" />
      <circle cx="18" cy="17" r="3" />
      <path d="M9 17h6l-3-7H8m4 0h3l3 7M15 6h3" />
    </svg>
  ),
  box: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10" />
    </svg>
  ),
  card: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M3 10h18M7 15h4" />
    </svg>
  ),
  whats: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
    </svg>
  ),
};

function Choice({ name, value, checked, onChange, icon, title, text, aside }) {
  return (
    <label className={`ck-choice${checked ? ' is-selected' : ''}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} />
      <span className="ck-choice__icon">{icon}</span>
      <span className="ck-choice__body">
        <strong>{title}</strong>
        {text ? <small>{text}</small> : null}
      </span>
      {aside ? <span className="ck-choice__aside">{aside}</span> : null}
    </label>
  );
}

export function CartDrawer({ isOpen, onOpenChange, settings = {} }) {
  const remembered = useMemo(() => (typeof window === 'undefined' ? null : loadRemembered()), []);
  const [items, setItems] = useState(() => cartStore.getItems());
  const [bumps, setBumps] = useState([]);
  const [issues, setIssues] = useState([]);
  // 0 = revisar sacola; 1..3 = Você, Entrega, Pagamento
  const [step, setStep] = useState(0);
  const [showItems, setShowItems] = useState(false);
  const [name, setName] = useState(remembered?.name || '');
  const [phone, setPhone] = useState(formatPhone(remembered?.phone || ''));
  const [rememberMe, setRememberMe] = useState(Boolean(remembered));
  const [delivery, setDelivery] = useState('unai_retirada');
  const [street, setStreet] = useState(remembered?.street || '');
  const [number, setNumber] = useState(remembered?.number || '');
  const [neighborhood, setNeighborhood] = useState(remembered?.neighborhood || 'Centro');
  const [quote, setQuote] = useState(null);
  const [payment, setPayment] = useState('whatsapp');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const refresh = () => setItems(cartStore.getItems());
    window.addEventListener('store:cartchange', refresh);
    return () => window.removeEventListener('store:cartchange', refresh);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setShowItems(false);
    setSubmitError('');
    setErrors({});
    setItems(cartStore.getItems());
    fetchOrderBumps().then(setBumps);
    cartStore
      .syncWithServer()
      .then((res) => {
        setItems(cartStore.getItems());
        setIssues(res.issues || []);
      })
      .catch(() => setIssues([]));
  }, [isOpen]);

  // Cotação local (motoboy por bairro e retirada), feita com o CEP da cidade.
  const localCep = String(brand.address.cep || '').replace(/\D+/g, '');
  useEffect(() => {
    if (!isOpen || step !== 2 || !items.length || localCep.length !== 8) return;
    let alive = true;
    apiClient
      .quoteShipping({
        cep: localCep,
        neighborhood,
        items: items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
      })
      .then((q) => alive && setQuote(q))
      .catch(() => alive && setQuote(null));
    return () => {
      alive = false;
    };
  }, [isOpen, step, neighborhood, items, localCep]);

  const rawSubtotalCents = items.reduce(
    (sum, item) => sum + Number(item.price_cents || 0) * Number(item.quantity || 1),
    0
  );
  const kitDiscountCents = calcLocalKitDiscount(items);
  const subtotalAfterKit = Math.max(0, rawSubtotalCents - kitDiscountCents);
  const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const maxManipulationDays = items.reduce((max, i) => Math.max(max, Number(i.manipulation_days || 0)), 0);

  const motoboy = quote?.options?.find((o) => o.code === 'unai_motoboy');
  const neighborhoods = quote?.neighborhoods || [];
  const deliveryFee = delivery === 'unai_motoboy' ? Number(motoboy?.price_cents ?? 0) : 0;
  const totalCents = subtotalAfterKit + (step >= 2 ? deliveryFee : 0);

  const freeThreshold = Number(settings.free_shipping_unai_cents || 19900);
  const missingForFree = Math.max(0, freeThreshold - subtotalAfterKit);

  const itemProdIds = new Set(items.map((i) => Number(i.product_id)));
  const bumpProduct = bumps.find(
    (b) => !itemProdIds.has(Number(b.id)) && b.variants?.some((v) => v.status === 'disponivel' && v.stock_qty > 0)
  );
  const bumpVariant = bumpProduct?.variants?.find((v) => v.status === 'disponivel' && v.stock_qty > 0);

  const whatsappDigits = String(settings.whatsapp || brand.whatsapp).replace(/\D+/g, '');
  const close = () => onOpenChange?.(false);

  const handleAddBump = () => {
    if (!bumpProduct || !bumpVariant) return;
    cartStore.addItem({
      variant_id: bumpVariant.id,
      product_id: bumpProduct.id,
      category_id: bumpProduct.category_id,
      category_slug: bumpProduct.category_slug,
      slug: bumpProduct.slug,
      sku: bumpVariant.sku,
      name: bumpProduct.name,
      color_name: bumpVariant.color_name,
      color_hex: bumpVariant.color_hex,
      size: bumpVariant.size,
      stock_mode: bumpVariant.stock_mode,
      stock_qty: bumpVariant.stock_qty,
      price_cents: bumpVariant.price_cents,
      lead_time_min_days: bumpVariant.lead_time_min_days,
      lead_time_max_days: bumpVariant.lead_time_max_days,
      thumb_url: bumpProduct.images?.[0]?.url_thumb || '',
    });
    showToast(`${bumpProduct.name} (${bumpVariant.size}) adicionado à sacola`, { variant: 'success' });
  };

  const validateStep = (s) => {
    const next = {};
    if (s === 1) {
      if (name.trim().length < 2) next.name = 'Informe seu nome.';
      if (phone.replace(/\D+/g, '').length < 10) next.phone = 'Informe o WhatsApp com DDD.';
    }
    if (s === 2 && delivery === 'unai_motoboy') {
      if (street.trim().length < 3) next.street = 'Informe a rua.';
      if (!number.trim()) next.number = 'Informe o número.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const persistCustomer = () => {
    const data = {
      name: name.trim(),
      phone: phone.replace(/\D+/g, ''),
      ...(delivery === 'unai_motoboy' ? { street: street.trim(), number: number.trim(), neighborhood } : {}),
    };
    saveRemembered(data, rememberMe);
    return data;
  };

  const goOnlineCheckout = () => {
    const data = persistCustomer();
    const local = delivery !== 'outra_cidade';
    saveCheckoutDraft({
      name: data.name,
      phone: data.phone,
      ...(local ? { cep: localCep, shipping_method: delivery, city: brand.address.city, state: brand.address.uf } : {}),
      ...(delivery === 'unai_motoboy' ? { street: data.street, number: data.number, neighborhood } : {}),
    });
    if (local) cartStore.saveCep(localCep);
    close();
    navigate('/checkout', { transitionTypes: ['push', 'nav-forward'] });
  };

  const sendWhatsAppOrder = async () => {
    setSubmitError('');
    setSubmitting(true);
    try {
      const data = persistCustomer();
      const randHex = Array.from(
        window.crypto?.getRandomValues?.(new Uint8Array(4)) || [16, 32, 48, 64],
        (b) => b.toString(16).padStart(2, '0')
      )
        .join('')
        .toUpperCase();

      const res = await apiClient.createOrder({
        order_number: `CS-${randHex}`,
        items: items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
        customer: {
          name: data.name,
          phone: data.phone,
        },
        shipping: {
          cep: brand.address.cep,
          street: delivery === 'unai_retirada' ? 'Retirada na Loja' : data.street,
          number: delivery === 'unai_retirada' ? 'S/N' : data.number,
          neighborhood: delivery === 'unai_retirada' ? brand.address.district : neighborhood,
          method: delivery,
        },
        payment: { method: 'whatsapp_arrange' },
      });

      const order = res.order;
      const msg = [
        `*Pedido ${order.order_number}* — ${brand.name}`,
        '',
        `*Cliente:* ${data.name}`,
        `*WhatsApp:* ${phone}`,
        '',
        '*Itens:*',
        ...(order.items || items).map(
          (i) =>
            `• ${i.quantity}x ${i.product_name || i.name} (${i.size}) — ${formatBRL(
              i.total_cents || i.price_cents * i.quantity
            )}`
        ),
        '',
        `*Total:* ${formatBRL(order.total_cents || totalCents)}`,
        `*Entrega:* ${
          delivery === 'unai_retirada'
            ? `Retirada na loja (${brandHelpers.streetLine}, ${brand.address.district})`
            : `Motoboy ${brand.address.city} — ${data.street}, ${data.number}, ${neighborhood}`
        }`,
        '*Pagamento:* Combinar com a farmácia (Pix, cartão ou dinheiro)',
      ].join('\n');

      cartStore.clear();
      close();
      showToast(`Pedido ${order.order_number} registrado!`, { variant: 'success' });
      window.open(`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setSubmitError(err.message || 'Não foi possível registrar o pedido. Tente de novo.');
    } finally {
      setSubmitting(false);
    }
  };

  const next = () => {
    if (step === 0) return setStep(1);
    if (!validateStep(step)) return undefined;
    if (step === 2 && delivery === 'outra_cidade') setPayment('online');
    if (step < 3) return setStep(step + 1);
    return payment === 'online' || delivery === 'outra_cidade' ? goOnlineCheckout() : sendWhatsAppOrder();
  };

  const ctaLabel =
    step === 0
      ? 'Finalizar pedido'
      : step === 1
      ? 'Continuar para entrega'
      : step === 2
      ? 'Continuar para pagamento'
      : payment === 'online' || delivery === 'outra_cidade'
      ? 'Ir para o pagamento'
      : submitting
      ? 'Registrando pedido…'
      : 'Enviar pedido no WhatsApp';

  const footNote =
    step === 0
      ? 'Entrega e pagamento na próxima etapa'
      : step === 1
      ? 'Sem cadastro: só para falarmos com você'
      : delivery === 'unai_motoboy'
      ? motoboy
        ? motoboy.free_applied
          ? `Entrega grátis no bairro ${motoboy.neighborhood}`
          : `Inclui entrega de ${formatBRL(motoboy.price_cents)} (${motoboy.neighborhood})`
        : 'Taxa de entrega calculada pelo bairro'
      : delivery === 'unai_retirada'
      ? 'Retirada na loja, sem taxa'
      : 'Frete calculado no pagamento';

  const itemsList = (
    <div className="ck-items">
      {items.map((item) => (
        <article key={item.variant_id} className="ck-item">
          <img src={item.thumb_url} alt="" width="64" height="80" loading="lazy" decoding="async" />
          <div className="ck-item__info">
            <a href={`/produto/${encodeURIComponent(item.slug)}`} onClick={close} className="ck-item__name">
              {item.name}
            </a>
            <span className="ck-item__meta">
              {item.size}
              {item.color_name ? ` · ${item.color_name}` : ''}
            </span>
            <div className="ck-qty" role="group" aria-label={`Quantidade de ${item.name}`}>
              <button
                type="button"
                className="qty-dec"
                aria-label={`Diminuir quantidade de ${item.name}`}
                onClick={() => cartStore.updateQuantity(item.variant_id, item.quantity - 1)}
              >
                −
              </button>
              <span className="tabular-nums">{item.quantity}</span>
              <button
                type="button"
                className="qty-inc"
                aria-label={`Aumentar quantidade de ${item.name}`}
                onClick={() => cartStore.updateQuantity(item.variant_id, item.quantity + 1)}
              >
                +
              </button>
            </div>
          </div>
          <div className="ck-item__side">
            <strong className="tabular-nums">{formatBRL(item.price_cents * item.quantity)}</strong>
            <button
              type="button"
              className="ck-link remove-item"
              aria-label={`Remover ${item.name}`}
              onClick={() => cartStore.removeItem(item.variant_id)}
            >
              Remover
            </button>
          </div>
        </article>
      ))}
    </div>
  );

  return (
    // Aberto por estado: o Backdrop controla a janela (o <Modal> raiz exige um botão-gatilho interno).
    <Modal.Backdrop className="ck-backdrop" isOpen={isOpen} onOpenChange={onOpenChange}>
        <Modal.Container placement="center" size="lg" className="ck-container">
          <Modal.Dialog className="ck" aria-label="Sacola de compras">
            <header className="ck-head">
              <div className="ck-head__text">
                <p className="ck-kicker">{step === 0 ? 'Sua sacola' : `Etapa ${step} de 3`}</p>
                <Modal.Heading className="ck-title">
                  {step === 0 ? (items.length ? 'Revise seus itens' : 'Sua sacola está vazia') : step === 1 ? 'Seus dados' : step === 2 ? 'Como receber' : 'Pagamento'}
                </Modal.Heading>
              </div>
              <button type="button" className="ck-close" aria-label="Fechar sacola" onClick={close}>
                {Ico.close}
              </button>
            </header>

            {step > 0 ? (
              <ol className="ck-steps" aria-label="Etapas do pedido">
                {STEPS.map((label, i) => {
                  const n = i + 1;
                  return (
                    <li
                      key={label}
                      className={n === step ? 'is-current' : n < step ? 'is-done' : undefined}
                      aria-current={n === step ? 'step' : undefined}
                    >
                      <span className="ck-steps__n">{n < step ? '✓' : n}</span>
                      {label}
                    </li>
                  );
                })}
              </ol>
            ) : null}

            <div className="ck-body">
              {step === 0 ? (
                items.length === 0 ? (
                  <div className="ck-empty">
                    <span className="ck-empty__icon">{Ico.bag}</span>
                    <p>Escolha suas fórmulas no catálogo ou envie sua receita para orçamento.</p>
                    <div className="ck-empty__actions">
                      <button
                        type="button"
                        className="ck-cta"
                        onClick={() => {
                          close();
                          navigate('/catalogo');
                        }}
                      >
                        Ver produtos {Ico.arrow}
                      </button>
                      <button
                        type="button"
                        className="ck-ghost"
                        onClick={() => {
                          close();
                          navigate('/enviar-receita');
                        }}
                      >
                        Enviar receita
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {issues.length > 0 ? (
                      <p className="ck-alert" role="status">
                        <strong>Ajustamos sua sacola:</strong> {issues.join(' • ')}
                      </p>
                    ) : null}
                    {itemsList}
                    {bumpProduct && bumpVariant ? (
                      <div className="ck-bump">
                        <img src={bumpProduct.images?.[0]?.url_thumb || ''} alt="" width="44" height="56" loading="lazy" />
                        <div>
                          <span className="ck-bump__kicker">Combina com seu pedido</span>
                          <strong>{bumpProduct.name}</strong>
                          <small>{formatBRL(bumpVariant.price_cents)}</small>
                        </div>
                        <button type="button" id="add-order-bump-btn" className="ck-ghost ck-ghost--sm" onClick={handleAddBump}>
                          + Adicionar
                        </button>
                      </div>
                    ) : null}
                  </>
                )
              ) : (
                <>
                  <button
                    type="button"
                    className={`ck-summary${showItems ? ' is-open' : ''}`}
                    aria-expanded={showItems}
                    onClick={() => setShowItems((v) => !v)}
                  >
                    <span className="ck-summary__icon">{Ico.bag}</span>
                    <span>
                      <strong>
                        {totalQty} {totalQty === 1 ? 'item' : 'itens'}
                      </strong>{' '}
                      · {showItems ? 'ocultar' : 'ver itens'}
                    </span>
                    <strong className="tabular-nums ck-summary__total">{formatBRL(subtotalAfterKit)}</strong>
                    <span className="ck-summary__chev">{Ico.chevron}</span>
                  </button>
                  {showItems ? itemsList : null}

                  {step === 1 ? (
                    <div className="ck-form">
                      <p className="ck-help">Usamos estes dados só para falar com você sobre este pedido.</p>
                      <label className="ck-field">
                        <span>Nome completo</span>
                        <input
                          type="text"
                          autoComplete="name"
                          placeholder="Ex.: Maria Souza"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          aria-invalid={errors.name ? 'true' : undefined}
                        />
                        {errors.name ? <em className="ck-error">{errors.name}</em> : null}
                      </label>
                      <label className="ck-field">
                        <span>WhatsApp com DDD</span>
                        <input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel-national"
                          placeholder="(38) 99999-9999"
                          value={phone}
                          onChange={(e) => setPhone(formatPhone(e.target.value))}
                          aria-invalid={errors.phone ? 'true' : undefined}
                        />
                        {errors.phone ? <em className="ck-error">{errors.phone}</em> : null}
                      </label>
                      <label className="ck-check">
                        <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                        Lembrar meus dados neste aparelho (30 dias)
                      </label>
                    </div>
                  ) : null}

                  {step === 2 ? (
                    <div className="ck-form">
                      <div className="ck-choices" role="radiogroup" aria-label="Forma de entrega">
                        <Choice
                          name="ck-delivery"
                          value="unai_retirada"
                          checked={delivery === 'unai_retirada'}
                          onChange={setDelivery}
                          icon={Ico.store}
                          title="Retirar na farmácia"
                          text={`${brandHelpers.streetLine}, ${brand.address.district}`}
                          aside="Grátis"
                        />
                        <Choice
                          name="ck-delivery"
                          value="unai_motoboy"
                          checked={delivery === 'unai_motoboy'}
                          onChange={setDelivery}
                          icon={Ico.moto}
                          title={`Entrega em ${brand.address.city}`}
                          text="Motoboy até a sua casa"
                          aside={
                            motoboy
                              ? motoboy.free_applied
                                ? 'Grátis'
                                : formatBRL(motoboy.price_cents)
                              : 'Por bairro'
                          }
                        />
                        <Choice
                          name="ck-delivery"
                          value="outra_cidade"
                          checked={delivery === 'outra_cidade'}
                          onChange={setDelivery}
                          icon={Ico.box}
                          title="Outra cidade"
                          text="Frete pelo CEP na etapa de pagamento"
                        />
                      </div>

                      {delivery === 'unai_motoboy' ? (
                        <div className="ck-grid">
                          <label className="ck-field ck-field--wide">
                            <span>Bairro</span>
                            {neighborhoods.length ? (
                              <select value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)}>
                                {neighborhoods.map((n) => (
                                  <option key={n.id || n.name} value={n.name}>
                                    {n.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                value={neighborhood}
                                onChange={(e) => setNeighborhood(e.target.value)}
                                placeholder="Ex.: Centro"
                              />
                            )}
                          </label>
                          <label className="ck-field">
                            <span>Rua</span>
                            <input
                              type="text"
                              autoComplete="address-line1"
                              value={street}
                              onChange={(e) => setStreet(e.target.value)}
                              aria-invalid={errors.street ? 'true' : undefined}
                            />
                            {errors.street ? <em className="ck-error">{errors.street}</em> : null}
                          </label>
                          <label className="ck-field ck-field--short">
                            <span>Número</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={number}
                              onChange={(e) => setNumber(e.target.value)}
                              aria-invalid={errors.number ? 'true' : undefined}
                            />
                            {errors.number ? <em className="ck-error">{errors.number}</em> : null}
                          </label>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {step === 3 ? (
                    <div className="ck-form">
                      <div className="ck-choices" role="radiogroup" aria-label="Forma de pagamento">
                        {delivery !== 'outra_cidade' ? (
                          <Choice
                            name="ck-payment"
                            value="whatsapp"
                            checked={payment === 'whatsapp'}
                            onChange={setPayment}
                            icon={Ico.whats}
                            title="Combinar pelo WhatsApp"
                            text={
                              delivery === 'unai_retirada'
                                ? 'Pix, cartão ou dinheiro na retirada'
                                : 'Pix, cartão ou dinheiro na entrega'
                            }
                          />
                        ) : null}
                        <Choice
                          name="ck-payment"
                          value="online"
                          checked={payment === 'online' || delivery === 'outra_cidade'}
                          onChange={setPayment}
                          icon={Ico.card}
                          title="Pagar agora pelo site"
                          text="Pix ou cartão, com Mercado Pago"
                        />
                      </div>
                      {submitError ? (
                        <p className="ck-alert ck-alert--error" role="alert">
                          {submitError}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </>
              )}
            </div>

            {items.length > 0 ? (
              <footer className="ck-foot">
                <div className="ck-foot__row">
                  <div className="ck-total">
                    <span>{step >= 2 ? 'Total' : 'Subtotal'}</span>
                    <strong className="tabular-nums">{formatBRL(totalCents)}</strong>
                    <small>
                      {kitDiscountCents > 0 ? `Inclui desconto de ${formatBRL(kitDiscountCents)} no protocolo · ` : ''}
                      {footNote}
                    </small>
                  </div>
                  <Shine asChild enableOnHover loop loopDelay={1600} color="#FFFFFF" opacity={0.22}>
                    <button
                      type="button"
                      id={step === 0 ? 'go-checkout-btn' : 'ck-next-btn'}
                      className="ck-cta"
                      disabled={submitting}
                      onClick={next}
                    >
                      {step === 3 && payment === 'whatsapp' && delivery !== 'outra_cidade' ? Ico.whats : null}
                      {ctaLabel}
                      {step < 3 ? Ico.arrow : null}
                    </button>
                  </Shine>
                </div>
                <div className="ck-foot__meta">
                  {step > 0 ? (
                    <button type="button" className="ck-link ck-back" onClick={() => setStep(step - 1)}>
                      {Ico.back} Voltar
                    </button>
                  ) : null}
                  <p className="ck-trust">
                    {Ico.shield}
                    {step === 0
                      ? missingForFree > 0
                        ? `Faltam ${formatBRL(missingForFree)} para entrega grátis em ${brand.address.city}`
                        : `Entrega grátis em ${brand.address.city} liberada`
                      : 'Sem cadastro · pedido em 3 passos'}
                  </p>
                </div>
                {step === 0 && maxManipulationDays > 0 ? (
                  <p className="ck-note">Fórmulas manipuladas são preparadas após a confirmação do pedido.</p>
                ) : null}
              </footer>
            ) : null}
          </Modal.Dialog>
        </Modal.Container>
    </Modal.Backdrop>
  );
}
