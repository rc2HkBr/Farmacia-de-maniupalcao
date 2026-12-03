const READ_CACHE_TTL_MS = 20_000;
const readCache = new Map();
const inflightRequests = new Map();

function clearReadCache() {
  readCache.clear();
}

async function request(url, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  if (method !== 'GET') {
    clearReadCache();
  }

  const cacheable = method === 'GET' && options.cacheable === true;
  const now = Date.now();
  if (cacheable) {
    const cached = readCache.get(url);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }
    if (inflightRequests.has(url)) {
      return inflightRequests.get(url);
    }
  }

  const fetchOpts = { ...options };
  delete fetchOpts.cacheable;

  const exec = (async () => {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        ...(fetchOpts.body ? { 'Content-Type': 'application/json' } : {}),
        ...(fetchOpts.headers || {}),
      },
      ...fetchOpts,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `Erro na requisição (${response.status})`);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    if (cacheable) {
      readCache.set(url, { data, expiresAt: Date.now() + READ_CACHE_TTL_MS });
    }
    return data;
  })();

  if (cacheable) {
    inflightRequests.set(url, exec);
    const removeInflight = () => inflightRequests.delete(url);
    exec.then(removeInflight, removeInflight);
  }

  return exec;
}

const HOME_STORAGE_KEY = 'store_home_v1';
const HOME_STORAGE_MAX_AGE_MS = 10 * 60 * 1000;

function readStoredHome() {
  try {
    const raw = window.localStorage.getItem(HOME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() - parsed.savedAt > HOME_STORAGE_MAX_AGE_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function storeHome(data) {
  try {
    window.localStorage.setItem(HOME_STORAGE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // armazenamento indisponível (aba anônima, cota cheia): segue sem cache local
  }
  return data;
}

export const apiClient = {
  /**
   * Vitrine da home. Se houver cópia guardada no navegador, ela aparece na hora e
   * `onUpdate(dadosNovos)` é chamado quando a versão atual chegar. Assim o aviso
   * de plantão (e preços/estoque) nunca fica atrasado na mesma visita.
   */
  getHome(onUpdate) {
    const fresh = request('/api/storefront/home', { cacheable: true }).then(storeHome);
    const stored = readStoredHome();
    if (stored) {
      fresh.then((data) => onUpdate?.(data)).catch(() => {});
      return Promise.resolve(stored);
    }
    return fresh;
  },
  getProducts(params = {}) {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        search.set(k, String(v));
      }
    }
    const qs = search.toString();
    return request(`/api/storefront/products${qs ? `?${qs}` : ''}`, { cacheable: true });
  },
  searchProducts(q) {
    return request(`/api/storefront/search?q=${encodeURIComponent(q)}`, { cacheable: true });
  },
  getProduct(slug) {
    return request(`/api/storefront/product?slug=${encodeURIComponent(slug)}`, { cacheable: true });
  },
  askProductQuestion(payload) {
    return request('/api/storefront/product', {
      method: 'POST',
      body: JSON.stringify({ action: 'ask_question', ...payload }),
    });
  },
  registerStockNotify(payload) {
    return request('/api/storefront/product', {
      method: 'POST',
      body: JSON.stringify({ action: 'stock_notify', ...payload }),
    });
  },
  validateCart(items) {
    return request('/api/storefront/product', {
      method: 'POST',
      body: JSON.stringify({ action: 'validate_cart', items }),
    });
  },
  quoteShipping(payload) {
    return request('/api/shipping/quote', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  validateCoupon(payload) {
    return request('/api/checkout/validate-coupon', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  createOrder(payload) {
    return request('/api/checkout/create-order', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getOrderStatus(orderNumber) {
    return request(`/api/checkout/order-status?pedido=${encodeURIComponent(orderNumber)}`);
  },
  trackOrder(pedido, verificacao) {
    return request(
      `/api/storefront/track?pedido=${encodeURIComponent(pedido)}&verificacao=${encodeURIComponent(verificacao)}`
    );
  },
  createReturnRequest(payload) {
    return request('/api/storefront/returns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  submitVerifiedReview(payload) {
    return request('/api/storefront/review', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  submitPrescription(payload) {
    return request('/api/storefront/prescription', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  trackPrescription(protocolo, contato = '', token = '') {
    const search = new URLSearchParams({ protocolo });
    if (contato) search.set('contato', contato);
    if (token) search.set('token', token);
    return request(`/api/storefront/prescription?${search.toString()}`);
  },
  submitLgpdRequest(payload) {
    return request('/api/storefront/lgpd', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getProfile() {
    return request('/api/storefront/profile');
  },
  getCustomerOrders() {
    return request('/api/storefront/orders');
  },
  registerProfile(payload) {
    return request('/api/storefront/profile', {
      method: 'POST',
      body: JSON.stringify({ action: 'register', ...payload }),
    });
  },
  loginProfile(payload) {
    return request('/api/storefront/profile', {
      method: 'POST',
      body: JSON.stringify({ action: 'login', ...payload }),
    });
  },
  logoutProfile() {
    return request('/api/storefront/profile', {
      method: 'POST',
      body: JSON.stringify({ action: 'logout' }),
    });
  },
  updateProfilePreferences(payload) {
    return request('/api/storefront/profile', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_preferences', ...payload }),
    });
  },
};
