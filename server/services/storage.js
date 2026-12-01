import crypto from 'node:crypto';

const ALLOWED_MIME_TYPES = new Set(['image/webp', 'image/jpeg', 'image/png']);
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

export function validateMediaUpload({ mimeType, byteLength, filename = 'media' }) {
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error('Formato de imagem inválido. Envie WebP, JPG ou PNG.');
  }
  if (!Number.isFinite(byteLength) || byteLength <= 0 || byteLength > MAX_UPLOAD_BYTES) {
    throw new Error('Tamanho da imagem inválido (máximo de 4 MB por arquivo).');
  }
  const safeBase = String(filename)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'upload';
  return safeBase;
}

/**
 * Serviço abstrato de upload de mídia para Vercel Blob ou Cloudflare R2.
 * Nunca grava arquivos no disco da função serverless.
 */
export async function uploadMediaBuffer({
  buffer,
  mimeType,
  filename = 'upload.webp',
  folder = 'products',
}) {
  const safeName = validateMediaUpload({
    mimeType,
    byteLength: buffer?.length || 0,
    filename,
  });

  const uniqueKey = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeName}`;
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();

  if (blobToken) {
    const res = await fetch(`https://blob.vercel-storage.com/${uniqueKey}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${blobToken}`,
        'content-type': mimeType,
        'x-api-version': '7',
      },
      body: buffer,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) {
      throw new Error(data.error?.message || 'Falha no upload para o Vercel Blob.');
    }
    return { url: data.url, provider: 'vercel_blob', key: uniqueKey };
  }

  // Fallback seguro para ambiente local / testes quando nenhum provedor de storage externo está configurado
  if (process.env.VERCEL_ENV === 'production') {
    throw new Error('Storage de imagens (BLOB_READ_WRITE_TOKEN) não configurado em produção.');
  }

  const base64 = Buffer.from(buffer).toString('base64');
  return {
    url: `data:${mimeType};base64,${base64}`,
    provider: 'dev_inline_preview',
    key: uniqueKey,
  };
}
