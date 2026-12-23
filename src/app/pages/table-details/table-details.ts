import { Component, OnInit, OnDestroy, HostListener, inject, signal, computed, effect } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TableService } from '../../services/table.service';
import { HapticService } from '../../services/haptic.service';
import { NotificationService } from '../../services/notification.service';
import { LoadingService } from '../../services/loading.service';
import { Participant, Item } from '../../models/table.models';

export interface GroupedItem {
  id: string;
  name: string;
  priceCents: number;
  quantity: number;
  consumedByIds: string[];
  sourceIds: string[];
}

@Component({
  selector: 'app-table-details',
  templateUrl: './table-details.html',
  styleUrl: './table-details.css',
})
export class TableDetails implements OnInit, OnDestroy {
  private route    = inject(ActivatedRoute);
  private router   = inject(Router);
  tableService     = inject(TableService);
  private haptic   = inject(HapticService);
  private notification = inject(NotificationService);
  private loading  = inject(LoadingService);
  codeCopied = signal(false);
  filterMenuOpen = signal(false);
  selectedFilterId = signal<string>('all');
  loadFailed = signal(false);
  togglingFee = signal(false);

  readonly formattedDate = this.buildFormattedToday();

  table = this.tableService.currentTable;

  /** Verdadeiro quando o filtro ativo é o próprio participante */
  isViewingOwnPart = computed(() => {
    const filterId = this.selectedFilterId();
    if (filterId === 'all') return false;
    return filterId === this.tableService.currentParticipantId();
  });

  showRemoveModal  = signal(false);
  itemToRemove     = signal<string[]>([]);
  showCloseModal   = signal(false);
  pendingCloseForSelf = signal(false);
  pendingNewHostId = signal<string | null>(null);
  showTransferHostModal = signal(false);
  showItemsWarningModal = signal(false);

  // ─── Edição de item ───────────────────────────────────────────────────────
  showEditModal    = signal(false);
  editingItem      = signal<GroupedItem | null>(null);
  editName         = signal('');
  editPriceRaw     = signal('');
  editQuantity     = signal(1);
  editConsumerIds  = signal<string[]>([]);
  isSavingEdit     = signal(false);

  // ─── Gerenciar participantes ──────────────────────────────────────────────
  showManageParticipantsModal = signal(false);
  showLeaveTableModal         = signal(false);
  showHostLeaveModal          = signal(false);
  confirmRemoveId       = signal<string | null>(null);
  confirmTransferId     = signal<string | null>(null);
  confirmUnclaimId      = signal<string | null>(null);
  isRemovingParticipant       = signal(false);

  /** Participantes sem nenhum item atribuído (claimed ou não) */
  participantsWithoutItems = computed(() => {
    const table = this.table();
    if (!table) return [];
    const idsWithItems = new Set(table.items.flatMap(i => i.consumedByIds));
    return table.participants.filter(p => !idsWithItems.has(p.id));
  });

  /** Verdadeiro quando o usuário atual é o host da mesa */
  isCurrentUserHost = computed(() => {
    const myId = this.tableService.currentParticipantId();
    return this.table()?.participants.find(p => p.id === myId)?.isHost ?? false;
  });

  /** Participantes que podem receber o host (claimed e não é o usuário atual) */
  eligibleForHost = computed(() => {
    const myId = this.tableService.currentParticipantId();
    return (this.table()?.participants ?? []).filter(p =>
      p.claimed && !p.hasPaid && p.id !== myId
    );
  });

  private closedEffect = effect(() => {
    const closedCode = this.tableService.tableClosedCode();
    const currentCode = this.table()?.code;
    if (closedCode && closedCode === currentCode) {
      // replaceUrl: true — substitui a entrada no histórico, impedindo voltar com a seta
      this.router.navigate(['/table', closedCode, 'my-receipt'], { replaceUrl: true });
    }
  }, { allowSignalWrites: true });

  private removedEffect = effect(() => {
    if (this.tableService.wasRemovedFromTable()) {
      this.tableService.wasRemovedFromTable.set(false);
      this.tableService.leaveCurrentTable();
      this.notification.show('Você foi removido desta mesa', 'person_remove', 4000, '#E53935');
      this.router.navigate(['/'], { replaceUrl: true });
    }
  }, { allowSignalWrites: true });

