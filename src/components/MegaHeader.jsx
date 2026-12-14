import React, { useEffect, useRef, useState } from 'react';
import { apiClient } from '../api/client.js';
import { navigate } from '../router.js';
import { formatBRL } from '../utils/format.js';
import { ThemeToggleButton } from './ThemeToggleButton.jsx';
import { brand, brandHelpers } from '../config/brand.js';
import { formatTime, resolveDutyNow, withDevDutyPreview } from '../utils/duty.js';
import { storeOpenStatus } from '../utils/storeHours.js';
import { DepartmentIcon } from './MegaIcons.jsx';
import { STORE_AREAS, storeAreaHref } from '../config/storeAreas.js';

/**
 * Cabeçalho "mega loja": faixa de serviço, busca grande sempre visível,
 * atalhos (receita, WhatsApp, conta, sacola) e barra de departamentos.
 * Usado quando brand.layout === 'megastore'.
 */

const Icon = {
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  ),
  bag: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 8h12l1 12H5L6 8Z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  ),
  user: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  ),
  rx: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M14 3v5h5M9 12h6M9 16h4" />
    </svg>
  ),
  whats: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  ),
  phone: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    </svg>
  ),
};

// As quatro áreas da farmácia, decididas com a Colatto. Departamentos ficam só no menu;
// receita e WhatsApp já estão no topo.
const QUICK_LINKS = STORE_AREAS.map((a) => ({ href: storeAreaHref(a.id), label: a.label }));

