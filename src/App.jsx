import React, { Suspense, addTransitionType, lazy, startTransition, useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { apiClient } from './api/client.js';
import { bindSpaLinks, navigate } from './router.js';
import { cartStore } from './store/cart.js';
import { applySeo } from './utils/seo.js';
import { StoreHeader } from './components/StoreHeader.jsx';
import { StoreFooter } from './components/StoreFooter.jsx';
import { CartDrawer } from './components/CartDrawer.jsx';
import { PageTransition } from './components/PageTransition.jsx';
import { WhatsAppSupportWidget } from './components/WhatsAppSupportWidget.jsx';
import { NumberPopIn } from './components/NumberPopIn.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { MatrixLoader } from './components/PageLoaders.jsx';
import { brand } from './config/brand.js';
import { BLOG_POSTS } from './data/viviContent.js';

// A home vem no pacote inicial; as outras páginas só carregam quando o cliente abre.
// Assim o visualizador 3D (Three.js) e o checkout não pesam no primeiro acesso.
const lazyPage = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })));
const CategoryPage = lazyPage(() => import('./pages/CategoryPage.jsx'), 'CategoryPage');
const ProductPage = lazyPage(() => import('./pages/ProductPage.jsx'), 'ProductPage');
const CheckoutPage = lazyPage(() => import('./pages/CheckoutPage.jsx'), 'CheckoutPage');
const TrackPage = lazyPage(() => import('./pages/TrackPage.jsx'), 'TrackPage');
const ReturnsPage = lazyPage(() => import('./pages/ReturnsPage.jsx'), 'ReturnsPage');
const LegalPage = lazyPage(() => import('./pages/LegalPage.jsx'), 'LegalPage');
const ProfilePage = lazyPage(() => import('./pages/ProfilePage.jsx'), 'ProfilePage');
const PrescriptionPage = lazyPage(() => import('./pages/PrescriptionPage.jsx'), 'PrescriptionPage');
const AboutPage = lazyPage(() => import('./pages/AboutPage.jsx'), 'AboutPage');
const ViviAboutPage = lazyPage(() => import('./pages/ViviAboutPage.jsx'), 'ViviAboutPage');
const ViviHomePage = lazyPage(() => import('./pages/ViviHomePage.jsx'), 'ViviHomePage');
const ViviTVPage = lazyPage(() => import('./pages/ViviTVPage.jsx'), 'ViviTVPage');
const ViviBlogPage = lazyPage(() => import('./pages/ViviBlogPage.jsx'), 'ViviBlogPage');
const DesignSystemPage = lazyPage(() => import('./pages/DesignSystemPage.jsx'), 'DesignSystemPage');

function PageFallback() {
  return (
    <section className="container" style={{ paddingBlock: '4rem', minHeight: '60vh' }}>
      <MatrixLoader label="Carregando…" />
    </section>
  );
}
import { applyPalette, applyTheme, getCurrentTheme, toggleTheme } from './utils/theme.js';

function readLocationState() {
  return {
    pathname: window.location.pathname,
    search: window.location.search,
    fullPath: `${window.location.pathname}${window.location.search}`,
  };
}

function MobileThemeFab() {
  const [theme, setTheme] = useState(() => getCurrentTheme());

  useEffect(() => {
    const onThemeChange = (event) => {
      setTheme(event.detail?.theme || getCurrentTheme());
    };
    window.addEventListener('store:themechange', onThemeChange);
    return () => window.removeEventListener('store:themechange', onThemeChange);
  }, []);

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className="theme-fab"
      aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      title={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      onClick={() => toggleTheme()}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {isDark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
          </>
        ) : (
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        )}
      </svg>
    </button>
  );
}

