import { Component, OnInit, OnDestroy, inject, signal, computed, effect, ElementRef, ViewChild } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { TableService } from '../../services/table.service';
import { NotificationService } from '../../services/notification.service';
import { LoadingService } from '../../services/loading.service';
import { HapticService } from '../../services/haptic.service';
import html2canvas from 'html2canvas';

@Component({
  selector: 'app-my-receipt',
  templateUrl: './my-receipt.html',
  styleUrl: './my-receipt.css',
})
export class MyReceipt implements OnInit, OnDestroy {
  @ViewChild('receiptContent') receiptContent!: ElementRef<HTMLElement>;
  
  private router       = inject(Router);
  private route        = inject(ActivatedRoute);
  tableService         = inject(TableService);
  private notification = inject(NotificationService);
  private loading      = inject(LoadingService);
  private haptic       = inject(HapticService);

  isPaying   = signal(false);
  loadFailed = signal(false);
  private timeNow = signal(Date.now());
  private timer: ReturnType<typeof setInterval> | null = null;

  timeSinceClosed = computed(() => {
    const closedAt = this.table()?.closedAt;
    if (!closedAt || !this.table()?.isClosed) return null;

    const diff = this.timeNow() - new Date(closedAt).getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1)  return 'agora mesmo';
    if (minutes === 1) return 'há 1 min';
    if (minutes < 60)  return `há ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours === 1)   return 'há 1 hora';
    return `há ${hours} horas`;
  });

  private reopenEffect = effect(() => {
    const code = this.tableService.tableReopenedCode();
    if (code && code === this.table()?.code) {
      this.tableService.tableReopenedCode.set(null);
      if (this.alreadyPaid()) {
        // Já pagou — vai para o resumo (não volta para mesa)
        this.router.navigate(['/table', code, 'summary']);
      } else {
        // Ainda não pagou — volta para a mesa
        this.notification.show('Comanda reaberta pelo anfitrião!');
        this.router.navigate(['/table', code]);
      }
    }
  }, { allowSignalWrites: true });

  // ─── Dados ────────────────────────────────────────────────────────────────

  table   = this.tableService.currentTable;
  summary = this.tableService.tableSummary;

  myParticipantId = computed(() => this.tableService.currentParticipantId());

  mySummary = computed(() => {
    const id = this.myParticipantId();
    return this.summary()?.participants.find(p => p.participantId === id) ?? null;
  });

  myName = computed(() => {
    const id = this.myParticipantId();
    return this.table()?.participants.find(p => p.id === id)?.name ?? 'Você';
  });

  alreadyPaid = computed(() => this.mySummary()?.hasPaid ?? false);

  myColor = computed(() => {
    const id = this.myParticipantId();
    return this.table()?.participants.find(p => p.id === id)?.color ?? '#817CF7';
  });

  formattedDate = computed(() => {
    const now = new Date();
    const wd = now.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    return `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${now.toLocaleDateString('pt-BR')}`;
  });

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code');
    if (code && !this.tableService.currentTable()) {
      this.tableService.loadTableByCode(code).catch(() => this.loadFailed.set(true));
    }
    this.timer = setInterval(() => this.timeNow.set(Date.now()), 30000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  // ─── Ações ────────────────────────────────────────────────────────────────

  async markAsPaid(): Promise<void> {
    if (this.isPaying() || this.alreadyPaid()) return;
    this.isPaying.set(true);
    this.loading.show();
    try {
      await this.tableService.payForSelf();
      this.haptic.success();
      this.notification.show('Pagamento confirmado! ✅');
      this.goToSummary();
    } catch {
      this.notification.show('Erro ao confirmar pagamento.', 'error');
    } finally {
      this.isPaying.set(false);
      this.loading.hide();
    }
  }

  isUnpaying = signal(false);

  async undoPay(): Promise<void> {
    if (this.isUnpaying()) return;
    this.isUnpaying.set(true);
    try {
      await this.tableService.unpayForSelf();
      const code = this.table()?.code;
      if (code) {
        if (this.table()?.isClosed) {
          // Mesa ainda fechada — volta ao recibo pessoal
          this.router.navigate(['/table', code, 'my-receipt'], { replaceUrl: true });
        } else {
          // Mesa reaberta — volta para a mesa
          this.router.navigate(['/table', code], { replaceUrl: true });
        }
      }
    } catch {
      this.notification.show('Erro ao desfazer pagamento.', 'error');
    } finally {
      this.isUnpaying.set(false);
    }
  }

  goToSummary(): void {
    const code = this.table()?.code;
    if (code) this.router.navigate(['/table', code, 'summary'], { replaceUrl: true });
  }

  /** Custo por unidade por pessoa em um item */
  getShareCents(itemId: string): number {
    const table = this.tableService.currentTable();
    if (!table) return 0;
    const item = table.items.find(i => i.id === itemId);
    if (!item) return 0;
    return Math.round(item.priceCents / Math.max(1, item.consumedByIds.length));
  }

  /** Formato de fração: "1/3x", "1x" */
  getFraction(itemId: string): string {
    const table = this.tableService.currentTable();
    if (!table) return '1x';
    const item = table.items.find(i => i.id === itemId);
    if (!item) return '1x';
    const count = item.consumedByIds.length;
    return count > 1 ? `1/${count}x` : `${item.quantity}x`;
  }

  isSaving = signal(false);

  async saveAsImage(): Promise<void> {
    if (this.isSaving() || !this.receiptContent) return;
    this.isSaving.set(true);
    this.haptic.light();

    try {
      const element = this.receiptContent.nativeElement;
      const canvas = await html2canvas(element, {
        backgroundColor: '#F4F4F0',
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const dataUrl = canvas.toDataURL('image/png');

      // Detecta iOS (Safari não suporta download de blob)
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      if (isIOS) {
        // No iOS, abre a imagem em nova aba para o usuário salvar via "Salvar Imagem"
        const newTab = window.open();
        if (newTab) {
          newTab.document.write(`
            <!DOCTYPE html>
            <html>
              <head>
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>Comanda - ${this.table()?.venueName ?? 'SplitMate'}</title>
                <style>
                  body { margin: 0; padding: 16px; background: #F4F4F0; display: flex; flex-direction: column; align-items: center; font-family: system-ui; }
                  img { max-width: 100%; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
                  p { margin-top: 16px; color: #666; font-size: 14px; text-align: center; }
                </style>
              </head>
              <body>
                <img src="${dataUrl}" alt="Comanda"/>
                <p>Segure a imagem para salvar</p>
              </body>
            </html>
          `);
          newTab.document.close();
        }
        this.notification.show('Segure a imagem para salvar 📸');
      } else {
        // Em outros navegadores, usa download normal
        const link = document.createElement('a');
        link.download = `comanda-${this.table()?.venueName ?? 'splitmate'}-${this.myName()}.png`;
        link.href = dataUrl;
        link.click();
        this.notification.show('Comanda salva! 📸');
      }

      this.haptic.success();
    } catch {
      this.notification.show('Erro ao salvar imagem.', 'error');
    } finally {
      this.isSaving.set(false);
    }
  }
}
