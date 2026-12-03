import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { brand, brandHelpers } from '../config/brand.js';
import { formatCashLine, formatCentsToBRL } from '../utils/formatters.js';

function getBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || 'http://localhost:5173').replace(/\/+$/, '');
}

function buildTemplate(templateKey, order) {
  const baseUrl = getBaseUrl();
  const trackUrl = `${baseUrl}/rastrear?pedido=${encodeURIComponent(order.order_number)}`;
  const footer = `\n\n---\n${brand.name} — ${brand.address.city} - ${brand.address.uf}\n${brand.address.street}, ${brand.address.number} — ${brand.address.district} · WhatsApp ${brandHelpers.whatsappDisplay}\nAtendimento: ${process.env.STORE_EMAIL || brand.email}\nAcompanhe seu pedido: ${trackUrl}`;

  switch (templateKey) {
    case 'order_received': {
      const paymentLabel =
        order.payment_method === 'cash'
          ? `DINHEIRO (${formatCashLine({
              need_change: Boolean(order.cash_need_change),
              change_for_cents: Number(order.cash_change_for_cents || 0),
              change_cents: Number(order.cash_change_cents || 0),
            })})`
          : order.payment_method.toUpperCase();
      return {
        subject: `Pedido ${order.order_number} recebido — ${brand.name}`,
        text: `Olá, ${order.customer_name}!\n\nRecebemos seu pedido ${order.order_number} no valor de ${formatCentsToBRL(order.total_cents)}.\nForma de pagamento: ${paymentLabel}.\nPrazo estimado de manipulação/entrega: ${order.shipping_deadline_min_days} a ${order.shipping_deadline_max_days} dias úteis após confirmação.${footer}`,
      };
    }
    case 'payment_confirmed':
      return {
        subject: `Pagamento confirmado! Pedido ${order.order_number} — ${brand.name}`,
        text: `Olá, ${order.customer_name}!\n\nSeu pagamento para o pedido ${order.order_number} foi confirmado. Já iniciamos a conferência e o preparo da sua fórmula (${order.shipping_carrier}).${footer}`,
      };
    case 'order_dispatched':
      return {
        subject: `Pedido ${order.order_number} enviado — ${brand.name}`,
        text: `Olá, ${order.customer_name}!\n\nBoas notícias: seu pedido ${order.order_number} ${order.is_unai && !order.tracking_code ? 'saiu para entrega em ${brandHelpers.cityUfDash}' : 'foi postado nos Correios'}.\n${order.tracking_code ? `Código de rastreio: ${order.tracking_code}\n` : ''}${footer}`,
      };
    case 'order_expired':
      return {
        subject: `Pedido ${order.order_number} cancelado por expiração — ${brand.name}`,
        text: `Olá, ${order.customer_name}.\n\nComo não identificamos a confirmação do pagamento dentro do prazo, o pedido ${order.order_number} foi cancelado automaticamente e os itens voltaram ao estoque da farmácia.\nVocê pode refazer seu pedido a qualquer momento em ${baseUrl}.${footer}`,
      };
    default:
      return {
        subject: `Atualização do pedido ${order.order_number} — ${brand.name}`,
        text: `Olá, ${order.customer_name}! Seu pedido ${order.order_number} foi atualizado para: ${order.order_status}.${footer}`,
      };
  }
}

export async function sendTransactionalEmail({ order, templateKey }) {
  if (!order?.customer_email) return { skipped: true };
  const { subject, text } = buildTemplate(templateKey, order);
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM || brand.emailFrom;

  let providerId = '';
  let status = 'logged_local';
  let errorMsg = '';

  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [order.customer_email],
          subject,
          text,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        providerId = data.id || '';
        status = 'sent';
      } else {
        status = 'failed';
        errorMsg = data.message || `HTTP ${res.status}`;
      }
    } catch (err) {
      status = 'failed';
      errorMsg = err.message;
    }
  } else if (process.env.NODE_ENV !== 'test') {
    console.info(`[${brand.name.replace(/\s+/g, '')}:email:${templateKey}] -> ${order.customer_email} | ${subject}`);
  }

  const logRow = {
    order_id: order.id || null,
    recipient_email: order.customer_email,
    template_key: templateKey,
    subject,
    provider_message_id: providerId,
    status,
    error_message: errorMsg,
    sent_at: new Date().toISOString(),
  };

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (!store.email_logs) store.email_logs = [];
    logRow.id = store.email_logs.length + 1;
    store.email_logs.push(logRow);
    return logRow;
  }

  const [saved] = await query(
    `INSERT INTO email_logs (order_id, recipient_email, template_key, subject, provider_message_id, status, error_message)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [logRow.order_id, logRow.recipient_email, logRow.template_key, logRow.subject, logRow.provider_message_id, logRow.status, logRow.error_message]
  );
  return saved;
}
