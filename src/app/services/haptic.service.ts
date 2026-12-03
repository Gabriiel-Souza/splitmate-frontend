import { Injectable } from '@angular/core';

/**
 * Serviço de feedback tátil (vibração) para mobile.
 * Usa a Web Vibration API — silencioso em browsers que não suportam.
 *
 * Uso:
 * ```typescript
 * haptic = inject(HapticService);
 * haptic.light();    // seleção, toggle
 * haptic.success();  // ação confirmada
 * haptic.warning();  // ação destrutiva / aviso
 * haptic.error();    // erro
 * ```
 */
@Injectable({ providedIn: 'root' })
export class HapticService {
  private supported = typeof navigator !== 'undefined' && 'vibrate' in navigator;

  /** Toque suave — seleção, toggles */
  light(): void {
    this.vibrate(10);
  }

  /** Toque médio — confirmação de ação comum */
  medium(): void {
    this.vibrate(30);
  }

  /** Padrão de sucesso — ação concluída com êxito */
  success(): void {
    this.vibrate([20, 60, 40]);
  }

  /** Padrão de aviso — ação destrutiva ou importante */
  warning(): void {
    this.vibrate([60, 40, 60]);
  }

  /** Padrão de erro */
  error(): void {
    this.vibrate([80, 40, 80, 40, 80]);
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.supported) return;
    try {
      navigator.vibrate(pattern);
    } catch { /* silencioso */ }
  }
}
