import { readIntegrationSecret } from './integrationSecrets.js';
import { brand } from '../config/brand.js';

/** Token do painel (Integrações) tem prioridade; a variável de ambiente do deploy é reserva. */
export async function getMelhorEnvioToken() {
  const fromPanel = (await readIntegrationSecret('melhorenvio', 'token')).trim();
  if (fromPanel) return fromPanel;
  return process.env.MELHOR_ENVIO_TOKEN?.trim() || '';
}

/** Testa o token chamando /me no Melhor Envio. Não grava nada. */
export async function testMelhorEnvioConnection() {
  const token = await getMelhorEnvioToken();
  if (!token) return { ok: false, error: 'Cole o token do Melhor Envio antes de testar.' };
  try {
    const res = await fetch('https://melhorenvio.com.br/api/v2/me', {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'User-Agent': `${brand.name.replace(/\s+/g, '')}/1.0 (${brand.email})`,
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data?.message || 'Token recusado pelo Melhor Envio.' };
    }
    const name = [data.firstname, data.lastname].filter(Boolean).join(' ') || data.email || 'conta Melhor Envio';
    return { ok: true, nickname: name };
  } catch {
    return { ok: false, error: 'Não consegui falar com o Melhor Envio agora. Tente de novo em instantes.' };
  }
}
