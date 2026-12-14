import crypto from 'node:crypto';

const ALLOWED_MIME_TYPES = new Set(['image/webp', 'image/jpeg', 'image/png']);
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB
// Modelo 3D (.glb). O limite fica em 3 MB porque o envio é em base64 dentro de um JSON,
// e a função serverless da Vercel aceita cerca de 4,5 MB por requisição.
const MODEL_MIME_TYPES = new Set(['model/gltf-binary', 'application/octet-stream']);
const MAX_MODEL_BYTES = 3 * 1024 * 1024;

export function validateMediaUpload({ mimeType, byteLength, filename = 'media', kind = 'image' }) {
  if (kind === 'model') {
    if (!MODEL_MIME_TYPES.has(mimeType) || !/\.glb$/i.test(String(filename))) {
      throw new Error('Modelo 3D inválido. Envie um arquivo .glb.');
    }
    if (!Number.isFinite(byteLength) || byteLength <= 0 || byteLength > MAX_MODEL_BYTES) {
      throw new Error('Modelo 3D muito grande (máximo de 3 MB). Reduza a malha ou as texturas e envie de novo.');
    }
    return String(filename).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'modelo.glb';
  }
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
  kind = 'image',
}) {
  const safeName = validateMediaUpload({
    mimeType: kind === 'model' ? mimeType || 'model/gltf-binary' : mimeType,
    byteLength: buffer?.length || 0,
    filename,
    kind,
  });

  const uniqueKey = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeName}`;
  const hasBlobStore = Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim() || process.env.BLOB_STORE_ID?.trim());

  if (hasBlobStore) {
    // SDK oficial: usa BLOB_READ_WRITE_TOKEN se existir, senão a credencial OIDC da loja conectada.
    const { put } = await import('@vercel/blob');
    const blob = await put(uniqueKey, buffer, {
      access: 'public',
      contentType: mimeType,
      addRandomSuffix: false,
    });
    return { url: blob.url, provider: 'vercel_blob', key: uniqueKey };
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
