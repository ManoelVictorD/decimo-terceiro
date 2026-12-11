/**
 * format.ts — formatação de valores em pt-BR.
 *
 * Todo dinheiro do jogo circula em CENTAVOS (inteiros) para nunca haver
 * erro de ponto flutuante em soma de reais. A formatação é só apresentação.
 */

export function formatarBRL(centavos: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(centavos / 100);
}

/** Converte reais (ex.: 3200) para centavos (320000). Arredonda para o centavo. */
export function reaisParaCentavos(reais: number): number {
  if (!Number.isFinite(reais)) return 0;
  return Math.round(reais * 100);
}

/** "R$ 3.200,00" sem símbolo, para uso em textos curtos. */
export function formatarBRLCurto(centavos: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(centavos / 100);
}
