import { Injectable } from '@angular/core';

/**
 * Serviço para manipulação de valores monetários.
 * Regra central: todos os valores são armazenados em CENTAVOS (integer).
 */
@Injectable({ providedIn: 'root' })
export class CurrencyService {

  /**
   * Converte centavos para string formatada em BRL.
   * Ex: 1990 => "R$ 19,90"
   */
  formatCentsToBrl(cents: number): string {
    return (cents / 100).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  /**
   * Converte centavos para número formatado sem símbolo de moeda.
   * Ex: 1990 => "19,90"
   */
  formatCentsToNumber(cents: number): string {
    return (cents / 100).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  /**
   * Converte string BRL para centavos.
   * Aceita: "19,90" | "19.90" | "R$ 19,90" | "1990"
   */
  parseBrlToCents(value: string): number {
    if (!value) return 0;

    // Remove símbolo e espaços
    let cleaned = value.replace(/[R$\s]/g, '').trim();

    if (!cleaned.includes(',') && !cleaned.includes('.')) {
      const parsed = parseInt(cleaned, 10);
      return isNaN(parsed) ? 0 : parsed;
    }

    // Normaliza separador decimal
    cleaned = cleaned.replace('.', '').replace(',', '.');
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : Math.round(parsed * 100);
  }

  /**
   * Divide um total igualmente entre N pessoas.
   * Ex: splitEvenly(1990, 3) => 663 (R$ 6,63 cada)
   */
  splitEvenly(totalCents: number, count: number): number {
    if (count <= 0) return 0;
    return Math.round(totalCents / count);
  }

  /**
   * Calcula porcentagem de um valor.
   * Ex: calculatePercent(10000, 10) => 1000 (10% de R$ 100,00)
   */
  calculatePercent(baseCents: number, percent: number): number {
    return Math.round((baseCents * percent) / 100);
  }

  /**
   * Formata fração para exibição: "1/3x", "1/2x", "1x", "2x"
   */
  formatFraction(numerator: number, denominator: number): string {
    if (denominator === 1 || numerator === denominator) {
      return `${numerator}x`;
    }
    return `${numerator}/${denominator}x`;
  }
}
