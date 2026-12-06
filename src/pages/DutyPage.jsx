import React, { useEffect, useState } from 'react';
import { brand, brandHelpers } from '../config/brand.js';
import { formatDutyDate, formatTime, resolveDutyNow, withDevDutyPreview } from '../utils/duty.js';

export function DutyPage({ settings }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const { state, shift, next, fullDay } = resolveDutyNow(withDevDutyPreview(settings.duty), now);
  const scheduled = shift || next;
  const date = scheduled
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' })
      .format(new Date(`${scheduled.duty_date}T12:00:00Z`))
    : null;
  const time = scheduled && (fullDay
    ? '24 horas'
    : `Das ${formatTime(scheduled.starts_at)} às ${formatTime(scheduled.ends_at)}`);
  let notice = 'Consulte a equipe para confirmar a escala.';
  if (state === 'active') notice = 'A Colatto está de plantão agora.';
  else if (state === 'later') notice = 'A Colatto tem plantão hoje.';
  else if (next) notice = `Próximo plantão da Colatto: ${formatDutyDate(next.duty_date)}.`;

  const whatsapp = String(settings.whatsapp || brand.whatsapp).replace(/\D+/g, '');
  const message = encodeURIComponent(`Olá! Gostaria de confirmar o plantão da ${brand.name}.`);

  return (
    <div className="container duty-page">
      <a className="section-link" href="/">Voltar à loja</a>
      <h1>Plantão da farmácia em {brand.address.city}</h1>
      <section className="duty-page__notice" aria-labelledby="duty-page-status">
        <h2 id="duty-page-status">{notice}</h2>
        {scheduled ? (
          <p><time dateTime={scheduled.duty_date}>{date}</time> · {time}</p>
        ) : (
          <p>O próximo plantão ainda não está disponível nesta página.</p>
        )}
      </section>
      <p>
        A escala de plantão segue datas e horários específicos. Confirme com a equipe antes de sair
        de casa.
      </p>
      <p><strong>Endereço</strong> · {brandHelpers.fullAddress}</p>
      <a className="btn btn-primary" href={`https://wa.me/${whatsapp}?text=${message}`} target="_blank" rel="noopener noreferrer">
        Confirmar plantão no WhatsApp
      </a>
    </div>
  );
}
