import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { buildWhatsAppTriageMessage } from '../src/utils/format.js';

test('WhatsApp Triage — gera resumo estruturado com assunto, cliente, local, peça e detalhes', () => {
  const msg = buildWhatsAppTriageMessage({
    topicLabel: 'Entrega em Unaí-MG',
    customerName: 'Kakui',
    location: 'Unaí - Centro',
    productRef: 'Metabolismo Ativo',
    details: 'Quero saber se chega ainda hoje por motoboy.',
    pagePath: '/produto/metabolismo-ativo',
  });

  assert.match(msg, /\*Assunto:\* Entrega em Unaí-MG/);
  assert.match(msg, /\*Nome:\* Kakui/);
  assert.match(msg, /\*Cidade \/ Bairro:\* Unaí - Centro/);
  assert.match(msg, /\*Fórmula \/ Protocolo:\* Metabolismo Ativo/);
  assert.match(msg, /\*Página:\* \/produto\/metabolismo-ativo/);
  assert.match(msg, /\*Resumo:\* Quero saber se chega ainda hoje por motoboy\./);
});

test('WhatsApp Triage — App.jsx monta o widget globalmente', () => {
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.jsx'), 'utf8');
  assert.match(appSrc, /<WhatsAppSupportWidget/);
});
