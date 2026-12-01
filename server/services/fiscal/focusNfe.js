/**
 * Cliente da Focus NFe (API v2). O token fica em NFE_API_TOKEN (variável de ambiente),
 * nunca no banco nem no front-end. fetchImpl é injetável para testes.
 */

const HOSTS = {
  homologacao: 'https://homologacao.focusnfe.com.br',
  producao: 'https://api.focusnfe.com.br',
};

export function focusBaseUrl(environment) {
  return HOSTS[environment === 'producao' ? 'producao' : 'homologacao'];
}

function authHeader(token) {
  return `Basic ${Buffer.from(`${token}:`).toString('base64')}`;
}

async function call(fetchImpl, { environment, token, method, path, body }) {
  if (!token) throw Object.assign(new Error('NFE_API_TOKEN não configurado.'), { status: 503 });
  const base = focusBaseUrl(environment);
  const res = await fetchImpl(`${base}${path}`, {
    method,
    headers: {
      Authorization: authHeader(token),
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { httpStatus: res.status, data };
}

/** Normaliza a resposta: caminhos de XML/DANFE voltam relativos ao host. */
export function normalizeFocusResponse(environment, data = {}) {
  const base = focusBaseUrl(environment);
  const abs = (p) => (p ? (p.startsWith('http') ? p : `${base}${p}`) : '');
  return {
    status: String(data.status || ''),
    numero: String(data.numero || ''),
    serie: String(data.serie || ''),
    chave_nfe: String(data.chave_nfe || ''),
    xml_url: abs(data.caminho_xml_nota_fiscal),
    danfe_url: abs(data.caminho_danfe),
    mensagem: String(data.mensagem_sefaz || data.mensagem || data.erros?.[0]?.mensagem || ''),
  };
}

export async function emitNfe({ ref, payload, environment, token, fetchImpl = fetch }) {
  const { httpStatus, data } = await call(fetchImpl, {
    environment,
    token,
    method: 'POST',
    path: `/v2/nfe?ref=${encodeURIComponent(ref)}`,
    body: payload,
  });
  if (httpStatus >= 400 && httpStatus !== 422) {
    throw Object.assign(new Error(data.mensagem || `Focus NFe respondeu ${httpStatus}.`), { status: 502 });
  }
  return normalizeFocusResponse(environment, data);
}

export async function consultNfe({ ref, environment, token, fetchImpl = fetch }) {
  const { data } = await call(fetchImpl, {
    environment,
    token,
    method: 'GET',
    path: `/v2/nfe/${encodeURIComponent(ref)}`,
  });
  return normalizeFocusResponse(environment, data);
}

export async function cancelNfe({ ref, justificativa, environment, token, fetchImpl = fetch }) {
  if (String(justificativa || '').trim().length < 15) {
    throw Object.assign(new Error('Justificativa do cancelamento precisa ter pelo menos 15 caracteres.'), { status: 400 });
  }
  const { data } = await call(fetchImpl, {
    environment,
    token,
    method: 'DELETE',
    path: `/v2/nfe/${encodeURIComponent(ref)}`,
    body: { justificativa: String(justificativa).trim() },
  });
  return normalizeFocusResponse(environment, data);
}
