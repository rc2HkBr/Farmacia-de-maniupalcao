import { calculateShippingQuote } from '../../server/services/shipping.js';
import { validateCartItems } from '../../server/db/catalogRepo.js';
import { getPrescriptionRecordForCheckout } from '../../server/services/prescriptions.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  try {
    const body = readJsonBody(req);
    const cep = String(body.cep || '');
    const neighborhood = String(body.neighborhood || '');
    const splitMixedShipping = Boolean(body.split_mixed_shipping);
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const rxProtocol = String(body.prescription_protocol || '').trim().toUpperCase();
    const rxToken = String(body.prescription_token || '').trim();

    let quoteItems = [];
    if (rxProtocol) {
      const rx = await getPrescriptionRecordForCheckout({
        protocol: rxProtocol,
        token: rxToken,
      });
      quoteItems = [
        {
          variant_id: 0,
          quantity: 1,
          price_cents: Number(rx.quoted_total_cents || 0),
          weight_grams: 220,
          height_cm: 8,
          width_cm: 12,
          length_cm: 16,
          stock_mode: 'pronta_entrega_unai',
          lead_time_min_days: Number(rx.manipulation_days || 1),
          lead_time_max_days: Number(rx.manipulation_days || 1) + 1,
        },
      ];
    } else {
      // Reidrata peso, dimensões e preços do catálogo oficial no servidor
      const hydrated = await validateCartItems(rawItems);
      quoteItems = hydrated.items.map((item) => ({
        variant_id: item.variant_id,
        quantity: item.quantity,
        price_cents: item.price_cents,
        weight_grams: item.weight_grams,
        height_cm: item.height_cm,
        width_cm: item.width_cm,
        length_cm: item.length_cm,
        stock_mode: item.stock_mode,
        lead_time_min_days: item.lead_time_min_days,
        lead_time_max_days: item.lead_time_max_days,
      }));
    }

    const quote = await calculateShippingQuote({
      cep,
      neighborhoodName: neighborhood,
      items: quoteItems,
      splitMixedShipping,
    });

    return sendJson(res, 200, quote);
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Não foi possível calcular o frete.' });
  }
}