  private unclaimedEffect = effect(() => {
    if (this.tableService.wasUnclaimedFromTable()) {
      this.tableService.wasUnclaimedFromTable.set(false);
      this.notification.show('Seu assento foi liberado. Escolha outro perfil.', 'swap_horiz', 4000);
      this.router.navigate(['/'], { replaceUrl: true });
    }
  }, { allowSignalWrites: true });

  private tableDeletedEffect = effect(() => {
    if (this.tableService.tableDeletedSignal()) {
      this.tableService.tableDeletedSignal.set(false);
      this.notification.show('A mesa foi encerrada pelo anfitrião', 'delete', 4000, '#E53935');
      this.router.navigate(['/'], { replaceUrl: true });
    }
  }, { allowSignalWrites: true });

  private _guardReady = false;

  // Guard: sem perfil na mesa, volta para home (com delay para evitar race condition)
  private noProfileEffect = effect(() => {
    const table = this.tableService.currentTable();
    const myId = this.tableService.currentParticipantId();
    if (this._guardReady && table && !myId) {
      this.router.navigate(['/'], { replaceUrl: true });
    }
  }, { allowSignalWrites: true });

  requestRemoveItem(sourceIds: string[]): void {
    this.itemToRemove.set(sourceIds);
    this.showRemoveModal.set(true);
  }

  async confirmRemoveItem(): Promise<void> {
    this.showRemoveModal.set(false);
    await this.onRemoveGroupedItem(this.itemToRemove());
    this.itemToRemove.set([]);
  }

  selectedFilterLabel = computed(() => {
    const filterId = this.selectedFilterId();
    if (filterId === 'all') return 'Todos';
    const person = this.table()?.participants.find((p) => p.id === filterId);
    if (!person) return 'Todos';
    return person.name.split(' ')[0]; // só o primeiro nome
  });

  visibleItems = computed(() => {
    const current = this.table();
    if (!current) return [];
    const filterId = this.selectedFilterId();
    if (filterId === 'all') return current.items;
    return current.items.filter((item) => item.consumedByIds.includes(filterId));
  });

  /** Itens agrupados por nome + preço + consumidores para exibição no cupom */
  groupedItems = computed(() => {
    const items = this.visibleItems();
    const map = new Map<string, GroupedItem>();

    for (const item of items) {
      const normalizedName = item.name.trim().toLowerCase().replace(/\s+/g, ' ');
      const key = `${normalizedName}|${item.priceCents}|${[...item.consumedByIds].sort().join(',')}`;
      const existing = map.get(key);

      if (existing) {
        existing.quantity += item.quantity;
        existing.sourceIds.push(item.id);
      } else {
        map.set(key, {
          id: item.id,
          name: item.name.trim(),
          priceCents: item.priceCents,
          quantity: item.quantity,
          consumedByIds: item.consumedByIds,
          sourceIds: [item.id],
        });
      }
    }

    return Array.from(map.values());
  });

  displayedSubtotalCents = computed(() => {
    const filterId = this.selectedFilterId();
    return this.visibleItems().reduce((sum, item) => {
      const fullItemCents = item.priceCents * item.quantity;
      if (filterId === 'all') return sum + fullItemCents;
      const splitCount = Math.max(1, item.consumedByIds.length);
      return sum + Math.round(fullItemCents / splitCount);
    }, 0);
  });

  displayedServiceFeeCents = computed(() => {
    const current = this.table();
    if (!current || !current.serviceFeeEnabled) return 0;
    return Math.round(this.displayedSubtotalCents() * 0.1);
  });

  displayedGrandTotalCents = computed(
    () => this.displayedSubtotalCents() + this.displayedServiceFeeCents()
  );

  fullTableTotalCents = computed(() => {
    const summary = this.tableService.tableSummary();
    if (summary) return summary.grandTotalCents;

    const current = this.table();
    if (!current) return 0;
    const subtotal = current.items.reduce(
      (sum, item) => sum + item.priceCents * item.quantity,
      0
    );
    const fee = current.serviceFeeEnabled ? Math.round(subtotal * 0.1) : 0;
    return subtotal + fee;
  });

