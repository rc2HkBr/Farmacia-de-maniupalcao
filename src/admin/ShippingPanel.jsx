import React, { useMemo, useState } from 'react';
import { Button, Card } from '@heroui/react';
import { AdminPageHero } from './AdminPageHero.jsx';
import { brand, brandHelpers } from '../config/brand.js';

/** Centavos (ou número) para "R$ 150,00". Vazio ou inválido vira R$ 0,00. */
function reais(cents) {
  const n = Number(cents);
  return (Number.isFinite(n) ? n / 100 : 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function Section({ title, sub, children, id }) {
  return (
    <Card className="admin-panel rounded-none shadow-none sh-section" id={id}>
      <header className="sh-section-head">
        <h2>{title}</h2>
        {sub ? <p>{sub}</p> : null}
      </header>
      {children}
    </Card>
  );
}

/** Campo com rótulo acima, dica e, para valores em centavos, a conversão em reais logo abaixo. */
function MoneyField({ label, name, defaultValue, hint, wide = false }) {
  const [value, setValue] = useState(String(defaultValue));
  return (
    <div className={`sh-field${wide ? ' sh-field--wide' : ''}`}>
      <label className="sh-label" htmlFor={`f-${name}`}>{label}</label>
      <input
        id={`f-${name}`}
        name={name}
        type="number"
        inputMode="numeric"
        min="0"
        className="admin-input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <span className="sh-hint">
        {hint} <strong>= {reais(value)}</strong>
      </span>
    </div>
  );
}

function TextField({ label, name, defaultValue, hint, wide = false }) {
  return (
    <div className={`sh-field${wide ? ' sh-field--wide' : ''}`}>
      <label className="sh-label" htmlFor={`f-${name}`}>{label}</label>
      <input id={`f-${name}`} name={name} className="admin-input" defaultValue={defaultValue} />
      {hint ? <span className="sh-hint">{hint}</span> : null}
    </div>
  );
}

/** Linha de bairro: no computador é uma linha de tabela; no celular vira cartão (data-label mostra o nome do campo). */
function NeighborhoodRow({ nb, onSave }) {
  const [fee, setFee] = useState(String(nb.fee_cents));
  return (
    <tr>
      <td className="sh-strong" data-label="Bairro">{nb.name}</td>
      <td data-label="Zona">{nb.zone}</td>
      <td data-label="Taxa motoboy">
        <div className="sh-fee-cell">
          <input
            id={`nb-fee-${nb.id}`}
            type="number"
            inputMode="numeric"
            min="0"
            className="admin-input sh-fee"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            aria-label={`Taxa do bairro ${nb.name} em centavos`}
          />
          <span className="sh-fee-preview">{reais(fee)}</span>
        </div>
      </td>
      <td className="sh-action">
        <Button type="button" variant="outline" size="sm" onPress={() => onSave(nb.id, fee)}>
          Salvar
        </Button>
      </td>
    </tr>
  );
}

/**
 * Logística & Frete: resumo dos valores, configurações da loja e taxa de motoboy por bairro.
 * Os nomes dos campos e os ids são os mesmos de antes, então o salvamento não muda.
 */
export function ShippingPanel({ settings, neighborhoods, onSaveSettings, onSaveNeighborhood }) {
  const city = brandHelpers.cityUfDash;
  const freeUnai = settings.free_shipping_unai_cents || 19900;
  const freeNational = settings.free_shipping_national_cents || 39900;
  const pixPct = Number(settings.pix_discount_bps || 0) / 100;

  const fees = useMemo(() => neighborhoods.map((n) => Number(n.fee_cents || 0)), [neighborhoods]);
  const minFee = fees.length ? Math.min(...fees) : 0;
  const maxFee = fees.length ? Math.max(...fees) : 0;

  return (
    <div className="sh-panel">
      <AdminPageHero kicker="Entrega" title={`Logística ${city} & Frete`} id="hero-shipping" />

      <section className="sh-summary" aria-label="Resumo dos valores de frete">
        <div className="sh-tile">
          <span>Frete grátis em {brand.address.city}</span>
          <strong>{reais(freeUnai)}</strong>
          <small>compras a partir deste valor</small>
        </div>
        <div className="sh-tile">
          <span>Frete grátis para o Brasil</span>
          <strong>{reais(freeNational)}</strong>
          <small>compras a partir deste valor</small>
        </div>
        <div className="sh-tile">
          <span>Desconto no Pix</span>
          <strong>{pixPct}%</strong>
          <small>{pixPct ? 'aplicado no pagamento' : 'sem desconto'}</small>
        </div>
        <div className="sh-tile">
          <span>Taxa motoboy por bairro</span>
          <strong>
            {fees.length ? `${reais(minFee)} a ${reais(maxFee)}` : '—'}
          </strong>
          <small>{neighborhoods.length} bairro(s) cadastrado(s)</small>
        </div>
      </section>

      <form id="adm-store-settings" onSubmit={onSaveSettings} className="sh-form">
        <Section title="Valores de frete e Pix" sub="Dinheiro é digitado em centavos: 15000 = R$ 150,00. A conversão aparece embaixo de cada campo." id="sec-valores">
          <div className="sh-grid sh-grid--3">
            <MoneyField
              label={`Frete grátis em ${brand.address.city}`}
              name="free_shipping_unai_cents"
              defaultValue={Number(freeUnai)}
              hint="A partir de"
            />
            <MoneyField
              label="Frete grátis para o Brasil"
              name="free_shipping_national_cents"
              defaultValue={Number(freeNational)}
              hint="A partir de"
            />
            <div className="sh-field">
              <label className="sh-label" htmlFor="f-pix_discount_bps">Desconto no Pix</label>
              <input
                id="f-pix_discount_bps"
                name="pix_discount_bps"
                type="number"
                inputMode="numeric"
                min="0"
                max="10000"
                className="admin-input"
                defaultValue={Number(settings.pix_discount_bps || 0)}
              />
              <span className="sh-hint">Digite 500 para 5%. Digite 0 para não dar desconto.</span>
            </div>
          </div>
        </Section>

        <Section title="Site e atendimento" sub="O que o cliente lê na vitrine, no topo da página e no rodapé." id="sec-site">
          <div className="sh-grid">
            <TextField
              label="Faixa superior do site"
              name="announcement_text"
              defaultValue={settings.announcement_text || ''}
              hint="Texto do aviso no topo de todas as páginas."
              wide
            />
            <TextField label="Horário de atendimento" name="support_hours" defaultValue={settings.support_hours || brand.hours.full} />
            <div className="sh-field">
              <label className="sh-label" htmlFor="f-quote_validity_days">Validade do orçamento (dias)</label>
              <input
                id="f-quote_validity_days"
                name="quote_validity_days"
                type="number"
                inputMode="numeric"
                min="1"
                className="admin-input"
                defaultValue={Number(settings.quote_validity_days || 7)}
              />
              <span className="sh-hint">Depois desse prazo o orçamento vence.</span>
            </div>
            <TextField label="Telefone principal" name="phone_primary" defaultValue={settings.phone_primary || brand.phones[0]} />
            <TextField label="Telefone secundário" name="phone_secondary" defaultValue={settings.phone_secondary || brand.phones[1]} />
            <TextField
              label="Aviso ANVISA (rodapé)"
              name="anvisa_notice"
              defaultValue={settings.anvisa_notice || ''}
              hint="Texto obrigatório, mostrado na vitrine."
              wide
            />
          </div>
        </Section>

        <Section title="Responsável técnico" sub="Aparece nos documentos e no rodapé. Exigido pela ANVISA (RDC 67/2007)." id="sec-rt">
          <div className="sh-grid">
            <TextField label="Nome completo" name="pharmacist_name" defaultValue={settings.pharmacist_name || brand.pharmacist.name} />
            <TextField label="CRF-MG" name="pharmacist_crf" defaultValue={settings.pharmacist_crf || brand.pharmacist.crf} />
          </div>
        </Section>

        <Section title="Retirada na loja" id="sec-retirada">
          <label className="sh-check">
            <input type="checkbox" name="local_pickup_enabled" defaultChecked={Boolean(settings.local_pickup_enabled)} />
            <span>
              Permitir retirada na {brand.name} ({brand.address.street}, {brand.address.number} — {brand.address.district}, {city})
            </span>
          </label>
        </Section>

        <div className="sh-save">
          <Button type="submit" variant="primary" className="rounded-sm font-semibold">
            Salvar configurações
          </Button>
        </div>
      </form>

      <Section
        id="sec-bairros"
        title={`Taxa de entrega por bairro de ${city}`}
        sub="Taxa cobrada pelo motoboy em cada bairro. Altere o valor e clique em Salvar na linha."
      >
        <div className="sh-table-wrap">
          <table className="sh-table">
            <thead>
              <tr>
                <th>Bairro</th>
                <th>Zona</th>
                <th>Taxa motoboy</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {neighborhoods.map((nb) => (
                <NeighborhoodRow key={nb.id} nb={nb} onSave={onSaveNeighborhood} />
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
