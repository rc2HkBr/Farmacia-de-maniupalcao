import React, { useMemo, useState } from 'react';
import { Button, Card, Chip } from '@heroui/react';
import { navigate } from '../router.js';
import { buildWhatsAppTriageMessage } from '../utils/format.js';
import { brand, brandHelpers } from '../config/brand.js';

const SUPPORT_TOPICS = [
  { id: 'receita', label: 'Enviar receita', hint: 'Foto ou PDF para orçamento', href: '/enviar-receita' },
  { id: 'orcamento', label: 'Acompanhar orçamento', hint: 'Status do protocolo RX', href: '/receita' },
  { id: 'farmaceutico', label: 'Dúvida com farmacêutico', hint: 'Posologia, ativos ou alergias' },
  { id: 'entrega_unai', label: `Entrega em ${brand.address.city}`, hint: `Motoboy ou ${brand.copy.pickupLabel ? brand.copy.pickupLabel.toLowerCase() : `retirada na ${brandHelpers.streetLine}`}` },
  { id: 'correios', label: 'Envio para todo o Brasil', hint: 'Prazos de manipulação + Correios' },
  { id: 'troca', label: 'Troca ou avaria', hint: 'Lacre violado, transporte ou fórmula' },
];

export function WhatsAppSupportWidget({ settings = {}, currentPath = '/' }) {
  const [open, setOpen] = useState(false);
  const [topicId, setTopicId] = useState('farmaceutico');
  const [customerName, setCustomerName] = useState('');
  const [location, setLocation] = useState('');
  const [productRef, setProductRef] = useState('');
  const [details, setDetails] = useState('');

  const whatsappDigits = String(settings.whatsapp || brand.whatsapp).replace(/\D+/g, '');
  const selectedTopic = SUPPORT_TOPICS.find((t) => t.id === topicId) || SUPPORT_TOPICS[0];

  const previewText = useMemo(
    () =>
      buildWhatsAppTriageMessage({
        topicLabel: selectedTopic.label,
        customerName,
        location,
        productRef,
        details,
        pagePath: currentPath,
      }),
    [selectedTopic.label, customerName, location, productRef, details, currentPath]
  );

  const waHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(previewText)}`;

  return (
    <div
      id="whatsapp-triage-root"
      className={`whatsapp-triage-root ${currentPath.startsWith('/checkout') ? 'is-checkout' : ''}`}
    >
      {open ? (
        <Card
          id="whatsapp-support-panel"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-xl"
          style={{
            width: 'min(360px, calc(100vw - 2rem))',
            maxHeight: '80vh',
            overflowY: 'auto',
            padding: '1rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <div>
              <Chip color="success" variant="soft" size="sm" className="font-semibold">
                Triagem {brand.name}
              </Chip>
              <h2 className="display-heading" style={{ fontSize: '1.2rem', marginTop: '0.25rem' }}>
                Atendimento Rápido
              </h2>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Fechar atendimento WhatsApp"
              onPress={() => setOpen(false)}
            >
              ✕
            </Button>
          </div>

          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.7rem' }}>
            Escolha o assunto para abrir o atendimento ou enviar um resumo para a nossa equipe:
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.85rem' }}>
            {SUPPORT_TOPICS.map((t) => (
              <button
                key={t.id}
                type="button"
                data-wa-topic={t.id}
                onClick={() => {
                  if (t.href) {
                    setOpen(false);
                    navigate(t.href);
                    return;
                  }
                  setTopicId(t.id);
                }}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.35rem 0.6rem',
                  border: topicId === t.id ? '1.5px solid var(--accent)' : '1px solid var(--border-subtle)',
                  background: topicId === t.id ? 'var(--bg-surface)' : 'transparent',
                  fontWeight: topicId === t.id ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gap: '0.55rem', marginBottom: '0.8rem' }}>
            <input
              type="text"
              className="field-control"
              placeholder="Seu nome (opcional)"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <input
              type="text"
              className="field-control"
              placeholder={`Cidade / Bairro (ex.: ${brand.address.city} - ${brand.address.district})`}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <input
              type="text"
              className="field-control"
              placeholder="Fórmula, protocolo RX ou nº do pedido"
              value={productRef}
              onChange={(e) => setProductRef(e.target.value)}
            />
            <textarea
              rows={2}
              className="field-control"
              style={{ height: 'auto', paddingBlock: '0.45rem' }}
              placeholder="Descreva rapidamente sua dúvida ou necessidade…"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>

          <div
            style={{
              fontSize: '0.72rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              padding: '0.55rem',
              marginBottom: '0.75rem',
              whiteSpace: 'pre-wrap',
              color: 'var(--text-secondary)',
            }}
          >
            {previewText}
          </div>

          <a
            id="whatsapp-triage-send"
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ width: '100%', textAlign: 'center', background: 'var(--color-success)', borderColor: 'var(--color-success)', color: '#FFFFFF' }}
          >
            <span className="t-shimmer t-shimmer-light" data-text="Iniciar conversa no WhatsApp ↗">
              Iniciar conversa no WhatsApp ↗
            </span>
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
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.7 14.2c-.2.6-1.3 1.2-1.8 1.3-.5.1-1 .1-1.7-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3 0-1.4.7-2.1 1-2.4.2-.2.6-.3.8-.3h.6c.2 0 .4 0 .6.5.2.5.8 1.9.8 2 .1.2.1.4 0 .5-.1.2-.2.3-.4.5l-.4.5c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.2.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.2.7-.1.3.1 1.8.8 2.1 1 .3.2.5.2.6.4.1.2.1.8-.1 1.4Z" />
        </svg>
      </button>
    </div>
  );
}
