import React, { useEffect, useRef, useState } from 'react';
import { NumberPopIn } from './NumberPopIn.jsx';
import { brand } from '../config/brand.js';
import { PackageViewer3D } from './vivi3d/PackageViewer3D.jsx';

const FORMS = [
  {
    id: 'capsula',
    label: 'Cápsula',
    name: 'Vitamina D3',
    unit: 'mg',
    value: 250,
    min: 50,
    max: 500,
    step: 50,
  },
  {
    id: 'creme',
    label: 'Creme',
    name: 'Ácido hialurônico',
    unit: '%',
    value: 5,
    min: 1,
    max: 10,
    step: 1,
  },
  {
    id: 'gel',
    label: 'Gel',
    name: 'Niacinamida',
    unit: '%',
    value: 2,
    min: 1,
    max: 10,
    step: 1,
  },
];

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
      <path d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
      <path d="M5 12h14" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.25 12.7 9.4 17.37 18.75 6.87" />
    </svg>
  );
}

function SoftText({ text, className = '', ariaLive = false }) {
  const currentRef = useRef(text);
  const [state, setState] = useState({ current: text, previous: '' });

  useEffect(() => {
    if (text === currentRef.current) return undefined;
    const previous = currentRef.current;
    currentRef.current = text;
    setState({ current: text, previous });
    const timer = setTimeout(() => {
      setState((value) => ({ ...value, previous: '' }));
    }, 260);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <span
      className={`t-text-soft ${className}${state.previous ? ' is-swapping' : ''}`.trim()}
      aria-live={ariaLive ? 'polite' : undefined}
    >
      {state.previous ? (
        <span className="t-text-soft-old" aria-hidden="true">
          {state.previous}
        </span>
      ) : null}
      <span className={state.previous ? 't-text-soft-new' : undefined}>{state.current}</span>
    </span>
  );
}

function SwapLabel({ text }) {
  const [display, setDisplay] = useState(text);
  const [exiting, setExiting] = useState(false);
  const [entering, setEntering] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    if (text === display) return undefined;
    setExiting(true);
    timer.current = setTimeout(() => {
      setDisplay(text);
      setExiting(false);
      setEntering(true);
      requestAnimationFrame(() => setEntering(false));
    }, 150);
    return () => clearTimeout(timer.current);
  }, [text, display]);

  return (
    <span
      className={`t-text-swap${exiting ? ' is-exit' : ''}${entering ? ' is-enter-start' : ''}`}
    >
      {display}
    </span>
  );
}

export function FormulaMagistral() {
  const [active, setActive] = useState(0);
  const [values, setValues] = useState(() => FORMS.map((form) => form.value));
  const [capsuleOpen, setCapsuleOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const tabRefs = useRef([]);
  const pillRef = useRef(null);
  const mounted = useRef(false);
  const addedTimer = useRef(null);

  const form = FORMS[active];
  const dose = values[active];

  useEffect(() => {
    const tab = tabRefs.current[active];
    const pill = pillRef.current;
    if (!tab || !pill) return undefined;

    const place = (animate) => {
      if (!animate) pill.style.transition = 'none';
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
      if (!animate) {
        void pill.offsetWidth;
        pill.style.transition = '';
      }
    };

    if (!mounted.current) {
      place(false);
      mounted.current = true;
    } else {
      place(true);
    }

    const onResize = () => place(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [active]);

  useEffect(() => () => clearTimeout(addedTimer.current), []);

  const changeForm = (index) => {
    if (index === active) return;
    setActive(index);
    setAdded(false);
    clearTimeout(addedTimer.current);
  };

  const stepDose = (direction) => {
    setValues((prev) => {
      const next = [...prev];
      const target = FORMS[active];
      next[active] = Math.max(
        target.min,
        Math.min(target.max, next[active] + direction * target.step)
      );
      return next;
    });
    setAdded(false);
    clearTimeout(addedTimer.current);
  };

  const handleAdd = () => {
    if (added) {
      setAdded(false);
      clearTimeout(addedTimer.current);
      return;
    }
    setAdded(true);
    clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setAdded(false), 2200);
  };

  return (
    <div className="formula-magistral" data-form={active}>
      <div className="fm-card" id="formula-card">
        <div className="fm-head">
          <h2 className="fm-title">Fórmula personalizada</h2>
          <p className="fm-meta">Manipulada sob prescrição</p>
        </div>

        <div className="t-tabs fm-tabs" role="tablist" aria-label="Forma farmacêutica">
          <span className="t-tabs-pill" ref={pillRef} aria-hidden="true" />
          {FORMS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className="t-tab"
              role="tab"
              aria-selected={active === index}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              onClick={() => changeForm(index)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          className={`fm-visual${capsuleOpen ? ' is-open' : ''}`}
          tabIndex={0}
          role="button"
          aria-label={`${form.label}, passe o mouse ou toque para abrir a embalagem`}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') setCapsuleOpen(true);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setCapsuleOpen(false);
          }}
          onClick={() => setCapsuleOpen((open) => !open)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              setCapsuleOpen((open) => !open);
            }
          }}
        >
          {brand.copy?.formula3d?.[form.id] ? (
            // creme/gel: embalagem 3D girável (brand.copy.formula3d)
            <PackageViewer3D
              className="fm-3d"
              config={brand.copy.formula3d[form.id]}
              open={capsuleOpen}
              fallback={
                brand.copy.formulaVisuals?.[form.id] || (
                  <div className="fm-caps" aria-hidden="true">
                    <span className="fm-half fm-h1" />
                    <span className="fm-half fm-h2" />
                    <span className="fm-powder" />
                  </div>
                )
              }
            />
          ) : brand.copy?.formulaVisuals?.[form.id] ? (
            // creme/gel: foto renderizada da embalagem (brand.copy.formulaVisuals)
            <img
              key={form.id}
              className="fm-jar"
              src={brand.copy.formulaVisuals[form.id]}
              alt=""
              aria-hidden="true"
              width="700"
              height="448"
              loading="lazy"
            />
          ) : (
            <div className="fm-caps" aria-hidden="true">
              <span className="fm-half fm-h1" />
              <span className="fm-half fm-h2" />
              <span className="fm-powder" />
            </div>
          )}
        </div>

        <div className="fm-row">
          <div className="fm-info">
            <span className="fm-name">
              <SoftText text={form.name} ariaLive />
            </span>
            <div className="fm-dose">
              <span className="fm-num">
                <NumberPopIn value={dose} />
              </span>
              <span className="fm-unit">
                <SoftText text={form.unit} ariaLive />
              </span>
            </div>
          </div>
          <div className="fm-stepper">
            <button
              type="button"
              className="fm-icon-btn"
              aria-label="Diminuir dose"
              disabled={dose <= form.min}
              onClick={() => stepDose(-1)}
            >
              <MinusIcon />
            </button>
            <button
              type="button"
              className="fm-icon-btn"
              aria-label="Aumentar dose"
              disabled={dose >= form.max}
              onClick={() => stepDose(1)}
            >
              <PlusIcon />
            </button>
          </div>
        </div>

        <button
          type="button"
          className="fm-cta"
          id="formula-add"
          aria-pressed={added}
          onClick={handleAdd}
        >
          <span className={`t-icon-swap${added ? ' is-on' : ''}`} data-state={added ? 'b' : 'a'}>
            <span className="t-icon" data-icon="a">
              <PlusIcon />
            </span>
            <span className="t-icon" data-icon="b">
              <CheckIcon />
            </span>
          </span>
          <SwapLabel text={added ? 'Na receita' : 'Adicionar'} />
        </button>
      </div>
    </div>
  );
}
