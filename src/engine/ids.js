/**
 * Geração robusta de identificadores locais únicos (M-07).
 * Prioriza crypto.randomUUID() e usa fallback monotônico com contador + entropia,
 * garantindo unicidade mesmo quando Date.now() ou Math.random() colidem.
 */

let fallbackIdCounter = 0;

export function generateLocalId(prefix = 'id', usedIds = null) {
  const safePrefix = String(prefix || 'id').replace(/[^a-zA-Z0-9_-]/g, '') || 'id';
  const used =
    usedIds instanceof Set
      ? usedIds
      : Array.isArray(usedIds)
        ? new Set(usedIds)
        : null;

  for (let attempt = 0; attempt < 64; attempt += 1) {
    let candidate = null;
    try {
      if (typeof globalThis.crypto?.randomUUID === 'function') {
        candidate = `${safePrefix}_${globalThis.crypto.randomUUID()}`;
      }
    } catch {
      candidate = null;
    }

    if (!candidate) {
      fallbackIdCounter += 1;
      const rand = Math.random().toString(36).slice(2, 10) || '0';
      candidate = `${safePrefix}_${Date.now()}_${fallbackIdCounter}_${rand}`;
    }

    if (!used || !used.has(candidate)) {
      if (used) used.add(candidate);
      return candidate;
    }
  }

  fallbackIdCounter += 1;
  const fallback = `${safePrefix}_${Date.now()}_${fallbackIdCounter}_${Math.random().toString(36).slice(2, 10)}`;
  if (used) used.add(fallback);
  return fallback;
}
