/**
 * Normalizes Syrian mobile numbers to canonical local format (09XXXXXXXX)
 * so variations like +9639..., 9639..., 9..., or spaced numbers map identically.
 */
export function normalizePhone(rawPhone: string): string {
  const trimmed = rawPhone.trim();
  const digitsOnly = trimmed.replace(/[\s\-()]/g, '').replace(/^\+/, '');

  if (/^9639\d{8}$/.test(digitsOnly)) {
    return `0${digitsOnly.slice(3)}`;
  }
  if (/^9\d{8}$/.test(digitsOnly)) {
    return `0${digitsOnly}`;
  }
  if (/^09\d{8}$/.test(digitsOnly)) {
    return digitsOnly;
  }

  return trimmed;
}

/**
 * Returns unique lookup candidates to remain compatible with any legacy
 * phone formats already stored in the database.
 */
export function getPhoneLookupCandidates(rawPhone: string): string[] {
  const normalized = normalizePhone(rawPhone);
  const candidates = new Set<string>([normalized, rawPhone.trim()]);

  if (/^09\d{8}$/.test(normalized)) {
    const withoutZero = normalized.slice(1);
    candidates.add(`963${withoutZero}`);
    candidates.add(`+963${withoutZero}`);
    candidates.add(withoutZero);
  }

  return [...candidates];
}
