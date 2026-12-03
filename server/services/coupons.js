import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { hashSensitive } from '../utils/crypto.js';
import { onlyDigits, formatCentsToBRL } from '../utils/formatters.js';
import { brand, brandHelpers } from '../config/brand.js';

export async function validateAndApplyCoupon({
  code,
  subtotalCents,
  isUnai = false,
  cpfDigits = '',
}) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) {
    return { valid: false, discountCents: 0, coupon: null, error: 'Informe um código de cupom.' };
  }

  let coupon = null;
  if (!hasDatabaseUrl()) {
    coupon = (getLocalStore().coupons || []).find((c) => c.code === cleanCode);
  } else {
    const rows = await query('SELECT * FROM coupons WHERE UPPER(code) = $1 LIMIT 1', [cleanCode]);
    coupon = rows[0] || null;
  }

  if (!coupon || !coupon.active) {
    return { valid: false, discountCents: 0, coupon: null, error: 'Cupom inválido ou desativado.' };
  }

  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
    return { valid: false, discountCents: 0, coupon: null, error: 'Este cupom ainda não está vigente.' };
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) {
    return { valid: false, discountCents: 0, coupon: null, error: 'Este cupom já expirou.' };
  }
  if (coupon.max_uses !== null && coupon.max_uses !== undefined && Number(coupon.uses_count) >= Number(coupon.max_uses)) {
    return { valid: false, discountCents: 0, coupon: null, error: 'Limite de usos deste cupom foi atingido.' };
  }
  if (Number(subtotalCents) < Number(coupon.min_order_cents || 0)) {
    return {
      valid: false,
      discountCents: 0,
      coupon: null,
      error: `Pedido mínimo para o cupom ${coupon.code}: ${formatCentsToBRL(coupon.min_order_cents)}.`,
    };
  }
  if (coupon.unai_only && !isUnai) {
    return {
      valid: false,
      discountCents: 0,
      coupon: null,
      error: `O cupom ${coupon.code} é exclusivo para entregas em ${brandHelpers.cityUfDash}.`,
    };
  }

  const cleanCpf = onlyDigits(cpfDigits);
  if (cleanCpf.length === 11) {
    const cpfHash = hashSensitive(cleanCpf);
    let priorCouponUses = 0;
    let priorApprovedOrders = 0;

    if (!hasDatabaseUrl()) {
      const orders = getLocalStore().orders || [];
      priorCouponUses = orders.filter(
        (o) =>
          o.customer_cpf_hash === cpfHash &&
          o.coupon_code === coupon.code &&
          o.payment_status !== 'cancelled' &&
          o.payment_status !== 'expired'
      ).length;
      priorApprovedOrders = orders.filter(
        (o) => o.customer_cpf_hash === cpfHash && o.payment_status === 'approved'
      ).length;
    } else {
      const [uRes, oRes] = await Promise.all([
        query(
          `SELECT COUNT(*)::int AS total FROM orders
           WHERE customer_cpf_hash = $1 AND coupon_code = $2 AND payment_status NOT IN ('cancelled', 'expired')`,
          [cpfHash, coupon.code]
        ),
        query(
          `SELECT COUNT(*)::int AS total FROM orders
           WHERE customer_cpf_hash = $1 AND payment_status = 'approved'`,
          [cpfHash]
        ),
      ]);
      priorCouponUses = uRes[0]?.total || 0;
      priorApprovedOrders = oRes[0]?.total || 0;
    }

    if (coupon.max_uses_per_cpf && priorCouponUses >= Number(coupon.max_uses_per_cpf)) {
      return {
        valid: false,
        discountCents: 0,
        coupon: null,
        error: 'Você já utilizou este cupom anteriormente.',
      };
    }
    if (coupon.first_purchase_only && priorApprovedOrders > 0) {
      return {
        valid: false,
        discountCents: 0,
        coupon: null,
        error: 'Cupom válido apenas para a primeira compra.',
      };
    }
  }

  let discountCents = 0;
  if (coupon.discount_type === 'percent') {
    discountCents = Math.round((Number(subtotalCents) * Number(coupon.discount_value)) / 10000);
  } else {
    discountCents = Number(coupon.discount_value);
  }
  discountCents = Math.min(Number(subtotalCents), Math.max(0, discountCents));

  return {
    valid: true,
    discountCents,
    coupon: {
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
    },
    error: null,
  };
}
