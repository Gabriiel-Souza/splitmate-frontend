import { Component, OnInit, inject, signal, computed, effect } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { TableService } from '../../services/table.service';
import { NotificationService } from '../../services/notification.service';
import { HapticService } from '../../services/haptic.service';
import { ParticipantSummary } from '../../models/table.models';

@Component({
  selector: 'app-summary',
  templateUrl: './summary.html',
  styleUrl: './summary.css',
})
export class Summary implements OnInit {
  private router       = inject(Router);
  private route        = inject(ActivatedRoute);
  tableService         = inject(TableService);
  private notification = inject(NotificationService);
  private haptic       = inject(HapticService);

  userAvatarFailed = signal(false);
  loadFailed       = signal(false);
  isPaying         = signal(false);
  showReopenModal  = signal(false);
  isUnpaying       = signal(false);
  markingId        = signal<string | null>(null);

  // ─── Computed de pagamentos ───────────────────────────────────────────────

  paidCount = computed(() =>
    this.summary()?.participants.filter(p => p.hasPaid).length ?? 0
  );

  totalParticipants = computed(() =>
    this.summary()?.participants.length ?? 0
  );

  allPaid = computed(() => {
    const s = this.summary();
    return !!s && s.participants.length > 0 && s.participants.every(p => p.hasPaid);
  });

  totalPaidCents = computed(() =>
    this.summary()?.participants
      .filter(p => p.hasPaid)
      .reduce((sum, p) => sum + p.totalCents, 0) ?? 0
  );

  totalPendingCents = computed(() =>
    this.summary()?.participants
      .filter(p => !p.hasPaid)
      .reduce((sum, p) => sum + p.totalCents, 0) ?? 0
  );



  private readonly dotColors = [
    'var(--color-purple-30)',
    'var(--color-purple-20)',
    'var(--color-green-30)',
    'var(--color-yellow-30)',
  ];

  table   = computed(() => {
    const code = this.route.snapshot.paramMap.get('code')?.toUpperCase();
    const active = this.tableService.currentTable();
    // Se for a mesa ativa, usa ela
    if (active && active.code === code) {
      return active;
    }
    // Senão, usa a mesa de visualização
    return this.tableService.viewTable();
  });
  
  summary = computed(() => {
    const code = this.route.snapshot.paramMap.get('code')?.toUpperCase();
    const active = this.tableService.currentTable();
    // Se for a mesa ativa, usa o summary dela
    if (active && active.code === code) {
      return this.tableService.tableSummary();
    }
    // Senão, usa o summary de visualização
    return this.tableService.viewSummary();
  });

  isCurrentUserHost = computed(() => {
    const myId = this.tableService.currentParticipantId();
    return this.table()?.participants.find(p => p.id === myId)?.isHost ?? false;
  });

  currentUserHasPaid = computed(() => {
    const myId = this.tableService.currentParticipantId();
    return this.summary()?.participants.find(p => p.participantId === myId)?.hasPaid ?? false;
  });

  private reopenEffect = effect(() => {
    const code = this.tableService.tableReopenedCode();
    if (code && code === this.table()?.code) {
      this.tableService.tableReopenedCode.set(null);
      if (this.currentUserHasPaid()) {
        // Já pagou — fica no resumo, só mostra aviso
        this.notification.show('Comanda reaberta. Seu pagamento está salvo.');
      } else {
        // Ainda não pagou — volta para a mesa
        this.notification.show('Comanda reaberta pelo anfitrião!');
        this.router.navigate(['/table', code]);
      }
    }
  }, { allowSignalWrites: true });

  formattedDate = computed(() => {
    const now = new Date();
    const wd = now.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    return `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${now.toLocaleDateString('pt-BR')}`;
  });

