/** Format an integer amount in Philippine centavos as PHP currency. */
export function formatPhp(amountPhpCentavos: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(amountPhpCentavos / 100);
}

/** Convert peso input (e.g. 50 or 50.5) to centavos for storage. */
export function pesosToCentavos(pesos: number): number {
  if (!Number.isFinite(pesos) || pesos <= 0) return 0;
  return Math.round(pesos * 100);
}

export function centavosToPesosInput(centavos: number): string {
  return (centavos / 100).toFixed(2);
}
