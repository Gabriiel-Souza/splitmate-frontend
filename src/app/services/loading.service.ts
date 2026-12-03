import { Injectable, signal } from '@angular/core';

/**
 * Serviço global de loading.
 * Exibe overlay de carregamento durante chamadas de API longas.
 *
 * Uso:
 * ```typescript
 * loading = inject(LoadingService);
 *
 * loading.show();
 * try { await apiCall(); }
 * finally { loading.hide(); }
 * ```
 */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private _count = signal(0); // contador para suportar chamadas aninhadas

  /** Verdadeiro quando há pelo menos uma operação em andamento */
  isLoading = signal(false);

  show(): void {
    this._count.update(n => n + 1);
    this.isLoading.set(true);
  }

  hide(): void {
    this._count.update(n => Math.max(0, n - 1));
    if (this._count() === 0) {
      this.isLoading.set(false);
    }
  }

  /** Executa uma função async mostrando o loading automaticamente */
  async wrap<T>(fn: () => Promise<T>): Promise<T> {
    this.show();
    try {
      return await fn();
    } finally {
      this.hide();
    }
  }
}
