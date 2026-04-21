/**
 * Philippine passenger plate: three letters, space, four digits (e.g. ABC 1234).
 * Compact input (ABC1234, abc-1234) normalizes to the canonical form.
 */
const PH_PLATE_COMPACT = /^[A-Z]{3}[0-9]{4}$/;
const PH_PLATE_NORMALIZED = /^[A-Z]{3} [0-9]{4}$/;

/** Normalize plate for storage and comparison (canonical PH format when possible). */
export function normalizePlate(raw: string): string {
  const trimmed = raw.trim().toUpperCase();
  const compact = trimmed.replace(/[\s-]/g, "");
  if (PH_PLATE_COMPACT.test(compact)) {
    return `${compact.slice(0, 3)} ${compact.slice(3)}`;
  }
  return trimmed.replace(/\s+/g, " ");
}

export function isValidPlate(normalized: string): boolean {
  return PH_PLATE_NORMALIZED.test(normalized);
}
