import React, { useState } from 'react';
import { navigate } from '../router.js';
import { brand } from '../config/brand.js';

// Atendimento pensado para clientes idosos: poucas opções, botões grandes e textos simples.
// Nada de formulário: o cliente toca em um botão e a conversa abre no WhatsApp.

const BIG_BUTTON = {
  display: 'block',
  width: '100%',
  minHeight: '56px',
  padding: '0.85rem 1rem',
  marginBottom: '0.7rem',
  fontSize: '1.1rem',
  fontWeight: 700,
  textAlign: 'center',
  borderRadius: '12px',
  cursor: 'pointer',
  textDecoration: 'none',
};

const OUTLINE_BUTTON = {
  ...BIG_BUTTON,
  border: '2px solid var(--accent)',
  background: 'transparent',
  color: 'var(--text-primary)',
};

const WHATSAPP_GREEN = {
  ...BIG_BUTTON,
  border: '2px solid var(--color-success)',
  background: 'var(--color-success)',
  color: '#FFFFFF',
};

export function WhatsAppSupportWidget({ settings = {} }) {
  const [open, setOpen] = useState(false);

  const whatsappDigits = String(settings.whatsapp || brand.whatsapp).replace(/\D+/g, '');
  const simpleText = encodeURIComponent(`Olá! Preciso de ajuda com a ${brand.name}.`);
  const pharmacistText = encodeURIComponent(`Olá! Quero falar com a farmacêutica da ${brand.name}.`);
  const waHref = `https://wa.me/${whatsappDigits}?text=${simpleText}`;
  const pharmacistHref = `https://wa.me/${whatsappDigits}?text=${pharmacistText}`;

  return (
    <div id="whatsapp-triage-root" className="whatsapp-triage-root">
      {open ? (
        <div
          id="whatsapp-support-panel"
          role="dialog"
          aria-label="Atendimento pelo WhatsApp"
          style={{
            width: 'min(380px, calc(100vw - 2rem))',
            maxHeight: '85vh',
            overflowY: 'auto',
            padding: '1.1rem',
            borderRadius: '16px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 12px 32px rgba(0,0,0,0.18)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
            <h2 className="display-heading" style={{ fontSize: '1.4rem', margin: 0 }}>
              Como podemos ajudar?
            </h2>
            <button
              type="button"
              aria-label="Fechar atendimento"
              onClick={() => setOpen(false)}
              style={{ fontSize: '1.6rem', lineHeight: 1, background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem 0.5rem' }}
            >
              ✕
            </button>
          </div>

          <button
            type="button"
            data-wa-topic="receita"
            onClick={() => {
              setOpen(false);
              navigate('/enviar-receita');
            }}
            style={OUTLINE_BUTTON}
          >
            Enviar minha receita
          </button>
          <button
            type="button"
            data-wa-topic="pedido"
            onClick={() => {
              setOpen(false);
              navigate('/rastrear');
            }}
            style={OUTLINE_BUTTON}
          >
            Acompanhar meu pedido
          </button>
          <a
            id="whatsapp-triage-pharmacist"
            href={pharmacistHref}
            target="_blank"
            rel="noopener noreferrer"
            style={OUTLINE_BUTTON}
          >
            Falar com a farmacêutica
          </a>

          <a
            id="whatsapp-triage-send"
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            style={WHATSAPP_GREEN}
          >
            Chamar no WhatsApp
          </a>

          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', margin: '0.6rem 0 0', textAlign: 'center' }}>
            Atendemos de segunda a sábado. Telefone: {brand.phone || `(${whatsappDigits.slice(2, 4)}) ${whatsappDigits.slice(4)}`}
          </p>
        </div>
      ) : null}

      <button
        type="button"
        id="whatsapp-support-fab"
        className="floating-circle-fab floating-whatsapp-fab"
        aria-expanded={open}
        aria-label="Atendimento via WhatsApp"
        title="Atendimento via WhatsApp"
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.7 14.2c-.2.6-1.3 1.2-1.8 1.3-.5.1-1 .1-1.7-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3 0-1.4.7-2.1 1-2.4.2-.2.6-.3.8-.3h.6c.2 0 .4 0 .6.5.2.5.8 1.9.8 2 .1.2.1.4 0 .5-.1.2-.2.3-.4.5l-.4.5c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.2.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.2.7-.1.3.1 1.8.8 2.1 1 .3.2.5.2.6.4.1.2.1.8-.1 1.4Z" />
        </svg>
      </button>
    </div>
  );
}