export function MegaHeader({ currentPath = '/', cartCount = 0, settings = {}, onOpenCart }) {
  const currentUrl = typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : currentPath;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [deptOpen, setDeptOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState({ open: false, items: [], term: '' });
  const [, setTick] = useState(0);
  const searchBoxRef = useRef(null);
  const deptRef = useRef(null);

  // Atualiza a cada minuto: plantão e "aberto agora" mudam sem recarregar.
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .getHome((fresh) => active && setCategories(fresh.categories || []))
      .then((res) => active && setCategories(res.categories || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setDeptOpen(false);
    setSuggestions((s) => ({ ...s, open: false }));
  }, [currentPath]);

  useEffect(() => {
    if (!deptOpen && !suggestions.open) return undefined;
    const onDown = (e) => {
      if (deptRef.current && !deptRef.current.contains(e.target)) setDeptOpen(false);
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSuggestions((s) => ({ ...s, open: false }));
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDeptOpen(false);
        setSuggestions((s) => ({ ...s, open: false }));
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [deptOpen, suggestions.open]);

  useEffect(() => {
    const term = searchTerm.trim();
    if (term.length < 2) {
      setSuggestions({ open: false, items: [], term: '' });
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.searchProducts(term);
        if (!cancelled) setSuggestions({ open: true, items: (res.items || []).slice(0, 6), term });
      } catch {
        if (!cancelled) setSuggestions({ open: false, items: [], term });
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const term = searchTerm.trim();
    setSuggestions((s) => ({ ...s, open: false }));
    navigate(term ? `/catalogo?q=${encodeURIComponent(term)}` : '/catalogo');
  };

  const duty = resolveDutyNow(withDevDutyPreview(settings?.duty));
  const open = storeOpenStatus(brand.hours?.schema);
  const whatsHref = brandHelpers.whatsappLink(
    duty.state === 'active'
      ? `Olá! Vi no site que a ${brand.name} está de plantão. Quero fazer um pedido.`
      : `Olá! Vim pelo site da ${brand.name} e quero fazer um pedido.`,
  );

  let topLeft;
  if (duty.state === 'active') {
    topLeft = (
      <a href="/plantao" className="mega-top__duty is-on">
        <span className="mega-dot" aria-hidden="true" />
        {duty.fullDay ? 'De plantão 24 horas hoje' : `De plantão agora até ${formatTime(duty.shift.ends_at)}`}
      </a>
    );
  } else if (duty.state === 'later') {
    topLeft = (
      <a href="/plantao" className="mega-top__duty">
        Plantão hoje a partir das {formatTime(duty.shift.starts_at)}
      </a>
    );
  } else {
    topLeft = (
      <span className={`mega-top__status ${open.isOpen ? 'is-open' : ''}`}>
        <span className="mega-dot" aria-hidden="true" />
        {open.label}
      </span>
    );
  }

  return (
    <>
      <div className={`mega-top ${duty.state === 'active' ? 'mega-top--duty' : ''}`}>
        <div className="container mega-top__inner">
          {topLeft}
          <p className="mega-top__promo">
            <strong>10% OFF</strong> na primeira compra com o cupom <strong>{brand.copy.welcomeCoupon}</strong>
          </p>
          <div className="mega-top__links">
            <a href={`tel:+55${brand.phones[0].replace(/\D+/g, '')}`}>
              {Icon.phone}
              {brand.phones[0]}
            </a>
            <a href="/rastrear">Rastrear pedido</a>
            <a href="/trocas">Ajuda</a>
          </div>
        </div>
      </div>

      <header id="header-slot" className="mega-header">
        <div className="container mega-header__main">
          <button
            type="button"
            className="mega-icon-btn mega-header__burger"
            aria-label={mobileNavOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileNavOpen}
            aria-controls="mega-mobile-nav"
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            {mobileNavOpen ? Icon.close : Icon.menu}
          </button>

          <a href="/" className="mega-logo" aria-label={`${brand.name} — página inicial`}>
            <img src="/brand/logo.svg" alt="" width="44" height="42" />
            <span className="mega-logo__text">
              <small>Farmácia</small>
              <strong>{brand.shortName}</strong>
            </span>
          </a>

          <form className="mega-search" role="search" onSubmit={handleSearchSubmit} ref={searchBoxRef}>
            <label htmlFor="mega-search-input" className="sr-only">
              Buscar produtos
            </label>
            <input
              id="mega-search-input"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => suggestions.items.length && setSuggestions((s) => ({ ...s, open: true }))}
              placeholder="O que você procura? Vitamina D, sérum, melatonina…"
              autoComplete="off"
            />
            <button type="submit" className="mega-search__btn" aria-label="Buscar">
              {Icon.search}
            </button>
            {suggestions.open ? (
              <div className="mega-search__drop" role="listbox">
                {suggestions.items.length === 0 ? (
                  <p className="mega-search__empty">
                    Nada encontrado para “{suggestions.term}”.{' '}
                    <a href={brandHelpers.whatsappLink(`Olá! Vocês têm ${suggestions.term}?`)} target="_blank" rel="noopener noreferrer">
                      Pergunte no WhatsApp
                    </a>
                  </p>
                ) : (
                  suggestions.items.map((item) => (
                    <a key={item.id} className="mega-search__item" href={`/produto/${encodeURIComponent(item.slug)}`}>
                      <img src={item.thumb_url} alt="" width="44" height="44" loading="lazy" />
                      <span>
                        <strong>{item.name}</strong>
                        <small>{item.category_name}</small>
                      </span>
                      <b className="tabular-nums">{formatBRL(item.min_price_cents)}</b>
                    </a>
                  ))
                )}
              </div>
            ) : null}
          </form>

          <nav className="mega-actions" aria-label="Atalhos">
            <a href="/enviar-receita" className="mega-action mega-action--rx" aria-label="Enviar receita">
              {Icon.rx}
              <span>
                <small>Tem receita?</small>
                <strong>Enviar receita</strong>
              </span>
            </a>
            <a href={whatsHref} target="_blank" rel="noopener noreferrer" className="mega-action mega-action--whats" aria-label="Pedir pelo WhatsApp">
              {Icon.whats}
              <span>
                <small>Peça pelo</small>
                <strong>WhatsApp</strong>
              </span>
            </a>
            <a href="/perfil" className="mega-action mega-action--account" aria-label="Minha conta">
              {Icon.user}
              <span>
                <small>Olá, entre</small>
                <strong>Minha conta</strong>
              </span>
            </a>
            <ThemeToggleButton id="theme-toggle-header" variant="header" />
            <button type="button" id="open-cart-btn" className="mega-cart" aria-label={`Abrir sacola (${cartCount} itens)`} onClick={() => onOpenCart?.()}>
              {Icon.bag}
              <span className="mega-cart__count tabular-nums" data-empty={cartCount === 0 ? 'true' : 'false'} id="header-cart-badge">
                {cartCount}
              </span>
            </button>
          </nav>
        </div>

        <div className="mega-dept">
          <div className="container mega-dept__inner">
            <div className="mega-dept__all" ref={deptRef}>
              <button
                type="button"
                className="mega-dept__trigger"
                aria-expanded={deptOpen}
                aria-controls="mega-dept-menu"
                onClick={() => setDeptOpen((v) => !v)}
              >
                {deptOpen ? Icon.close : Icon.menu}
                Todos os departamentos
                <svg className="mega-dept__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              {deptOpen ? (
                <div id="mega-dept-menu" className="mega-dept__menu">
                  <div className="mega-dept__menu-list">
                    <p className="mega-dept__menu-title">Departamentos</p>
                    <div className="mega-dept__menu-grid">
                      {categories.map((cat) => (
                        <a
                          key={cat.slug}
                          href={`/categoria/${encodeURIComponent(cat.slug)}`}
                          aria-current={currentPath === `/categoria/${cat.slug}` ? 'page' : undefined}
                        >
                          <span className="mega-dept__menu-ico"><DepartmentIcon slug={cat.slug} /></span>
                          {cat.name}
                        </a>
                      ))}
                    </div>
                    <a href="/catalogo" className="mega-dept__menu-all">
                      Ver todos os produtos →
                    </a>
                  </div>
                  <a href="/enviar-receita" className="mega-dept__menu-promo">
                    <span className="mega-dept__menu-promo-ico">{Icon.rx}</span>
                    <strong>Manipule sua receita</strong>
                    <span>Envie a foto ou o PDF e receba o orçamento pelo WhatsApp.</span>
                    <em>Enviar receita →</em>
                  </a>
                </div>
              ) : null}
            </div>
            <nav className="mega-dept__links" aria-label="Atalhos da loja">
              {QUICK_LINKS.map((l) => (
                <a key={l.href} href={l.href} aria-current={currentUrl === l.href ? 'page' : undefined}>
                  {l.label}
                </a>
              ))}
              <a href="/plantao" className={`mega-dept__duty ${duty.state === 'active' ? 'is-on' : ''}`} aria-current={currentPath === '/plantao' ? 'page' : undefined}>
                <span className="mega-dept__duty-dot" aria-hidden="true" />
                {duty.state === 'active' ? 'De plantão agora' : 'Plantão'}
              </a>
            </nav>
            <p className="mega-dept__note">
              {Icon.pin}
              Entrega e retirada em {brand.address.city}
            </p>
          </div>
        </div>

        {mobileNavOpen ? (
          <nav id="mega-mobile-nav" className="mega-mobile-nav" aria-label="Menu principal">
            <a href={whatsHref} target="_blank" rel="noopener noreferrer" className="mega-mobile-nav__whats">
              {Icon.whats} Pedir pelo WhatsApp
            </a>
            <a href="/enviar-receita" className="mega-mobile-nav__rx">
              {Icon.rx} Enviar receita para orçamento
            </a>
            <p className="mega-mobile-nav__title">A farmácia</p>
            {QUICK_LINKS.map((l) => (
              <a key={l.href} href={l.href}>{l.label}</a>
            ))}
            <p className="mega-mobile-nav__title">Departamentos</p>
            {categories.map((cat) => (
              <a key={cat.slug} href={`/categoria/${encodeURIComponent(cat.slug)}`}>
                <DepartmentIcon slug={cat.slug} />
                {cat.name}
              </a>
            ))}
            <a href="/catalogo">Todos os produtos</a>
            <p className="mega-mobile-nav__title">Atendimento</p>
            <a href="/plantao">Plantão</a>
            <a href="/rastrear">Rastrear pedido</a>
            <a href="/sobre">A farmácia</a>
            <a href="/trocas">Trocas e devoluções</a>
            <a href="/perfil">Minha conta</a>
            <p className="mega-mobile-nav__addr">
              {Icon.pin} {brandHelpers.streetLine}, {brand.address.district} · {brand.address.city}-{brand.address.uf}
            </p>
          </nav>
        ) : null}
      </header>
    </>
  );
}
