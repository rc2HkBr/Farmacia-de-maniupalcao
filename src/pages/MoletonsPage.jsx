import React, { useEffect, useRef, useState } from 'react';
import { apiClient } from '../api/client.js';
import { cartStore } from '../store/cart.js';
import { formatBRL, showToast } from '../utils/format.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { CatalogPageSkeleton } from '../components/PageLoaders.jsx';
import { ThreeHoodieViewer } from '../components/ThreeHoodieViewer.jsx';
import '../styles/spin.css';

const OKTA_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261107_112151_ae5c9a8f-07da-4b83-8dd8-47c762a5dfc0.mp4';

const OKTA_EXAMPLE = {
  id: 'okta-9-puffer',
  mode: 'okta',
  label: 'OKTA/9 Puffer (Exemplo 360°)',
  brand: 'OKTA/9',
  crumb: 'HOME > SHOP > COATS & JACKETS',
  name: 'The contour lines metallic puffer',
  priceText: '€ 1.120',
  tagText: 'PRE-ORDER',
  sizes: ['XS/S', 'M/L', 'XL/2XL'],
  defaultSizeIdx: 1,
  sizeNote: 'Model is 172 cm & wears size M/L.',
  orderLabel: 'PRE-ORDER',
  hotspots: [
    { x: 0.47, y: 0.22, title: 'Two-way zip', text: 'Silver two-way zip with a sculpted pull, up to a tall stand collar.' },
    { x: 0.38, y: 0.285, title: 'Contour print', text: 'A topographic map printed edge to edge, so every panel shows a different ridge.' },
    { x: 0.63, y: 0.385, title: 'Hand-warmer pockets', text: 'Deep fleece-lined pockets set high for hands-in-pockets wear.' },
  ],
  accordion: [
    {
      key: 'Description',
      text: 'Oversized puffer jacket in a liquid-silver ripstop, printed all over with a topographic contour map. Stand collar, two-way zip and deep hand-warmer pockets. Boxy, cropped fit.',
    },
    {
      key: 'Materials',
      text: 'Shell: 100% recycled nylon with a metallic coating. Fill: 80/20 recycled down. Lining: 100% recycled polyester.',
    },
    {
      key: 'Size guide',
      text: 'XS/S: chest 124 cm. M/L: chest 132 cm. XL/2XL: chest 140 cm. Cut wide; take your usual size for the intended volume.',
    },
    {
      key: 'Packaging',
      text: 'Folded into a reusable drawstring sack and shipped in a recycled card box. No plastic.',
    },
    {
      key: 'Shipping & returns',
      text: 'Pre-orders ship in 4–6 weeks. Free returns within 30 days of delivery.',
    },
  ],
};

function normAng(a) {
  return ((a % 1) + 1) % 1;
}

