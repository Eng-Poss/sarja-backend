import { Currency } from '@prisma/client';

/**
 * Normalizes common currency aliases (e.g. "usd", "syp") to the Prisma Currency enum.
 */
export function normalizeCurrencyInput(value: unknown, fallback?: unknown) {
  const raw = value ?? fallback;
  if (typeof raw === 'string') {
    const lower = raw.trim().toLowerCase();
    if (lower === 'dollar' || lower === 'usd') return Currency.Dollar;
    if (lower === 'lira' || lower === 'syp') return Currency.lira;
  }
  return raw;
}