export function App() {
  const [loc, setLoc] = useState(readLocationState);
  const [settings, setSettings] = useState({});
  const [cartCount, setCartCount] = useState(() => cartStore.getTotalQuantity());
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    bindSpaLinks(document);
    const applyRoute = (transitionTypes = []) => {
      startTransition(() => {
        if (typeof addTransitionType === 'function') {
          for (const type of transitionTypes) {
            if (type) addTransitionType(type);
          }
        }
        setLoc(readLocationState());
      });
    };
    const onPopState = () => applyRoute(['nav-back']);
    const onRoute = (event) => {
      const types = Array.isArray(event?.detail?.transitionTypes)
        ? event.detail.transitionTypes
        : [];
      applyRoute(types);
    };
    const onCart = () => setCartCount(cartStore.getTotalQuantity());

    window.addEventListener('popstate', onPopState);
    window.addEventListener('store:routechange', onRoute);
    window.addEventListener('store:cartchange', onCart);

    apiClient
      .getHome((fresh) => setSettings(fresh.settings || {}))
      .then((res) => setSettings(res.settings || {}))
      .catch(() => {});

    apiClient
      .getProfile()
      .then((res) => {
        if (res.authenticated && res.profile) {
          const prefTheme = res.profile.preferred_theme;
          if (prefTheme === 'dark' || prefTheme === 'light') {
            applyTheme(prefTheme, { persist: true });
          }
          if (res.profile.preferred_palette) {
            applyPalette(res.profile.preferred_palette, { persist: true });
          }
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('store:routechange', onRoute);
      window.removeEventListener('store:cartchange', onCart);
    };
  }, []);

  const { pathname, fullPath } = loc;

  useEffect(() => {
    document.body.classList.toggle('is-product-page', pathname.startsWith('/produto/'));
    return () => document.body.classList.remove('is-product-page');
  }, [pathname]);

  useEffect(() => {
    if (pathname === '/' || pathname === '') {
      applySeo({ settings });
    } else if (pathname === '/catalogo') {
      applySeo({ title: `Catálogo de Fórmulas — ${brand.name}`, settings });
    } else if (pathname === '/enviar-receita') {
      applySeo({ title: `Enviar Receita para Orçamento — ${brand.name}`, settings });
    } else if (pathname === '/tv' && brand.slug === 'vivinaturalis') {
      applySeo({
        title: 'Vivi Naturalis TV — Farmácia de manipulação em Unaí',
        description:
          'Vídeos, bastidores e conteúdos da Vivi Naturalis: a farmácia de manipulação de Unaí-MG em vídeo.',
        settings,
      });
    } else if (pathname.startsWith('/blog') && brand.slug === 'vivinaturalis') {
      const slug = pathname.replace('/blog/', '').replace('/blog', '');
      const article = slug ? BLOG_POSTS.find((item) => item.slug === slug) : null;
      applySeo({
        title: article ? `${article.title} — ${brand.name}` : `Universo Naturalis — ${brand.name}`,
        description: article?.excerpt ||
          'Conteúdo editorial sobre manipulação, saúde, beleza e os bastidores da Vivi Naturalis.',
        settings,
      });
    } else if (pathname === '/sobre') {
      applySeo({
        title: `Sobre nós — ${brand.name}`,
        description: brand.copy.metaDescription,
        settings,
      });
    } else if (pathname === '/receita') {
      applySeo({ title: `Acompanhar Receita — ${brand.name}`, settings });
    } else if (pathname === '/perfil') {
      applySeo({ title: `Perfil & Tema do Site — ${brand.name}`, settings });
    } else if (pathname.startsWith('/categoria/')) {
      const slug = decodeURIComponent(pathname.replace('/categoria/', '').split('/')[0]);
      const slugLabel = slug.replace(/-/g, ' ');
      const prettySlug = slugLabel.charAt(0).toUpperCase() + slugLabel.slice(1);
      applySeo({ title: `${prettySlug} — ${brand.name}`, settings });
    } else if (pathname === '/checkout') {
      applySeo({ title: `Finalizar Compra — ${brand.name}`, settings });
    } else if (pathname === '/rastrear') {
      applySeo({ title: `Rastrear Pedido — ${brand.name}`, settings });
    } else if (pathname === '/trocas') {
      applySeo({ title: `Solicitar Troca ou Devolução — ${brand.name}`, settings });
    } else if (
      pathname === '/privacidade' ||
      pathname === '/termos' ||
      pathname === '/politica-de-trocas'
    ) {
      applySeo({ title: `Informações Legais — ${brand.name}`, settings });
    }
  }, [pathname, settings]);

  const handleProductLoaded = (p) => {
    applySeo({
      title: `${p.name} — ${brand.name}`,
      description: p.description,
      image: p.images?.[0]?.url_card,
      product: p,
      settings,
    });
  };

  let pageNode = null;
  if (pathname === '/' || pathname === '') {
    pageNode =
      brand.slug === 'vivinaturalis' ? (
        <ViviHomePage onOpenCart={() => setCartOpen(true)} />
      ) : (
        <HomePage onOpenCart={() => setCartOpen(true)} />
      );
  } else if (pathname === '/tv' && brand.slug === 'vivinaturalis') {
    pageNode = <ViviTVPage />;
  } else if (pathname === '/blog' && brand.slug === 'vivinaturalis') {
    pageNode = <ViviBlogPage />;
  } else if (pathname.startsWith('/blog/') && brand.slug === 'vivinaturalis') {
    const slug = decodeURIComponent(pathname.replace('/blog/', '').split('/')[0]);
    pageNode = <ViviBlogPage slug={slug} />;
  } else if (pathname === '/catalogo' || pathname === '/moletons') {
    pageNode = (
      <CategoryPage currentUrl={fullPath} settings={settings} onOpenCart={() => setCartOpen(true)} />
    );
  } else if (pathname === '/design-system') {
    pageNode = <DesignSystemPage />;
  } else if (pathname === '/perfil') {
    pageNode = <ProfilePage />;
  } else if (pathname === '/sobre') {
    pageNode = brand.slug === 'vivinaturalis' ? <ViviAboutPage /> : <AboutPage />;
  } else if (pathname === '/enviar-receita' || pathname === '/receita') {
    pageNode = <PrescriptionPage defaultView={pathname === '/receita' ? 'track' : 'submit'} />;
  } else if (pathname.startsWith('/categoria/')) {
    const slug = decodeURIComponent(pathname.replace('/categoria/', '').split('/')[0]);
    pageNode = (
      <CategoryPage
        categorySlug={slug}
        currentUrl={fullPath}
        settings={settings}
        onOpenCart={() => setCartOpen(true)}
      />
    );
  } else if (pathname.startsWith('/produto/')) {
    const slug = decodeURIComponent(pathname.replace('/produto/', '').split('/')[0]);
    pageNode = (
      <ProductPage
        slug={slug}
        settings={settings}
        onOpenCart={() => setCartOpen(true)}
        onProductLoaded={handleProductLoaded}
      />
    );
  } else if (pathname === '/checkout') {
    pageNode = <CheckoutPage settings={settings} />;
  } else if (pathname === '/rastrear') {
    pageNode = <TrackPage />;
  } else if (pathname === '/trocas') {
    pageNode = <ReturnsPage />;
  } else if (
    pathname === '/privacidade' ||
    pathname === '/termos' ||
    pathname === '/politica-de-trocas'
  ) {
    pageNode = <LegalPage pageType={pathname.slice(1)} settings={settings} />;
  } else {
    pageNode = (
      <section className="container" style={{ paddingBlock: '4rem' }}>
        <h1 className="display-heading" style={{ fontSize: '2rem' }}>
          Página não encontrada
        </h1>
        <p style={{ color: 'var(--text-secondary)', margin: '0.75rem 0 1.5rem' }}>
          O endereço acessado não existe ou foi movido.
        </p>
        <Button
          type="button"
          variant="primary"
          onPress={() => navigate('/', { transitionTypes: ['nav-back'] })}
        >
          Voltar para a vitrine
        </Button>
      </section>
    );
  }

  return (
    <div
      id="app-shell"
      className={
        pathname === '/checkout'
          ? 'is-checkout-page'
          : pathname.startsWith('/produto/')
            ? 'is-product-page'
            : undefined
      }
    >
      <StoreHeader
        currentPath={fullPath}
        cartCount={cartCount}
        settings={settings}
        onOpenCart={() => setCartOpen(true)}
      />
      <main id="app-main" tabIndex={-1}>
        <PageTransition pageKey={pathname}>
          <Suspense fallback={<PageFallback />}>{pageNode}</Suspense>
        </PageTransition>
      </main>
      <StoreFooter settings={settings} />
      <CartDrawer isOpen={cartOpen} onOpenChange={setCartOpen} settings={settings} />
      {pathname !== '/tv' ? (
      <button
        type="button"
        id="floating-cart-fab"
        className={`floating-circle-fab floating-cart-fab ${pathname.startsWith('/checkout') ? 'is-checkout' : ''}`}
        aria-label={`Abrir sacola (${cartCount} itens)`}
        title={`Sacola (${cartCount})`}
        onClick={() => setCartOpen(true)}
      >
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M6 8h12l1 12H5L6 8Z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        </svg>
        {cartCount > 0 ? (
          <span className="floating-cart-count" aria-hidden="true">
            <NumberPopIn value={cartCount > 99 ? '99+' : cartCount} />
          </span>
        ) : null}
      </button>
      ) : null}
      {pathname !== '/tv' ? (
        <WhatsAppSupportWidget settings={settings} currentPath={fullPath} />
      ) : null}
      {brand.slug === 'vivinaturalis' ? <MobileThemeFab /> : null}
      <nav className="mobile-bottom-nav" aria-label="Navegação rápida mobile">
        <button
          type="button"
          className={`mobile-bottom-item ${pathname === '/' ? 'is-active' : ''}`}
          aria-current={pathname === '/' ? 'page' : undefined}
          onClick={() => navigate('/')}
        >
          <span>Início</span>
        </button>
        <button
          type="button"
          className={`mobile-bottom-item ${pathname === '/catalogo' || pathname.startsWith('/categoria/') ? 'is-active' : ''}`}
          aria-current={pathname === '/catalogo' || pathname.startsWith('/categoria/') ? 'page' : undefined}
          onClick={() => navigate('/catalogo')}
        >
          <span>Catálogo</span>
        </button>
        <button
          type="button"
          className={`mobile-bottom-item ${pathname === '/enviar-receita' || pathname === '/receita' ? 'is-active' : ''}`}
          aria-current={pathname === '/enviar-receita' || pathname === '/receita' ? 'page' : undefined}
          onClick={() => navigate('/enviar-receita')}
        >
          <span>Receita</span>
        </button>
        <button
          type="button"
          className="mobile-bottom-item"
          aria-label={`Abrir sacola (${cartCount} itens)`}
          onClick={() => setCartOpen(true)}
        >
          <span>Sacola ({cartCount})</span>
        </button>
        <button
          type="button"
          className={`mobile-bottom-item ${pathname === '/perfil' ? 'is-active' : ''}`}
          aria-current={pathname === '/perfil' ? 'page' : undefined}
          onClick={() => navigate('/perfil')}
        >
          <span>Perfil</span>
        </button>
      </nav>
    </div>
  );
}
