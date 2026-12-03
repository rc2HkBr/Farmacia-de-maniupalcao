const LEGACY_PREFIX = 'colatto_';
const STORAGE_PREFIX = 'store_';

/**
 * Migra as chaves antigas `colatto_*` do localStorage para o prefixo neutro
 * `store_*`, preservando carrinho, tema e preferências de quem já usava a loja.
 * As chaves novas existentes têm prioridade e as antigas são sempre removidas.
 */
export function migrateLegacyKeys(storage) {
  let target = storage;
  if (!target) {
    try {
      target = window.localStorage;
    } catch {
      return;
    }
  }

  try {
    const legacyKeys = [];
    for (let index = 0; index < target.length; index += 1) {
      const key = target.key(index);
      if (key && key.startsWith(LEGACY_PREFIX)) legacyKeys.push(key);
    }

    for (const legacyKey of legacyKeys) {
      const value = target.getItem(legacyKey);
      if (value === null) continue;
      const key = `${STORAGE_PREFIX}${legacyKey.slice(LEGACY_PREFIX.length)}`;
      if (target.getItem(key) === null) target.setItem(key, value);
      target.removeItem(legacyKey);
    }
  } catch {
    // localStorage indisponível (modo privado ou cota cheia): segue sem migrar.
  }
}