  itemCount = computed(() => this.table()?.items.length ?? 0);

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code');
    if (code) {
      const activeCode = this.tableService.currentTable()?.code;
      // Se não há mesa ativa OU o código é diferente, carrega para visualização
      if (!activeCode || activeCode.toUpperCase() !== code.toUpperCase()) {
        // É uma mesa do histórico, usa loadTableForView
        this.tableService.loadTableForView(code).catch(() => this.loadFailed.set(true));
      } else {
        // É a mesa ativa, usa loadTableByCode para atualizar dados
        this.tableService.loadTableByCode(code).catch(() => this.loadFailed.set(true));
      }
    }
  }

  getDotColor(index: number): string {
    return this.dotColors[index % this.dotColors.length];
  }

  getParticipantColor(participantId: string): string {
    const participant = this.table()?.participants.find(p => p.id === participantId);
    return participant?.color ?? '#817CF7';
  }

  getTextColorForBg(hexColor: string): string {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const luminance = (r * 299 + g * 587 + b * 114) / 1000;
    return luminance > 150 ? '#111111' : '#FFFFFF';
  }

  isCurrentUser(participantId: string): boolean {
    return participantId === this.tableService.currentParticipantId();
  }

  isPaid(ps: ParticipantSummary): boolean {
    return ps.hasPaid;
  }

  async markAsPaid(): Promise<void> {
    if (this.isPaying() || this.currentUserHasPaid()) return;
    this.isPaying.set(true);
    try {
      await this.tableService.payForSelf();
      this.notification.show('Pagamento registrado! ✅');
    } catch {
      this.notification.show('Erro ao registrar pagamento.', 'error');
    } finally {
      this.isPaying.set(false);
    }
  }

  /** Verifica se o participante foi reivindicado (entrou na mesa) */
  isParticipantClaimed(participantId: string): boolean {
    return this.table()?.participants.find(p => p.id === participantId)?.claimed ?? true;
  }

  /** Host marca um participante não reivindicado como pago */
  async markParticipantAsPaid(participantId: string): Promise<void> {
    if (this.markingId()) return;
    this.markingId.set(participantId);
    try {
      await this.tableService.payParticipant(participantId);
    } catch {
      this.notification.show('Erro ao registrar pagamento.', 'error');
    } finally {
      this.markingId.set(null);
    }
  }


  async confirmReopen(): Promise<void> {
    this.showReopenModal.set(false);
    const code = this.table()?.code;
    if (!code) return;
    try {
      await this.tableService.reopenTable();
      this.notification.show('Comanda reaberta!');
      this.router.navigate(['/table', code]);
    } catch {
      this.notification.show('Erro ao reabrir a comanda.', 'error');
    }
  }

  async undoPay(): Promise<void> {
    if (this.isUnpaying()) return;
    this.isUnpaying.set(true);
    try {
      await this.tableService.unpayForSelf();
      const code = this.table()?.code;
      if (code) {
        if (this.table()?.isClosed) {
          this.router.navigate(['/table', code, 'my-receipt'], { replaceUrl: true });
        } else {
          this.router.navigate(['/table', code], { replaceUrl: true });
        }
      }
    } catch {
      this.notification.show('Erro ao desfazer pagamento.', 'error');
    } finally {
      this.isUnpaying.set(false);
    }
  }

  getBreakdown(ps: ParticipantSummary): string {
    const table = this.table();
    if (!table) return '';
    const parts = ps.consumedItems.map(detail => {
      const original = table.items.find(i => i.id === detail.itemId);
      if (!original) return detail.name;
      const shareCount = original.consumedByIds.length;
      const qty = shareCount > 1 ? `1/${shareCount}x` : `${original.quantity}x`;
      return `${qty} ${detail.name}`;
    });
    const text = parts.join(', ');
    return table.serviceFeeEnabled && ps.serviceFeeCents > 0 ? `${text} + 10%` : text;
  }

  goHome(): void {
    const code = this.route.snapshot.paramMap.get('code')?.toUpperCase();
    const activeCode = this.tableService.currentTable()?.code;
    
    // Só limpa a mesa ativa se estiver visualizando ela (não é do histórico)
    if (activeCode && activeCode === code) {
      this.tableService.leaveCurrentTable();
    } else {
      // Limpa apenas a mesa de visualização (histórico)
      this.tableService.clearViewTable();
    }
    
    this.router.navigate(['/'], { replaceUrl: true });
  }

  shareTable(): void {
    const table = this.tableService.currentTable();
    const s = this.tableService.tableSummary();
    if (!table || !s) return;

    const total      = this.tableService.formatCentsToBrl(s.grandTotalCents);
    const count      = s.participants.length;

    const participantLines = s.participants
      .map(p => `  • ${p.name.split(' ')[0]}: ${this.tableService.formatCentsToBrl(p.totalCents)}`)
      .join('\n');

    const text = [
      `🧾 Comanda fechada — ${table.venueName}`,
      ``,
      `💰 Total da mesa: ${total}`,
      `👥 ${count} ${count === 1 ? 'pessoa' : 'pessoas'}:`,
      participantLines,
      ``,
      `Dividido sem dor de cabeça pelo SplitMate ✨`,
    ].join('\n');

    // Debug: verificar se share está disponível
    console.log('navigator.share exists:', typeof navigator.share === 'function');
    console.log('navigator.canShare exists:', typeof navigator.canShare === 'function');

    // Web Share API (iOS/Android nativo)
    if ('share' in navigator) {
      navigator.share({ text })
        .then(() => console.log('Share success'))
        .catch((err) => {
          console.log('Share error:', err.name, err.message);
          if (err.name !== 'AbortError') {
            this.copyToClipboard(text);
          }
        });
      return;
    }

    console.log('Share not available, using clipboard');
    this.copyToClipboard(text);
  }

  private copyToClipboard(text: string): void {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => this.notification.show('Resumo copiado para a área de transferência!'))
        .catch(() => this.fallbackCopy(text));
      return;
    }
    this.fallbackCopy(text);
  }

  private fallbackCopy(text: string): void {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      this.notification.show('Resumo copiado para a área de transferência!');
    } catch {
      this.notification.show('Não foi possível compartilhar.');
    }
  }

  saveToHistory(): void {
    this.notification.show('Em breve: histórico de comandas!', 'info');
  }
}