export function MoletonsPage({ onOpenCart }) {
  const [moletons, setMoletons] = useState(null);
  const [selectedId, setSelectedId] = useState('moletom-canguru-gramatura-400g');
  const [activeStoreProduct, setActiveStoreProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('M');
  const [openAccIdx, setOpenAccIdx] = useState(0);
  const [saved, setSaved] = useState(false);
  const [addedAnim, setAddedAnim] = useState(false);
  const [degState, setDegState] = useState({ deg: 0, pct: 0, isFront: true });
  const [threeTargetAngle, setThreeTargetAngle] = useState(null);

  const viewportRef = useRef(null);
  const artRef = useRef(null);
  const stageRef = useRef(null);
  const cvRef = useRef(null);
  const vidRef = useRef(null);
  const sizesWrapRef = useRef(null);
  const hlRef = useRef(null);

  const spinRef = useRef({
    ang: 0,
    vel: 0,
    idle: 0,
    dragging: false,
    lastX: 0,
    lastT: 0,
    dragV: 0,
    tween: null,
    K: 1,
    frames: [],
    storeImgs: [],
  });

  // Load moletons catalog
  useEffect(() => {
    let active = true;
    apiClient
      .getProducts({ categoria: 'moletons' })
      .then((res) => {
        if (!active) return;
        const list = res.products || [];
        setMoletons(list);
        if (list.length > 0 && !list.some((p) => p.slug === selectedId)) {
          setSelectedId(list[0].slug);
        }
      })
      .catch(() => {
        if (active) setMoletons([]);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load full product details when a clothStore moletom is selected
  useEffect(() => {
    if (selectedId === OKTA_EXAMPLE.id) {
      setActiveStoreProduct(null);
      setSelectedSize('M/L');
      spinRef.current.storeImgs = [];
      return;
    }
    let active = true;
    apiClient
      .getProduct(selectedId)
      .then((prod) => {
        if (!active) return;
        setActiveStoreProduct(prod);
        const sizes = Array.from(new Set((prod.variants || []).map((v) => v.size)));
        setSelectedSize(sizes[1] || sizes[0] || 'M');
        const imgs = (prod.images || []).map((im) => im.url_full || im.url_card).filter(Boolean);
        spinRef.current.storeImgs = imgs.map((src) => {
          const im = new Image();
          im.src = src;
          return im;
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedId]);

  const activeConfig = (() => {
    if (selectedId === OKTA_EXAMPLE.id || !activeStoreProduct) {
      return OKTA_EXAMPLE;
    }
    const p = activeStoreProduct;
    const uniqueSizes = Array.from(new Set((p.variants || []).map((v) => v.size)));
    const hasUnai = (p.variants || []).some((v) => v.stock_mode === 'pronta_entrega_unai' && v.stock_qty > 0);
    const sizeSummary =
      (p.size_chart || [])
        .map((r) => `${r.tamanho || r.size}: ${Object.entries(r).filter(([k]) => k !== 'tamanho' && k !== 'size').map(([k, v]) => `${k} ${v}`).join(', ')}`)
        .join(' • ') || 'Modelagem urbana estruturada.';

    return {
      id: p.slug,
      mode: 'store',
      label: p.name,
      brand: 'clothStore',
      crumb: `HOME > MOLETONS > ${p.name.toUpperCase()}`,
      name: p.name,
      priceText: formatBRL(p.min_price_cents),
      tagText: hasUnai ? 'PRONTA ENTREGA UNAÍ' : 'SOB ENCOMENDA',
      sizes: uniqueSizes.length ? uniqueSizes : ['P', 'M', 'G', 'GG'],
      defaultSizeIdx: Math.min(1, Math.max(0, uniqueSizes.length - 1)),
      sizeNote: 'Modelagem street estruturada • Envio imediato em Unaí-MG.',
      orderLabel: 'ADICIONAR À SACOLA',
      hotspots: [
        { x: 0.47, y: 0.24, title: 'Acabamento', text: p.fabric_composition || 'Costura dupla reforçada.' },
        { x: 0.39, y: 0.34, title: 'Gramatura', text: p.description?.slice(0, 96) || 'Moletom pesado premium.' },
        { x: 0.61, y: 0.44, title: 'Entrega', text: hasUnai ? 'Motoboy em Unaí-MG ou Correios Brasil.' : 'Envio nacional via Correios.' },
      ],
      accordion: [
        { key: 'Descrição', text: p.description || 'Moletom exclusivo clothStore.' },
        { key: 'Materiais', text: p.fabric_composition || 'Algodão 400g peluciado.' },
        { key: 'Medidas', text: sizeSummary },
        { key: 'Embalagem', text: 'Embalagem reciclável clothStore com conferência manual.' },
        { key: 'Envio e trocas', text: 'Motoboy Unaí-MG no mesmo dia ou Correios. Troca grátis em 7 dias.' },
      ],
    };
  })();

  // Responsive artboard scaling
  useEffect(() => {
    const updateScale = () => {
      const vp = viewportRef.current;
      const art = artRef.current;
      if (!vp || !art) return;
      const w = vp.clientWidth;
      const K = Math.min(w / 1500, 0.72);
      const h = Math.round(1000 * K);
      vp.style.height = `${h}px`;
      spinRef.current.K = K;
      art.style.left = `${w / 2}px`;
      art.style.top = `${h / 2}px`;
      art.style.transform = `scale(${K}) translate(-750px, -500px)`;
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [moletons]);

  // Sliding size highlight
  useEffect(() => {
    const wrap = sizesWrapRef.current;
    const hl = hlRef.current;
    if (!wrap || !hl) return;
    const activeBtn = wrap.querySelector('.spin-sz-btn.is-active');
    if (activeBtn) {
      hl.style.left = `${activeBtn.offsetLeft}px`;
      hl.style.width = `${activeBtn.offsetWidth}px`;
    }
  }, [selectedSize, activeConfig.id]);

  // Animation loop for turntable
  useEffect(() => {
    let rafId = 0;
    let lastLoop = performance.now();

    const drawCover = (src) => {
      const cv = cvRef.current;
      if (!cv || !src) return;
      const ctx = cv.getContext('2d');
      const cw = cv.width;
      const ch = cv.height;
      const sw = src.width || src.videoWidth || cw;
      const sh = src.height || src.videoHeight || ch;
      if (!sw || !sh) return;
      const scale = Math.max(cw / sw, ch / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(src, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    };

    const tick = (now) => {
      const st = spinRef.current;
      const dt = Math.min(0.05, (now - lastLoop) / 1000);
      lastLoop = now;

      if (st.tween) {
        const p = Math.min(1, (now - st.tween.t0) / st.tween.dur);
        const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        st.ang = normAng(st.tween.start + st.tween.delta * eased);
        if (p >= 1) st.tween = null;
      } else if (!st.dragging) {
        st.idle += dt;
        const targetVel = st.idle > 3 ? 0.045 : 0;
        const rate = st.idle > 3 ? dt * 0.8 : dt * 2.2;
        st.vel += (targetVel - st.vel) * Math.min(1, rate);
        st.ang = normAng(st.ang + st.vel * dt);
      }

      if (selectedId === OKTA_EXAMPLE.id) {
        const vid = vidRef.current;
        if (vid && vid.readyState >= 2 && vid.duration) {
          if (!st.dragging && Math.abs(st.vel) > 0.001) {
            vid.currentTime = normAng(st.ang) * vid.duration;
          }
          drawCover(vid);
        }
      } else if (st.storeImgs.length > 0) {
        const idx = Math.floor(normAng(st.ang) * st.storeImgs.length) % st.storeImgs.length;
        const img = st.storeImgs[idx];
        if (img && img.complete && img.naturalWidth) {
          drawCover(img);
        }
      }

      const a = normAng(st.ang);
      const distFront = Math.min(a, 1 - a);
      const isFront = distFront <= 0.035 && !st.dragging && !st.tween && Math.abs(st.vel) < 0.02;
      setDegState({
        deg: Math.round(a * 360) % 360,
        pct: Number((a * 100).toFixed(1)),
        isFront,
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [selectedId]);

  const spinTo = (targetAng) => {
    if (selectedId !== OKTA_EXAMPLE.id) {
      setThreeTargetAngle(targetAng + Math.random() * 1e-6);
      return;
    }
    const st = spinRef.current;
    const start = normAng(st.ang);
    let delta = normAng(targetAng) - start;
    if (delta > 0.5) delta -= 1;
    if (delta < -0.5) delta += 1;
    st.vel = 0;
    st.idle = 0;
    st.tween = { start, delta, dur: 900 + Math.abs(delta) * 900, t0: performance.now() };
  };

  const handleOrderClick = () => {
    setAddedAnim(true);
    setTimeout(() => setAddedAnim(false), 1800);

    if (activeConfig.mode === 'store' && activeStoreProduct) {
      const variant =
        (activeStoreProduct.variants || []).find(
          (v) => v.size === selectedSize && v.status === 'disponivel' && v.stock_qty > 0
        ) ||
        (activeStoreProduct.variants || []).find((v) => v.size === selectedSize) ||
        activeStoreProduct.variants?.[0];
      if (variant) {
        cartStore.addItem({
          variant_id: variant.id,
          product_id: activeStoreProduct.id,
          category_id: activeStoreProduct.category_id,
          category_slug: activeStoreProduct.category_slug,
          slug: activeStoreProduct.slug,
          sku: variant.sku,
          name: activeStoreProduct.name,
          color_name: variant.color_name,
          color_hex: variant.color_hex,
          size: variant.size,
          stock_mode: variant.stock_mode,
          stock_qty: variant.stock_qty,
          price_cents: variant.price_cents,
          lead_time_min_days: variant.lead_time_min_days,
          lead_time_max_days: variant.lead_time_max_days,
          thumb_url: activeStoreProduct.images?.[0]?.url_thumb || '',
        });
        showToast(`${activeStoreProduct.name} (${variant.size}) adicionado à sacola!`, { variant: 'success' });
        onOpenCart?.();
      }
    } else {
      showToast('OKTA/9 Puffer adicionado à sacola de demonstração!', { variant: 'success' });
    }
  };

  if (!moletons) {
    return <CatalogPageSkeleton />;
  }

  const frontThumb = activeStoreProduct?.images?.[0]?.url_thumb || '/assets/products/moletom-canguru-gramatura-400g-frente-thumb.webp';
  const backThumb =
    activeStoreProduct?.images?.[Math.min(2, (activeStoreProduct?.images?.length || 1) - 1)]?.url_thumb ||
    '/assets/products/moletom-canguru-gramatura-400g-costas-thumb.webp';

  return (
    <div>
      <section className="spin-section" aria-label="Experiência 360° Moletons">
        <div className="container">
          <div className="spin-switcher">
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#555' }}>
                Coleção Moletons &amp; Sobreposições • 360° Interativo
              </span>
              <h1 className="display-heading" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', marginTop: '0.15rem' }}>
                Moletons 360° Spin
              </h1>
            </div>
            <div className="spin-switcher-tabs">
              {moletons.map((m) => (
                <button
                  key={m.slug}
                  type="button"
                  className={`spin-tab-pill ${selectedId === m.slug ? 'is-active' : ''}`}
                  onClick={() => setSelectedId(m.slug)}
                >
                  {m.name}
                </button>
              ))}
              <button
                type="button"
                className={`spin-tab-pill ${selectedId === OKTA_EXAMPLE.id ? 'is-active' : ''}`}
                onClick={() => setSelectedId(OKTA_EXAMPLE.id)}
              >
                {OKTA_EXAMPLE.label}
              </button>
              <a href="/spin.html" className="spin-tab-pill" style={{ display: 'inline-flex', alignItems: 'center' }}>
                Tela Cheia ↗
              </a>
            </div>
          </div>
        </div>

        <div className="spin-board-viewport" ref={viewportRef}>
          <div className={`spin-art ${degState.isFront ? 'front' : ''}`} ref={artRef}>
            <div className="spin-logo">{activeConfig.brand}</div>
            <div className="spin-crumb">{activeConfig.crumb}</div>

            <div
              className="spin-stage"
              ref={stageRef}
              onPointerDown={
                selectedId === OKTA_EXAMPLE.id
                  ? (e) => {
                      const st = spinRef.current;
                      st.dragging = true;
                      st.tween = null;
                      st.idle = 0;
                      st.vel = 0;
                      st.dragV = 0;
                      st.lastX = e.clientX;
                      st.lastT = performance.now();
                      stageRef.current?.classList.add('dragging');
                      stageRef.current?.setPointerCapture(e.pointerId);
                    }
                  : undefined
              }
              onPointerMove={
                selectedId === OKTA_EXAMPLE.id
                  ? (e) => {
                      const st = spinRef.current;
                      if (!st.dragging) return;
                      const now = performance.now();
                      const dx = e.clientX - st.lastX;
                      const dtMs = Math.max(8, now - st.lastT);
                      const dAng = -dx / st.K / 900;
                      st.ang = normAng(st.ang + dAng);
                      const instantV = (dAng / dtMs) * 1000;
                      st.dragV = instantV * 0.6 + st.dragV * 0.4;
                      st.lastX = e.clientX;
                      st.lastT = now;
                      st.idle = 0;
                    }
                  : undefined
              }
              onPointerUp={
                selectedId === OKTA_EXAMPLE.id
                  ? () => {
                      const st = spinRef.current;
                      if (!st.dragging) return;
                      st.dragging = false;
                      stageRef.current?.classList.remove('dragging');
                      st.vel = Math.max(-2.5, Math.min(2.5, st.dragV));
                      st.idle = 0;
                    }
                  : undefined
              }
            >
              {selectedId === OKTA_EXAMPLE.id ? (
                <>
                  <video
                    ref={vidRef}
                    className="spin-vid"
                    muted
                    playsInline
                    loop
                    autoPlay
                    preload="auto"
                    crossOrigin="anonymous"
                    src={OKTA_VIDEO_URL}
                  />
                  <canvas ref={cvRef} className="spin-cv" width={1080} height={1920} />
                </>
              ) : (
                <ThreeHoodieViewer
                  frontTextureUrl={activeStoreProduct?.images?.[0]?.url_full || activeStoreProduct?.images?.[0]?.url_card || ''}
                  colorHex={activeStoreProduct?.colors?.[0]?.hex || '#4F5D48'}
                  targetAngle={threeTargetAngle}
                  onAngleChange={(norm, isDragging) => {
                    const distFront = Math.min(norm, 1 - norm);
                    setDegState({
                      deg: Math.round(norm * 360) % 360,
                      pct: Number((norm * 100).toFixed(1)),
                      isFront: distFront <= 0.06 && !isDragging,
                    });
                  }}
                />
              )}
              <div className="spin-hotspots">
                {activeConfig.hotspots.map((h) => (
                  <div
                    key={h.title}
                    className="spin-hs-wrap"
                    style={{ left: `${h.x * 100}%`, top: `${h.y * 100}%` }}
                  >
                    <button type="button" className="spin-hs" aria-label={h.title}>
                      +
                    </button>
                    <div className={`spin-tip ${h.x > 0.5 ? 'is-right' : 'is-left'}`}>
                      <h4>{h.title}</h4>
                      <p>{h.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <svg className="spin-lines" viewBox="0 0 1500 1000" aria-hidden="true">
              <path d="M438 395H562L592 362H618" pathLength="1" />
              <path d="M1105 600H962L937 478H900" pathLength="1" />
            </svg>

            <section className="spin-info">
              <h2 className="spin-pname">{activeConfig.name}</h2>
              <div className="spin-price-row">
                <span>{activeConfig.priceText}</span>
                <span className="spin-ptag">{activeConfig.tagText}</span>
              </div>
              <div className="spin-acc">
                {activeConfig.accordion.map((row, idx) => {
                  const isOpen = openAccIdx === idx;
                  return (
                    <div key={row.key} className={`spin-acc-item ${isOpen ? 'is-open' : ''}`}>
                      <button
                        type="button"
                        className="spin-acc-btn"
                        aria-expanded={isOpen}
                        onClick={() => setOpenAccIdx(isOpen ? -1 : idx)}
                      >
                        <span>{row.key}</span>
                        <span>{isOpen ? '[−]' : '[+]'}</span>
                      </button>
                      <div className="spin-acc-panel">
                        <div className="spin-acc-inner">
                          <div className="spin-acc-body">{row.text}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="spin-buy">
              <div style={{ fontSize: '13px', letterSpacing: '0.05em', marginBottom: '10px' }}>SIZE</div>
              <div
                className="spin-sizes"
                ref={sizesWrapRef}
                style={{ gridTemplateColumns: `repeat(${Math.min(4, activeConfig.sizes.length)}, 1fr)` }}
              >
                <div className="spin-hl" ref={hlRef} />
                {activeConfig.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`spin-sz-btn ${selectedSize === sz ? 'is-active' : ''}`}
                    onClick={() => setSelectedSize(sz)}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <p style={{ marginTop: '10px', fontSize: '10.5px', color: '#7b7e84', textTransform: 'uppercase' }}>
                {activeConfig.sizeNote}
              </p>

              <div className="spin-act-row">
                <button
                  type="button"
                  className={`spin-save-btn ${saved ? 'is-saved' : ''}`}
                  onClick={() => setSaved((s) => !s)}
                >
                  {saved ? 'Saved' : 'SAVE'}
                </button>
                <button
                  type="button"
                  className={`spin-order-btn ${addedAnim ? 'is-added' : ''}`}
                  onClick={handleOrderClick}
                >
                  <span className="lbl-main">{activeConfig.orderLabel}</span>
                  <span className="lbl-alt">Added to bag</span>
                </button>
              </div>
            </section>

            <div className="spin-looks">
              <button
                type="button"
                className={`spin-look-btn ${degState.pct <= 25 || degState.pct >= 75 ? 'is-active' : ''}`}
                aria-label="Vista frontal"
                onClick={() => spinTo(0)}
              >
                <img src={frontThumb} alt="Frente" />
                <i className="spin-look-brk tl" /><i className="spin-look-brk tr" />
                <i className="spin-look-brk bl" /><i className="spin-look-brk br" />
              </button>
              <button
                type="button"
                className={`spin-look-btn ${degState.pct > 25 && degState.pct < 75 ? 'is-active' : ''}`}
                aria-label="Vista traseira"
                onClick={() => spinTo(0.5)}
              >
                <img src={backThumb} alt="Costas" />
                <i className="spin-look-brk tl" /><i className="spin-look-brk tr" />
                <i className="spin-look-brk bl" /><i className="spin-look-brk br" />
              </button>
            </div>

            <div className="spin-deg">
              <span>DRAG TO ROTATE</span>
              <div className="spin-deg-bar">
                <div className="spin-deg-dot" style={{ left: `${degState.pct}%` }} />
              </div>
              <span className="spin-deg-val">{String(degState.deg).padStart(3, '0')}°</span>
            </div>
          </div>
        </div>
      </section>

      <section className="container section-block">
        <div className="section-head">
          <div>
            <h2 className="display-heading">Todos os Moletons &amp; Sobreposições</h2>
            <p>Gramatura 400g e sarja utilitária com pronta entrega em Unaí-MG.</p>
          </div>
          <a href="/categoria/moletons" className="btn btn-outline">
            Ver filtros completos
          </a>
        </div>
        <div className="product-grid">
          {moletons.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onQuickAdd={(prod, variant) => {
                cartStore.addItem({
                  variant_id: variant.id,
                  product_id: prod.id,
                  category_id: prod.category_id,
                  category_slug: prod.category_slug,
                  slug: prod.slug,
                  sku: variant.sku,
                  name: prod.name,
                  color_name: variant.color_name,
                  color_hex: variant.color_hex,
                  size: variant.size,
                  stock_mode: variant.stock_mode,
                  stock_qty: variant.stock_qty,
                  price_cents: variant.price_cents,
                  lead_time_min_days: variant.lead_time_min_days,
                  lead_time_max_days: variant.lead_time_max_days,
                  thumb_url: prod.images?.[0]?.url_thumb || '',
                });
                showToast(`${prod.name} (${variant.size}) adicionado à sacola`, { variant: 'success' });
                onOpenCart?.();
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
