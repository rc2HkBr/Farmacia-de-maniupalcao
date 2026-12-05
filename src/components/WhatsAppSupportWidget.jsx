import React, { useEffect, useMemo, useState } from 'react';
import { Card } from '@heroui/react';
import { navigate } from '../router.js';
import { brand, brandHelpers } from '../config/brand.js';

/** Evento para abrir o atendimento de qualquer lugar do site, já num assunto:
 *  window.dispatchEvent(new CustomEvent(OPEN_TRIAGE_EVENT, { detail: { topic: 'saude-mulher' } })) */
export const OPEN_TRIAGE_EVENT = 'whatsapp-triage:open';

export function openWhatsAppTriage(topic) {
  window.dispatchEvent(new CustomEvent(OPEN_TRIAGE_EVENT, { detail: { topic } }));
}

const SUPPORT_TOPICS = {
  receita: 'envio de receita',
  orcamento: 'acompanhamento de orçamento',
  farmaceutico: 'dúvida com a farmacêutica',
  entrega_unai: `entrega em ${brand.address.city}`,
  correios: 'envio para todo o Brasil',
  troca: 'troca ou avaria',
};

const TOPIC_LABELS = {
  ...SUPPORT_TOPICS,
  ...Object.fromEntries((brand.copy.triageTopics || []).map((topic) => [topic.id, topic.label])),
};

const IconWhatsApp = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.7 14.2c-.2.6-1.3 1.2-1.8 1.3-.5.1-1 .1-1.7-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3 0-1.4.7-2.1 1-2.4.2-.2.6-.3.8-.3h.6c.2 0 .4 0 .6.5.2.5.8 1.9.8 2 .1.2.1.4 0 .5-.1.2-.2.3-.4.5l-.4.5c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.2.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.2.7-.1.3.1 1.8.8 2.1 1 .3.2.5.2.6.4.1.2.1.8-.1 1.4Z" />
  </svg>
);

export function WhatsAppSupportWidget({ settings = {}, currentPath = '/' }) {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState('');

  useEffect(() => {
    const onOpen = (event) => {
      setTopic(event.detail?.topic || '');
      setOpen(true);
    };
    window.addEventListener(OPEN_TRIAGE_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_TRIAGE_EVENT, onOpen);
  }, []);

  const whatsappDigits = String(settings.whatsapp || brand.whatsapp).replace(/\D+/g, '');
  const message = useMemo(() => {
    const label = TOPIC_LABELS[topic];
    return label
      ? `Olá! Vim pelo site da ${brand.name} e quero falar sobre ${label}.`
      : `Olá! Vim pelo site da ${brand.name} e gostaria de atendimento.`;
  }, [topic]);

  const waHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(message)}`;

  return (
    <div
      id="whatsapp-triage-root"
      className={`whatsapp-triage-root ${currentPath.startsWith('/checkout') ? 'is-checkout' : ''}`}
    >
      {open ? (
        <Card id="whatsapp-support-panel" className="whatsapp-simple-panel">
          <div className="whatsapp-simple-panel__head">
            <div>
              <span className="whatsapp-simple-panel__eyebrow">Atendimento</span>
              <h2>Fale com a Vivi</h2>
            </div>
            <button
              type="button"
              className="whatsapp-simple-panel__close"
              aria-label="Fechar atendimento pelo WhatsApp"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>

          <p className="whatsapp-simple-panel__text">
            Resposta pelo WhatsApp em até 1 dia útil.
          </p>

          <a
            id="whatsapp-triage-send"
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="whatsapp-simple-panel__cta"
            onClick={() => setOpen(false)}
          >
            <IconWhatsApp />
            Abrir WhatsApp
          </a>

          <a
            href="/enviar-receita"
            className="whatsapp-simple-panel__secondary"
            onClick={(event) => {
              event.preventDefault();
              setOpen(false);
              navigate('/enviar-receita');
            }}
          >
            Enviar receita para orçamento
          </a>

          <a className="whatsapp-simple-panel__phone" href={`tel:+${whatsappDigits}`}>
            {brandHelpers.whatsappDisplay}
          </a>
        </Card>
      ) : null}

      <button
        type="button"
        id="whatsapp-support-fab"
        className="floating-circle-fab floating-whatsapp-fab"
        aria-expanded={open}
        aria-label="Atendimento via WhatsApp"
        title="Atendimento via WhatsApp"
        onClick={() => setOpen((value) => !value)}
      >
        <IconWhatsApp />
      </button>
    </div>
  );
}
