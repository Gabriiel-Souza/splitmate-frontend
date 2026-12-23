import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { Table } from '../../models/table.models';
import { TableService } from '../../services/table.service';
import { HistoryService, TableHistoryEntry } from '../../services/history.service';
import { ProfileService } from '../../services/profile.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private router = inject(Router);
  tableService = inject(TableService);
  historyService = inject(HistoryService);
  profileService = inject(ProfileService);

  // Resumo de gastos
  totalSpentCents = computed(() => {
    return this.historyService.history().reduce((sum, entry) => sum + (entry.myTotalCents || entry.totalCents), 0);
  });

  totalTables = computed(() => this.historyService.history().length);

  averagePerTableCents = computed(() => {
    const total = this.totalTables();
    if (total === 0) return 0;
    return Math.round(this.totalSpentCents() / total);
  });

  lastTable = computed(() => {
    const history = this.historyService.history();
    return history.length > 0 ? history[0] : null;
  });

  // Join Modal
  showJoinModal = signal(false);
  joinStep = signal<'code' | 'claim' | 'confirm' | 'color'>('code');
  joinCode = signal('');
  previewTable = signal<Table | null>(null);
  showNewGuestInput = signal(false);
  guestName = signal('');
  joinError = signal<string | null>(null);
  isJoining = signal(false);
  pendingAction = signal<'create' | 'join' | null>(null);
  confirmingParticipant = signal<{ id: string; name: string } | null>(null);
  selectedColor = signal<string | null>(null);

  usedColors = computed(() => {
    const myId = this.tableService.currentParticipantId();
    return new Set(
      (this.previewTable()?.participants ?? [])
        .filter(p => p.claimed && p.id !== myId)
        .map(p => p.color)
    );
  });

  readonly COLOR_PALETTE = [
    '#817CF7','#52D56A','#c92d28','#EBE260',
    '#60B4EB','#EB8C60','#F472B6','#34D399',
    '#F59E0B','#6366F1','#EC4899','#10B981',
    '#1E1E1E','#EF4444','#3B82F6','#F97316',
    '#14B8A6','#22D3EE','#84CC16','#E879F9',
  ];

  // Transfer host before leave
  showTransferBeforeLeaveModal = signal(false);
  isSwitchingProfile = signal(false);

  eligibleForHostBeforeLeave = computed(() => {
    const myId = this.tableService.currentParticipantId();
    return (this.tableService.currentTable()?.participants ?? [])
      .filter(p => p.claimed && !p.isHost && p.id !== myId);
  });

  isCurrentUserHost = computed(() => {
    const myId = this.tableService.currentParticipantId();
    return this.tableService.currentTable()?.participants
      .find(p => p.id === myId)?.isHost ?? false;
  });

  readonly currentDayTime = (() => {
    const now = new Date();
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const day = days[now.getDay()];
    const date = now.getDate();
    const month = months[now.getMonth()];
    return `${day}, ${date} de ${month}`;
  })();

  activeTableTotalCents = computed(() => {
    const summary = this.tableService.tableSummary();
    if (summary) return summary.grandTotalCents;
    const table = this.tableService.currentTable();
    if (!table) return 0;
    return table.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  });

  activeUserShareCents = computed(() => {
    const summary = this.tableService.tableSummary();
    const myId = this.tableService.currentParticipantId();
    if (summary && myId) {
      const mine = summary.participants.find(p => p.participantId === myId);
      if (mine) return mine.totalCents;
    }
    const table = this.tableService.currentTable();
    if (!table) return 0;
    return Math.round(this.activeTableTotalCents() / Math.max(1, table.participants.length));
  });

  lastItem = computed(() => {
    const table = this.tableService.currentTable();
    if (!table || table.items.length === 0) return null;
    return table.items[table.items.length - 1];
  });

  readonly avatarShapes = ['clover', 'blob', 'clover', 'blob'];
  readonly avatarColors = ['#FFD600', '#4ADE80', '#FFFFFF', '#111111'];
  readonly avatarTextColors = ['#111111', '#111111', '#111111', '#FFFFFF'];

  getParticipantColor(participantId: string): string {
    const p = this.tableService.currentTable()?.participants.find(x => x.id === participantId);
    return p?.color ?? '#817CF7';
  }

  ngOnInit(): void {
    this.tableService.restoreActiveTable();
  }

  goToProfile(): void {
    this.router.navigate(['/profile']);
  }

  openActiveTable(): void {
    const code = this.tableService.currentTable()?.code;
    if (code) this.router.navigate(['/table', code]);
  }

  handleCreateClick(): void {
    if (this.tableService.currentTable()) { this.pendingAction.set('create'); return; }
    this.router.navigate(['/new-table']);
  }

  handleJoinClick(): void {
    if (this.tableService.currentTable()) { this.pendingAction.set('join'); return; }
    this.openJoinModal();
  }

  leaveTableNow(): void {
    this.tableService.leaveCurrentTable();
  }

  showLeaveConfirmModal = signal(false);

  async switchProfile(): Promise<void> {
    const table = this.tableService.currentTable();
    if (!table) return;
    // Abre o picker sem chamar unclaimSeat — só muda se o usuário realmente trocar
    this.isSwitchingProfile.set(true);
    this.previewTable.set(table);
    this.joinStep.set('claim');
    this.showNewGuestInput.set(false);
    this.joinError.set(null);
    this.showJoinModal.set(true);
  }
  cancelPendingAction(): void { this.pendingAction.set(null); }

  async confirmLeaveAndProceed(): Promise<void> {
    // Se for host e houver outros participantes, pede transferência primeiro
    if (this.isCurrentUserHost() && this.eligibleForHostBeforeLeave().length > 0) {
      this.showTransferBeforeLeaveModal.set(true);
      return;
    }
    await this.tableService.unclaimSeat();
    this.tableService.leaveCurrentTable();
    const next = this.pendingAction();
    this.pendingAction.set(null);
    if (next === 'create') this.router.navigate(['/new-table']);
    else if (next === 'join') this.openJoinModal();
  }

  async confirmTransferAndLeave(newHostId: string): Promise<void> {
    this.showTransferBeforeLeaveModal.set(false);
    await this.tableService.transferHost(newHostId);
    await this.tableService.unclaimSeat();
    this.tableService.leaveCurrentTable();
    const next = this.pendingAction();
    this.pendingAction.set(null);
    if (next === 'create') this.router.navigate(['/new-table']);
    else if (next === 'join') this.openJoinModal();
  }

  openJoinModal(): void {
    this.joinStep.set('code');
    this.joinCode.set('');
    this.previewTable.set(null);
    this.showNewGuestInput.set(false);
    this.guestName.set('');
    this.joinError.set(null);
    this.showJoinModal.set(true);
  }

  closeJoinModal(): void {
    this.showJoinModal.set(false);
    this.isSwitchingProfile.set(false);
  }

  backToCodeStep(): void {
    this.joinStep.set('code');
    this.previewTable.set(null);
    this.showNewGuestInput.set(false);
    this.joinError.set(null);
  }

  async lookupTableForJoin(): Promise<void> {
    const code = this.joinCode().trim().toUpperCase();
    if (code.length !== 4) { this.joinError.set('Digite o código de 4 letras da mesa.'); return; }
    this.isJoining.set(true);
    this.joinError.set(null);
    try {
      const table = await this.tableService.fetchTablePreview(code);
      if (table.isSessionEnded) { this.joinError.set('Esta sessão foi encerrada pelo anfitrião.'); return; }

      // Auto-join: se o usuário tem nome no perfil e não está na lista, vai direto para seleção de cor
      const profileName = this.profileService.name();
      const isInList = table.participants.some(
        p => p.name.toLowerCase() === profileName.toLowerCase()
      );

      if (profileName && !isInList) {
        this.previewTable.set(table);
        this.guestName.set(profileName);
        this.confirmingParticipant.set(null);
        this.selectedColor.set(null);
        this.joinStep.set('color');
        return;
      }

      this.previewTable.set(table);
      this.joinStep.set('claim');
      this.showNewGuestInput.set(!table.participants.some(p => !p.claimed));
    } catch {
      this.joinError.set('Mesa não encontrada. Confira o código de 4 letras.');
    } finally {
      this.isJoining.set(false);
    }
  }

  async claimExistingParticipant(participantId: string): Promise<void> {
    const table = this.previewTable();
    if (!table) return;
    // Se clicou no próprio assento atual, vai direto para a mesa
    if (this.isSwitchingProfile() && participantId === this.tableService.currentParticipantId()) {
      this.showJoinModal.set(false);
      this.isSwitchingProfile.set(false);
      this.router.navigate(['/table', table.code]);
      return;
    }
    const participant = table.participants.find(p => p.id === participantId);
    if (!participant) return;
    this.confirmingParticipant.set({ id: participant.id, name: participant.name });
    this.joinStep.set('confirm');
  }

  cancelConfirm(): void {
    this.confirmingParticipant.set(null);
    this.joinStep.set('claim');
  }

  async confirmAndClaim(): Promise<void> {
    // Vai para seleção de cor antes de entrar
    this.selectedColor.set(null);
    this.joinStep.set('color');
  }

  async finalizeClaimWithColor(): Promise<void> {
    const p = this.confirmingParticipant();
    const table = this.previewTable();
    if (!p || !table || this.selectedColor() === null) return;
    this.isJoining.set(true);
    this.joinError.set(null);
    try {
      if (this.isSwitchingProfile()) {
        await this.tableService.unclaimSeat();
      }
      await this.tableService.claimSeat(table.code, p.id, this.selectedColor()!);
      this.isSwitchingProfile.set(false);
      this.showJoinModal.set(false);
      this.router.navigate(['/table', table.code]);
    } catch {
      this.joinError.set('Não foi possível entrar. Tente novamente.');
    } finally {
      this.isJoining.set(false);
    }
  }

  async submitNewParticipantJoin(): Promise<void> {
    const name = this.guestName().trim();
    if (!name) return;
    // Vai para seleção de cor antes de entrar
    this.selectedColor.set(null);
    this.joinStep.set('color');
  }

  async finalizeNewJoinWithColor(): Promise<void> {
    const name = this.guestName().trim();
    const table = this.previewTable();
    if (!name || !table || this.selectedColor() === null) return;
    this.isJoining.set(true);
    this.joinError.set(null);
    try {
      if (this.isSwitchingProfile()) {
        await this.tableService.unclaimSeat();
      }
      await this.tableService.joinTableAsNew(table.code, name, this.selectedColor()!);
      this.isSwitchingProfile.set(false);
      this.showJoinModal.set(false);
      this.router.navigate(['/table', table.code]);
    } catch {
      this.joinError.set('Não foi possível entrar. Tente novamente.');
    } finally {
      this.isJoining.set(false);
    }
  }

  // ─── Histórico ─────────────────────────────────────────────────────────────

  formatHistoryDate(isoDate: string): string {
    const date = new Date(isoDate);
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const day = days[date.getDay()];
    const dayNum = date.getDate().toString().padStart(2, '0');
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const month = months[date.getMonth()];
    return `${day}, ${dayNum} ${month}`;
  }

  readonly historyAvatarColors = ['#817CF7', '#52D56A', '#FFD600', '#EB8C60', '#60B4EB'];

  getHistoryAvatarColor(index: number): string {
    return this.historyAvatarColors[index % this.historyAvatarColors.length];
  }

  getAvatarSlots(count: number): number[] {
    return Array(Math.min(count, 3)).fill(0);
  }

  getAvatarInitial(entry: TableHistoryEntry, index: number): string {
    // Primeira bolinha: inicial do participante atual
    if (index === 0 && entry.participantName) {
      return entry.participantName.charAt(0).toUpperCase();
    }
    return '';
  }

  async openHistoryEntry(entry: TableHistoryEntry): Promise<void> {
    try {
      const table = await this.tableService.fetchTablePreview(entry.code);
      if (table) {
        this.router.navigate(['/table', entry.code, 'summary']);
      }
    } catch {
      // Mesa não existe mais no banco, remove do histórico
      this.historyService.removeEntry(entry.code);
    }
  }

  async shareApp(): Promise<void> {
    const shareData = {
      title: 'SplitMate',
      text: 'Dividir a conta ficou muito mais fácil! Usa o SplitMate comigo 🍻',
      url: 'https://splitmate.vercel.app',
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
      }
    } catch {
      // Usuário cancelou ou não suportado
    }
  }

  formatRelativeDate(isoDate: string): string {
    const date = new Date(isoDate);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Hoje';
    if (diffDays === 1) return 'Ontem';
    if (diffDays < 7) return `Há ${diffDays} dias`;
    if (diffDays < 30) return `Há ${Math.floor(diffDays / 7)} semana${Math.floor(diffDays / 7) > 1 ? 's' : ''}`;
    return this.formatHistoryDate(isoDate);
  }
}
