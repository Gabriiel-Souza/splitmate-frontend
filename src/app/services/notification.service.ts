import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  text: string;
  icon?: string;
  iconColor?: string;
}

/**
 * Serviço global de notificações (toasts).
 * Permite exibir mensagens que persistem entre navegações.
 *
 * Uso:
 * ```typescript
 * notification = inject(NotificationService);
 * notification.show('Item adicionado!');
 * ```
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private _toast = signal<ToastMessage | null>(null);

  /** Toast atual — null quando não há mensagem */
  toast = this._toast.asReadonly();

  /**
   * Exibe um toast por `duration` milissegundos.
   * @param text   Mensagem a exibir
   * @param icon   Ícone Material (padrão: check_circle)
   * @param duration Duração em ms (padrão: 2500)
   */
  show(text: string, icon = 'check_circle', duration = 2500, iconColor?: string): void {
    this._toast.set({ text, icon, iconColor });
    setTimeout(() => this._toast.set(null), duration);
  }

  dismiss(): void {
    this._toast.set(null);
  }
}
