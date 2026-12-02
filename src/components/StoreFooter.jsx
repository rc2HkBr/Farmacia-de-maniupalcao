import React from 'react';

export function StoreFooter({ settings = {} }) {
  const storeName = settings.store_name || 'Farmácia Colatto';
  const legalName = settings.legal_name || 'Floriano Antônio Ratkiewicz Ltda';
  const cnpj = settings.cnpj || '15.515.874/0001-59';
  const address = settings.address || 'Rua São José, 768 — Centro, Unaí - MG, CEP 38610-026';
  const email = settings.email || 'farmaciacolatto@hotmail.com';
  const whatsappRaw = String(settings.whatsapp || '5538998269950').replace(/\D+/g, '');
  const instagram = settings.instagram || '@farmaciacolatto';
  const hours = settings.support_hours || 'Seg a sex, 07h às 19h | Sáb, 07h às 12h';
  const phonePrimary = settings.phone_primary || '(38) 3676-1498';
  const phoneSecondary = settings.phone_secondary || '(38) 3676-7002';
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
                <img className="colatto-wordmark-image" src="/brand/colatto-wordmark.webp" width="720" height="222" alt="Farmácia Colatto" />
              </div>
              <p>Drogaria, manipulação e homeopatia em Unaí-MG.</p>
              {crf && <p style={{ marginTop: '0.5rem' }}><strong>{pharmacist}</strong> · {crf}</p>}
              <p style={{ marginTop: '0.4rem' }}><a href={`https://www.instagram.com/${instagram.replace(/^@/, '')}/`} target="_blank" rel="noopener noreferrer">{instagram}</a></p>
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
                <li><a href="/#sobre-a-colatto">Conheça a Colatto</a></li>
                <li><a href="https://www.facebook.com/farmaciacolattounai/?locale=pt_BR" target="_blank" rel="noopener noreferrer">Facebook da Colatto</a></li>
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
            <span className="rc2-logo-shimmer" aria-hidden="true">RC2</span>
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
