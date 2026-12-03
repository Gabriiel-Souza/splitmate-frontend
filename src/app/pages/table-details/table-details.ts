import { Component, OnInit, OnDestroy, HostListener, inject, signal, computed, effect } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TableService } from '../../services/table.service';
import { HapticService } from '../../services/haptic.service';
import { NotificationService } from '../../services/notification.service';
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

  readonly userAvatarUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAqyQvNzkLu8B1pcW4rk_0kHZw1dSY-H7VsgV6fvyO5PeWBykDmux-bmSknnW168FY5Jycm0hkNEGHDAbZpuvy8wPFjlFtTQmxGYzwTIshOilLs-M_vDuNSbbnlepm9tqzoeQbrADN5iTFWtK6rm-sou-pVa8TGDBHL1PZAoQ0k7dCsDoCv3LclrpM_FCmvUs-qjMUstpgzmfHrShur0GataokJZUln3COP3VraubU';

  readonly heroBgUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDcbt051Vngchklg_LQspG5pH5ftNEWhTSTFZY8yRytylC4Mg0XTGDUzJjiSXyJIEjO202OKONlJgeCoGabZN5x8wa0iRJcw4n6bAdCrjEzcaGwKSzFfDjLaGGQ6Vi2tz1ZAcivo8iUFcZTRiDfOBjO-3chcH_yenl2cBRSnTztcHNiYkx6q9h6FDcfDmiO4fccKbKjtYI3KgIRZ2gF9U1HK6y_6YWGRiqXnrIrhsc';

  private readonly knownAvatars: Record<string, string> = {
    'Gabriel Rocha':
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAZ7raX36IMRT3To4Gu85U5-vf2GgK3jkYWHPY3WuH7VLHFMLjxvVeloNfHlXYMVQpw1TbcqRI_Z_GTW5kyMC58phL4zgVj-rIN8sDKNMUVtFoFBLMU7ZPJYfgnLzzvCzzLtdh5NDfB8_FKXV6XV7YilC4F_lg2YdPbFi_KdNB7AQ3CK-_4cnRXncCHZV8wYkuJNlS0bYGDVXxSavF3AYwg1Fx_9uUcXYikV-PlBY0',
    Gabriel:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAZ7raX36IMRT3To4Gu85U5-vf2GgK3jkYWHPY3WuH7VLHFMLjxvVeloNfHlXYMVQpw1TbcqRI_Z_GTW5kyMC58phL4zgVj-rIN8sDKNMUVtFoFBLMU7ZPJYfgnLzzvCzzLtdh5NDfB8_FKXV6XV7YilC4F_lg2YdPbFi_KdNB7AQ3CK-_4cnRXncCHZV8wYkuJNlS0bYGDVXxSavF3AYwg1Fx_9uUcXYikV-PlBY0',
    'Douglas Silva':
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDGpb2WgoBTHJVEK5F-f0V_tUlYybd0vLjLcPYo7YdFUrwrrFtsPfj9y4NI6BErtc7aJlzls1YX8G7ovmWnSNPFJk-4T32piW0DLz_PjaydylcLnH8zHtnzy-T3mR_oxuKB7rtpRaNtywB1TLEeWPlCVsIgpkYOcHu_q8wOM5YWZx0U1WodH6oSBTEFPg5NmYkQUbEesspc5Dv9VK884jpLPePSn1_QBFeRC0p22Zc',
    Douglas:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDGpb2WgoBTHJVEK5F-f0V_tUlYybd0vLjLcPYo7YdFUrwrrFtsPfj9y4NI6BErtc7aJlzls1YX8G7ovmWnSNPFJk-4T32piW0DLz_PjaydylcLnH8zHtnzy-T3mR_oxuKB7rtpRaNtywB1TLEeWPlCVsIgpkYOcHu_q8wOM5YWZx0U1WodH6oSBTEFPg5NmYkQUbEesspc5Dv9VK884jpLPePSn1_QBFeRC0p22Zc',
    'Vinicius Lima':
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBPT_FL-rKoRXznPHEBP5A-4WPceTquloWjcbaG-oMl6lII6MTPWeFa-QfcSpI_-Bzfcb4OjeX0wVttCWkjqE0izI847fZ75H9kTic0s84xYDjPRDyOTx3OLinIqkG2FKL8ghZWczJ4ABvxUz4qqB-2SVD6zDc6lHE9bfSfKMBR4-ngpVuoizGjUCUDdKIyhvjQQYzrK7roXDSBuDEs4sm_D2y85PODMbm1gC0k72M',
    Vinicius:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBPT_FL-rKoRXznPHEBP5A-4WPceTquloWjcbaG-oMl6lII6MTPWeFa-QfcSpI_-Bzfcb4OjeX0wVttCWkjqE0izI847fZ75H9kTic0s84xYDjPRDyOTx3OLinIqkG2FKL8ghZWczJ4ABvxUz4qqB-2SVD6zDc6lHE9bfSfKMBR4-ngpVuoizGjUCUDdKIyhvjQQYzrK7roXDSBuDEs4sm_D2y85PODMbm1gC0k72M',
    'Isabella Mendes':
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDvFJZm6pzonjO4Z4k9uj8MRXnbjeTh_W2-KXUrNlQBKXVbU1rcdGS9UWqSkMlDspw5I9DbkR8GzfBBDInJi0glcLzbzjYiC0ThhOSMZeBheCN2Y0rf6SxbUFP7uZeggtahul7eyLggU_Pwdp6oTHqifWXWsSeeqMTyWkXmUUk-R3TpWEtn7pymWRuATl7amULbNoyUFF5-a9h-Vg0DLaIb8Iz5dZv6qgIVQYiJLrw',
    Isabella:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDvFJZm6pzonjO4Z4k9uj8MRXnbjeTh_W2-KXUrNlQBKXVbU1rcdGS9UWqSkMlDspw5I9DbkR8GzfBBDInJi0glcLzbzjYiC0ThhOSMZeBheCN2Y0rf6SxbUFP7uZeggtahul7eyLggU_Pwdp6oTHqifWXWsSeeqMTyWkXmUUk-R3TpWEtn7pymWRuATl7amULbNoyUFF5-a9h-Vg0DLaIb8Iz5dZv6qgIVQYiJLrw',
  };

  userAvatarFailed = signal(false);
  failedAvatarIds = signal<Record<string, boolean>>({});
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
  confirmRemoveId             = signal<string | null>(null);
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
    return (this.table()?.participants ?? []).filter(p => p.claimed && p.id !== myId);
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
    await this.tableService.transferHost(newHostId);
    this.showCloseModal.set(true);
  }

  ngOnDestroy(): void {
    this.closedEffect.destroy();
    this.removedEffect.destroy();
  }

  async confirmClose(): Promise<void> {
    this.showCloseModal.set(false);
    this.haptic.warning();
    const code = this.table()?.code;
    if (this.selectedFilterId() === 'all') {
      // Host fecha a mesa para todos → socket tableClosed redireciona
      await this.tableService.closeTable();
    } else {
      // Usuário fecha a própria parte → vai para my-receipt para revisar e confirmar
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
    this.editPriceRaw.set((item.priceCents / 100).toFixed(2).replace('.', ','));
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

  editPriceCents = computed(() => {
    const cleaned = this.editPriceRaw()
      .replace(/[^\d,\.]/g, '').replace('.', '').replace(',', '.');
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : Math.round(parsed * 100);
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
        consumedByIds: this.editConsumerIds(),
      };

      // Para itens agrupados, atualiza cada um mantendo suas quantidades
      for (const sourceId of item.sourceIds) {
        const originalItem = this.table()?.items.find(i => i.id === sourceId);
        await this.tableService.updateItem(sourceId, {
          ...updates,
          quantity: originalItem?.quantity ?? 1,
        });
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

  getParticipantAvatar(person: Participant): string | null {
    if (this.failedAvatarIds()[person.id]) return null;
    return this.knownAvatars[person.name] ?? null;
  }

  markAvatarFailed(participantId: string): void {
    this.failedAvatarIds.update((prev) => ({ ...prev, [participantId]: true }));
  }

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

  getParticipantToneClass(participantId: string): string {
    const list = this.table()?.participants ?? [];
    const index = list.findIndex((p) => p.id === participantId);
    const tones = ['tone-purple', 'tone-green', 'tone-red', 'tone-yellow'];
    return tones[Math.max(0, index) % tones.length];
  }

  // ─── Gerenciar participantes ──────────────────────────────────────────────

  openManageParticipants(): void {
    this.showManageParticipantsModal.set(true);
    this.confirmRemoveId.set(null);
  }

  closeManageParticipants(): void {
    this.showManageParticipantsModal.set(false);
    this.confirmRemoveId.set(null);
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