  activeConsumersCount = computed(() => {
    const current = this.table();
    if (!current) return 0;
    const uniqueIds = new Set(current.items.flatMap((i) => i.consumedByIds));
    return uniqueIds.size > 0 ? uniqueIds.size : current.participants.length;
  });

  averagePerPersonCents = computed(() => {
    const count = Math.max(1, this.activeConsumersCount());
    return Math.round(this.fullTableTotalCents() / count);
  });

  ngOnInit(): void {
    // Reseta sinais de eventos para evitar falso positivo de sessão anterior
    this.tableService.wasUnclaimedFromTable.set(false);
    this.tableService.wasRemovedFromTable.set(false);
    this.tableService.tableDeletedSignal.set(false);
    
    // Ativa o guard após a sessão estar carregada
    setTimeout(() => { this._guardReady = true; }, 500);
    this.route.paramMap.subscribe(async (params) => {
      const code = params.get('code');
      if (!code) {
        this.router.navigate(['/']);
        return;
      }

      try {
        this.loadFailed.set(false);
        await this.tableService.loadTableByCode(code);
      } catch {
        this.loadFailed.set(true);
      }
    });
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.filterMenuOpen.set(false);
  }

  private buildFormattedToday(): string {
    const now = new Date();
    const weekday = now
      .toLocaleDateString('pt-BR', { weekday: 'short' })
      .replace('.', '');
    const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    const datePart = now.toLocaleDateString('pt-BR');
    return `${capitalized}, ${datePart}`;
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  goToAddItem(): void {
    const code = this.table()?.code;
    if (code) {
      this.router.navigate(['/table', code, 'add-item']);
    }
  }

  goToSummary(): void {
    const code = this.table()?.code;
    if (code) {
      this.router.navigate(['/table', code, 'summary']);
    }
  }

  openCloseMySelf(): void {
    // Se há participantes elegíveis, precisa transferir o host antes
    if (this.isCurrentUserHost() && this.eligibleForHost().length > 0) {
      this.pendingCloseForSelf.set(true);
      this.showTransferHostModal.set(true);
      return;
    }
    this.pendingCloseForSelf.set(true);
    this.showCloseModal.set(true);
  }

  openCloseModal(): void {
    if (this.selectedFilterId() !== 'all' && this.isCurrentUserHost() && this.eligibleForHost().length > 0) {
      this.showTransferHostModal.set(true);
      return;
    }
    // Avisa se há participantes sem itens (apenas ao fechar a mesa toda)
    if (this.selectedFilterId() === 'all' && this.participantsWithoutItems().length > 0) {
      this.showItemsWarningModal.set(true);
      return;
    }
    this.showCloseModal.set(true);
  }

  async confirmTransferAndClose(newHostId: string): Promise<void> {
    this.showTransferHostModal.set(false);
    if (this.pendingCloseForSelf()) {
      // Só armazena o novo host — a transferência acontece ao confirmar no próximo modal
      this.pendingNewHostId.set(newHostId);
      this.showCloseModal.set(true);
    } else {
      // Fluxo "fechar para todos": transfere imediatamente e abre confirmação
      await this.tableService.transferHost(newHostId);
      this.showCloseModal.set(true);
    }
  }

  ngOnDestroy(): void {
    this.closedEffect.destroy();
    this.removedEffect.destroy();
    this.unclaimedEffect.destroy();
    this.tableDeletedEffect.destroy();
    this.noProfileEffect.destroy();
  }

  async confirmClose(): Promise<void> {
    this.showCloseModal.set(false);
    this.haptic.warning();
    const code = this.table()?.code;

    // Se o host escolheu "Fechar Minha Parte", troca o filtro agora
    if (this.pendingCloseForSelf()) {
      this.pendingCloseForSelf.set(false);
      const newHostId = this.pendingNewHostId();
      this.pendingNewHostId.set(null);
      if (newHostId) {
        await this.tableService.transferHost(newHostId);
      }
      // Auto-paga ao confirmar fechar a própria parte
      await this.tableService.payForSelf();
      if (code) this.router.navigate(['/table', code, 'my-receipt'], { replaceUrl: true });
      return;
    }

    if (this.selectedFilterId() === 'all') {
      // Host fechando para todos - usa loading global
      await this.loading.wrap(async () => {
        await this.tableService.payForSelf();
        await this.tableService.closeTable();
      });
    } else {
      // Usuário fecha a própria parte → auto-paga e vai para my-receipt
      await this.tableService.payForSelf();
      if (code) this.router.navigate(['/table', code, 'my-receipt'], { replaceUrl: true });
    }
  }

  toggleFilterMenu(event: Event): void {
    event.stopPropagation();
    this.filterMenuOpen.update((open) => !open);
  }

  selectFilter(participantId: string): void {
    this.selectedFilterId.set(participantId);
    this.filterMenuOpen.set(false);
  }

  async copyRoomCode(): Promise<void> {
    const code = this.table()?.code;
    if (!code) return;

    try {
      await navigator.clipboard?.writeText(code);
      this.codeCopied.set(true);
      setTimeout(() => this.codeCopied.set(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  }

  async onToggleServiceFee(): Promise<void> {
    const current = this.table();
    if (!current || this.togglingFee()) return;

    this.haptic.light();
    this.togglingFee.set(true);
    try {
      await this.tableService.toggleServiceFee(!current.serviceFeeEnabled);
    } finally {
      this.togglingFee.set(false);
    }
  }

  async onRemoveItem(itemId: string): Promise<void> {
    await this.tableService.removeItem(itemId);
  }

  async onRemoveGroupedItem(sourceIds: string[]): Promise<void> {
    for (const id of sourceIds) {
      await this.tableService.removeItem(id);
    }
  }

  openEditItem(item: GroupedItem): void {
    this.editingItem.set(item);
    this.editName.set(item.name);
    this.editPriceRaw.set(this.formatPriceInput((item.priceCents / 100).toFixed(2).replace('.', '')));
    this.editQuantity.set(item.quantity);
    this.editConsumerIds.set([...item.consumedByIds]);
    this.showEditModal.set(true);
  }

  toggleEditConsumer(id: string): void {
    const list = this.editConsumerIds();
    this.editConsumerIds.set(
      list.includes(id) ? list.filter(i => i !== id) : [...list, id]
    );
  }

  isEditConsumerSelected(id: string): boolean {
    return this.editConsumerIds().includes(id);
  }

  formatPriceInput(rawValue: string): string {
    // Remove tudo que não é dígito
    const digits = rawValue.replace(/\D/g, '');
    if (!digits) return 'R$ 0,00';
    // Trata os últimos 2 dígitos como centavos
    const cents = parseInt(digits, 10);
    const reais = Math.floor(cents / 100);
    const centsPart = (cents % 100).toString().padStart(2, '0');
    return `R$ ${reais.toLocaleString('pt-BR')},${centsPart}`;
  }

  onEditPriceInput(rawValue: string): void {
    this.editPriceRaw.set(this.formatPriceInput(rawValue));
  }

  editPriceCents = computed(() => {
    const cleaned = this.editPriceRaw()
      .replace(/[^\d]/g, '');
    const cents = parseInt(cleaned || '0', 10);
    return cents;
  });

  canSaveEdit = computed(() =>
    this.editName().trim().length > 0
    && this.editPriceCents() > 0
    && this.editConsumerIds().length > 0
  );

  editableParticipants = computed(() => this.table()?.participants ?? []);

  decrementEditQty(): void { this.editQuantity.update(q => Math.max(1, q - 1)); }
  incrementEditQty(): void { this.editQuantity.update(q => q + 1); }

  async saveEditItem(): Promise<void> {
    const item = this.editingItem();
    if (!item || !this.canSaveEdit() || this.isSavingEdit()) return;

    this.isSavingEdit.set(true);
    this.showEditModal.set(false);

    try {
      const updates = {
        name:          this.editName().trim(),
        priceCents:    this.editPriceCents(),
        quantity:      this.editQuantity(),
        consumedByIds: this.editConsumerIds(),
      };

      for (const sourceId of item.sourceIds) {
        await this.tableService.updateItem(sourceId, updates);
      }
    } catch {
      // erro silencioso
    } finally {
      this.isSavingEdit.set(false);
      this.editingItem.set(null);
    }
  }

  getItemDisplayPriceCents(item: GroupedItem): number {
    const fullItemCents = item.priceCents * item.quantity;
    const filterId = this.selectedFilterId();
    if (filterId === 'all') return fullItemCents;
    const splitCount = Math.max(1, item.consumedByIds.length);
    return Math.round(fullItemCents / splitCount);
  }

  getItemShareCents(item: GroupedItem): number {
    return Math.round(item.priceCents / Math.max(1, item.consumedByIds.length));
  }

  getParticipantAvatar(_person: Participant): null { return null; }

  getParticipantById(id: string): Participant | undefined {
    return this.table()?.participants.find((p) => p.id === id);
  }

  getParticipantInitial(id: string): string {
    const person = this.getParticipantById(id);
    return person ? person.name.charAt(0).toUpperCase() : '?';
  }

  getParticipantName(id: string): string {
    return this.getParticipantById(id)?.name ?? 'Participante';
  }

  getParticipantColor(participantId: string): string {
    const participant = this.table()?.participants.find(p => p.id === participantId);
    return participant?.color ?? '#817CF7';
  }

  getTextColorForBg(hexColor: string): string {
    // Calcula luminância e retorna branco ou preto para melhor contraste
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const luminance = (r * 299 + g * 587 + b * 114) / 1000;
    return luminance > 150 ? '#111111' : '#FFFFFF';
  }

  // Mantido para compatibilidade com manage-avatar-circle que usa CSS class
  getParticipantToneClass(_participantId: string): string { return ''; }

  // ─── Gerenciar participantes ──────────────────────────────────────────────

  async transferHostFromModal(newHostId: string): Promise<void> {
    this.haptic.medium();
    await this.tableService.transferHost(newHostId);
    this.closeManageParticipants();
  }

  async unclaimParticipantFromModal(participantId: string): Promise<void> {
    this.haptic.light();
    await this.tableService.unclaimParticipantById(participantId);
  }

  openManageParticipants(): void {
    this.showManageParticipantsModal.set(true);
    this.confirmRemoveId.set(null);
  }

  closeManageParticipants(): void {
    this.showManageParticipantsModal.set(false);
    this.confirmRemoveId.set(null);
  }

  async leaveTable(): Promise<void> {
    this.showLeaveTableModal.set(false);
    await this.tableService.leaveAndRemoveSelf();
    this.router.navigate(['/'], { replaceUrl: true });
  }

  handleLeaveClick(): void {
    if (this.isCurrentUserHost()) {
      this.showHostLeaveModal.set(true);
    } else {
      this.showLeaveTableModal.set(true);
    }
  }

  async transferHostAndLeave(newHostId: string): Promise<void> {
    this.showHostLeaveModal.set(false);
    await this.tableService.transferHost(newHostId);
    this.tableService.leaveCurrentTable();
    this.router.navigate(['/'], { replaceUrl: true });
  }

  async deleteTableAndLeave(): Promise<void> {
    this.showHostLeaveModal.set(false);
    await this.tableService.deleteTable();
    this.router.navigate(['/'], { replaceUrl: true });
  }

  askConfirmRemove(participantId: string): void {
    this.haptic.light();
    this.confirmRemoveId.set(participantId);
  }

  cancelConfirmRemove(): void {
    this.confirmRemoveId.set(null);
  }

  async executeRemoveParticipant(): Promise<void> {
    const id = this.confirmRemoveId();
    if (!id || this.isRemovingParticipant()) return;

    this.isRemovingParticipant.set(true);
    this.haptic.medium();

    try {
      await this.tableService.removeParticipant(id);
      this.confirmRemoveId.set(null);
      this.haptic.success();

      // Se o filtro estava neste participante, reseta para "todos"
      if (this.selectedFilterId() === id) {
        this.selectedFilterId.set('all');
      }
    } catch {
      this.haptic.error();
    } finally {
      this.isRemovingParticipant.set(false);
    }
  }
}
