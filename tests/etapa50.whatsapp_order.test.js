import test from 'node:test';
import assert from 'node:assert/strict';

import { resetLocalStore } from '../server/db/client.js';
import { createOrderAndPayment } from '../server/services/orders.js';

process.env.DISABLE_EXTERNAL_VIACEP = 'true';

const pickupShipping = {
  cep: '38610-000',
  street: 'Retirada na Loja',
  number: 'S/N',
  neighborhood: 'Centro',
  method: 'unai_retirada',
};

test('Etapa 50 — pedido combinado no WhatsApp aceita só nome e WhatsApp', async () => {
  resetLocalStore();
  const order = await createOrderAndPayment({
    items: [{ variant_id: 101, quantity: 1 }],
    customer: { name: 'Cliente WhatsApp', phone: '38999990000' },
    shipping: pickupShipping,
    payment: { method: 'whatsapp_arrange' },
  });
  assert.equal(order.customer_email, '');
  assert.equal(order.payment_method, 'whatsapp_arrange');
});

test('Etapa 50 — pedido no WhatsApp ainda valida CPF e e-mail quando informados', async () => {
  resetLocalStore();
  await assert.rejects(
    createOrderAndPayment({
      items: [{ variant_id: 101, quantity: 1 }],
      customer: { name: 'Cliente WhatsApp', phone: '38999990000', cpf: '11111111111' },
      shipping: pickupShipping,
      payment: { method: 'whatsapp_arrange' },
    }),
    /CPF inválido/
  );
  await assert.rejects(
    createOrderAndPayment({
      items: [{ variant_id: 101, quantity: 1 }],
      customer: { name: 'Cliente WhatsApp', phone: '38999990000', email: 'sem-arroba' },
      shipping: pickupShipping,
      payment: { method: 'whatsapp_arrange' },
    }),
    /e-mail válido/
  );
});

test('Etapa 50 — pagamento online continua exigindo CPF e e-mail', async () => {
  resetLocalStore();
  await assert.rejects(
    createOrderAndPayment({
      items: [{ variant_id: 101, quantity: 1 }],
      customer: { name: 'Cliente Pix', phone: '38999990000', email: 'cliente@example.com' },
      shipping: pickupShipping,
      payment: { method: 'pix' },
    }),
    /CPF inválido/
  );
  await assert.rejects(
    createOrderAndPayment({
      items: [{ variant_id: 101, quantity: 1 }],
      customer: { name: 'Cliente Pix', phone: '38999990000', cpf: '52998224725' },
      shipping: pickupShipping,
      payment: { method: 'pix' },
    }),
    /e-mail válido/
  );
});
