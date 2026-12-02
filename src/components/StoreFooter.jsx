import React from 'react';

export function StoreFooter({ settings = {} }) {
  const storeName = settings.store_name || 'Pharma Flora';
  const legalName = settings.legal_name || 'Pharma Flora Unaí Ltda';
  const cnpj = settings.cnpj || '04.612.448/0001-17';
  const address = settings.address || 'Rua Djalma Torres, 436 — Centro, Unaí - MG, CEP 38610-036';
  const email = settings.email || 'pharmaflora.unai@hotmail.com';
  const whatsappRaw = String(settings.whatsapp || '5538998139401').replace(/\D+/g, '');
  const instagram = settings.instagram || '@pharmafloraunai';
  const hours = settings.support_hours || 'Segunda a sexta, 07h30 às 18h30 · Sábado, 07h30 às 12h';
  const phonePrimary = settings.phone_primary || '(38) 3676-5970';
  const phoneSecondary = settings.phone_secondary || '(38) 3676-5970';
  const pharmacist = settings.pharmacist_name || 'Farmacêutica Responsável';
  const crf = settings.pharmacist_crf === 'CRF-MG 00000' ? '' : settings.pharmacist_crf;
  const anvisaNotice =
    settings.anvisa_notice ||
    'Venda sob prescrição de profissional habilitado, podendo este ser o nosso farmacêutico. A automedicação pode representar risco à saúde.';

  return (
    <footer id="footer-slot">
      <div className="site-footer">
        <div className="container">
          <div className="footer-grid footer-grid--compact">
            <div className="footer-col footer-col--brand">
              <div className="footer-brand">
                <img className="pharma-flora-logo" src="/brand/pharma-flora-logo.png" width="249" height="70" alt="Pharma Flora" />
              </div>
              <p>Farmácia de manipulação, homeopatia e drogaria em Unaí-MG.</p>
              {crf && <p style={{ marginTop: '0.5rem' }}><strong>{pharmacist}</strong> · {crf}</p>}
              <p style={{ marginTop: '0.4rem' }}><a href={`https://www.instagram.com/${instagram.replace(/^@/, '')}/`} target="_blank" rel="noopener noreferrer">{instagram}</a></p>
              <p><a href="https://www.facebook.com/pharmaflora/?locale=pt_BR" target="_blank" rel="noopener noreferrer">Facebook</a></p>
            </div>

            <div className="footer-col">
              <h3>Catálogo</h3>
              <ul>
                <li><a href="/catalogo?lancamento=true">Novidades</a></li>
                <li><a href="/catalogo?modalidade=pronta_entrega_unai">Pronta entrega Unaí</a></li>
                <li><a href="/categoria/dermocosmeticos">Dermocosméticos</a></li>
                <li><a href="/categoria/imunidade-vitaminas">Vitaminas</a></li>
                <li><a href="/categoria/protocolos">Protocolos</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>Receita & Ajuda</h3>
              <ul>
                <li><a href="/enviar-receita">Enviar receita</a></li>
                <li><a href="/receita">Acompanhar orçamento</a></li>
                <li><a href="/trocas">Trocas e devoluções</a></li>
                <li><a href="/privacidade">Privacidade & LGPD</a></li>
                <li><a href="/termos">Termos de uso</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>Contato</h3>
              <ul>
                <li>
                  <a href={`https://wa.me/${whatsappRaw}`} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                </li>
                <li><a href={`tel:+55${phonePrimary.replace(/\D+/g, '')}`}>{phonePrimary}</a></li>
                <li hidden={phonePrimary === phoneSecondary}><a href={`tel:+55${phoneSecondary.replace(/\D+/g, '')}`}>{phoneSecondary}</a></li>
                <li><a href={`mailto:${email}`}>{email}</a></li>
                <li>{hours}</li>
              </ul>
            </div>
          </div>

          <p className="footer-anvisa">{anvisaNotice}</p>

          <a
            className="rc2-credit"
            href="https://rc2kakui.app/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Desenvolvido por RC2. Conheça nosso trabalho, abre em nova aba"
          >
            <span className="t-shimmer" data-text="Desenvolvido por RC2">Desenvolvido por RC2</span>
            <img className="rc2-credit-logo" src="/brand/rc2-logo.png" alt="RC2" width="150" height="84" loading="lazy" />
            <small className="t-shimmer" data-text="Conheça nosso trabalho">Conheça nosso trabalho</small>
          </a>

          <div className="footer-bottom">
            <div>© {new Date().getFullYear()} {storeName} · {legalName} · CNPJ {cnpj}</div>
            <div><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer">{address}</a></div>
            <div>Fórmulas manipuladas sob prescrição. Retirada na farmácia ou entrega em Unaí.</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
