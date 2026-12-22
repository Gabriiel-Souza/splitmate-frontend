import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoadingService } from './services/loading.service';
import { NotificationService } from './services/notification.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <div class="app-shell">
      <div class="page-stage">
        <router-outlet />
      </div>
    </div>

    <!-- ── Loading overlay global ── -->
    @if (loading.isLoading()) {
      <div class="global-loading-overlay" aria-live="polite" aria-label="Carregando">
        <div class="loading-animation-slot">
          <!--
            Encaixe para animação customizada.
            Substitua o conteúdo abaixo pelo seu Lottie/SVG animado.
          -->
          <div class="loading-logo-placeholder">
            <img src="/assets/logo.svg" alt="SplitMate" class="loading-logo-img" />
          </div>
          <div class="loading-spinner-ring"></div>
        </div>
      </div>
    }

    <!-- ── Toast global ── -->
    @if (notification.toast(); as toast) {
      <div class="global-toast" role="status">
        <span class="material-symbols-outlined" [style.color]="toast.iconColor || '#52D56A'">{{ toast.icon }}</span>
        <span>{{ toast.text }}</span>
      </div>
    }
  `,
  styles: [`
    /* ── Loading overlay ── */
    .global-loading-overlay {
      position: fixed;
      inset: 0;
      background: rgba(244, 244, 240, 0.95);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9000;
      animation: fadeInOverlay 150ms ease;
    }

    @keyframes fadeInOverlay {
      from { opacity: 0; }
      to   { opacity: 1; }
    }

    .loading-animation-slot {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 80px;
      height: 80px;
    }

    .loading-logo-placeholder {
      width: 56px;
      height: 56px;
      border-radius: 16px;
      background: #5852F2;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1;
      animation: logoPulse 1.2s ease-in-out infinite;
    }

    .loading-logo-img {
      width: 28px;
      height: 28px;
      object-fit: contain;
    }

    @keyframes logoPulse {
      0%, 100% { transform: scale(1);    opacity: 1;    }
      50%       { transform: scale(0.92); opacity: 0.75; }
    }

    .loading-spinner-ring {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      border: 3px solid transparent;
      border-top-color: #5852F2;
      animation: spinRing 1s linear infinite;
    }

    @keyframes spinRing {
      to { transform: rotate(360deg); }
    }

    /* ── Button inline spinner ── */
    .btn-spinner {
      display: inline-block;
      width: 16px;
      height: 16px;
      border: 2px solid currentColor;
      border-top-color: transparent;
      border-radius: 50%;
      animation: spinRing 0.8s linear infinite;
    }

    /* ── Toast global ── */
    .global-toast {
      position: fixed;
      bottom: 1.5rem;
      left: 50%;
      transform: translateX(-50%);
      max-width: 360px;
      width: 90%;
      background: #1E1E1E;
      color: #ffffff;
      padding: 0.75rem 1.25rem;
      border-radius: 999px;
      display: flex;
      align-items: center;
      gap: 0.625rem;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
      font-family: 'Inter', sans-serif;
      font-size: 15px;
      font-weight: 500;
      z-index: 8000;
      animation: toastSlideIn 0.25s ease;
    }

    .global-toast .material-symbols-outlined {
      font-size: 20px;
      flex-shrink: 0;
    }

    @keyframes toastSlideIn {
      from { opacity: 0; transform: translateX(-50%) translateY(12px); }
      to   { opacity: 1; transform: translateX(-50%) translateY(0); }
    }
  `]
})
export class App implements OnInit {
  loading      = inject(LoadingService);
  notification = inject(NotificationService);

  private touchStartX = 0;
  private touchStartY = 0;

  ngOnInit(): void {
    // Bloqueia pinch-to-zoom no iOS Safari
    document.addEventListener('gesturestart',  (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gestureend',    (e) => e.preventDefault(), { passive: false });

    document.addEventListener('touchstart', (e) => {
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
    }, { passive: true });

    // Corrige viewport cortado após fechar teclado no iOS Safari
    document.addEventListener('focusout', () => {
      setTimeout(() => window.scrollTo({ top: window.scrollY }), 100);
    });

    document.addEventListener('touchmove', (e) => {
      // Bloqueia scroll horizontal e pinch
      if (e.touches.length > 1) {
        e.preventDefault();
        return;
      }
      const dx = Math.abs(e.touches[0].clientX - this.touchStartX);
      const dy = Math.abs(e.touches[0].clientY - this.touchStartY);
      const isEdgeSwipe = this.touchStartX <= 20 || this.touchStartX >= window.innerWidth - 20;
      if (dx > dy && !isEdgeSwipe) {
        e.preventDefault();
      }
    }, { passive: false });
  }
}
