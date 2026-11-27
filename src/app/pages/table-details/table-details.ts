import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TableService } from '../../services/table.service';
import { Item, ParticipantSummary } from '../../models/table.models';

@Component({
  selector: 'app-table-details',
  templateUrl: './table-details.html',
  styleUrl: './table-details.css',
})
export class TableDetails implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  tableService = inject(TableService);

  selectedFilter = signal<string>('all');
  copiedCode = signal(false);
  copiedSummary = signal(false);

  showAddParticipantModal = signal(false);
  newParticipantName = signal('');

  showSummaryModal = signal(false);

  table = this.tableService.currentTable;
  summary = this.tableService.tableSummary;

  // Filtered items based on 'all' or a specific participantId
  visibleItems = computed(() => {
    const currentTable = this.table();
    const filter = this.selectedFilter();
    if (!currentTable) return [];
    if (filter === 'all') return currentTable.items;

    return currentTable.items.filter((item) => item.consumedByIds.includes(filter));
  });

  // Computes individual summaries even before the first WebSocket broadcast
  participantSummaries = computed<ParticipantSummary[]>(() => {
    const serverSummary = this.summary();
    if (serverSummary) return serverSummary.participants;

    const currentTable = this.table();
    if (!currentTable) return [];

    return currentTable.participants.map((participant) => {
      let subtotalCents = 0;
      const consumedItems = [];

      for (const item of currentTable.items) {
        if (item.consumedByIds.includes(participant.id)) {
          const splitCount = item.consumedByIds.length;
          const baseShare = Math.floor(item.priceCents / splitCount);
          const remainder = item.priceCents % splitCount;
          const index = item.consumedByIds.indexOf(participant.id);
          const shareCents = baseShare + (index < remainder ? 1 : 0);

          subtotalCents += shareCents;
          consumedItems.push({
            itemId: item.id,
            name: item.name,
            quantity: item.quantity,
            shareCents,
          });
        }
      }

      const serviceFeeCents = currentTable.serviceFeeEnabled
        ? Math.round(subtotalCents * 0.1)
        : 0;

      return {
        participantId: participant.id,
        name: participant.name,
        subtotalCents,
        serviceFeeCents,
        totalCents: subtotalCents + serviceFeeCents,
        consumedItems,
      };
    });
  });

  displayedTotalCents = computed(() => {
    const filter = this.selectedFilter();
    const list = this.participantSummaries();

    if (filter === 'all') {
      return list.reduce((acc, p) => acc + p.totalCents, 0);
    }

    return list.find((p) => p.participantId === filter)?.totalCents ?? 0;
  });

  async ngOnInit(): Promise<void> {
    const routeCode = this.route.snapshot.paramMap.get('code')?.toUpperCase();
    if (!routeCode) {
      this.router.navigate(['/']);
      return;
    }

    const activeTable = this.table();
    if (!activeTable || activeTable.code !== routeCode) {
      try {
        await this.tableService.joinTable(routeCode);
      } catch {
        this.router.navigate(['/']);
      }
    }
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  goToAddItem(): void {
    const code = this.table()?.code;
    if (!code) return;
    this.router.navigate(['/table', code, 'add-item']);
  }

  async copyRoomCode(): Promise<void> {
    const code = this.table()?.code;
    if (!code) return;

    await navigator.clipboard.writeText(code);
    this.copiedCode.set(true);
    setTimeout(() => this.copiedCode.set(false), 2000);
  }

  openAddParticipant(): void {
    this.newParticipantName.set('');
    this.showAddParticipantModal.set(true);
  }

  closeAddParticipant(): void {
    this.showAddParticipantModal.set(false);
  }

  async submitParticipant(): Promise<void> {
    const name = this.newParticipantName().trim();
    if (!name) return;

    await this.tableService.addParticipant(name);
    this.showAddParticipantModal.set(false);
  }

  async onToggleServiceFee(event: Event): Promise<void> {
    const checked = (event.target as HTMLInputElement).checked;
    await this.tableService.toggleServiceFee(checked);
  }

  async deleteItem(itemId: string): Promise<void> {
    await this.tableService.removeItem(itemId);
  }

  getConsumersLabel(item: Item): string {
    const participants = this.table()?.participants ?? [];
    if (item.consumedByIds.length === participants.length && participants.length > 1) {
      return 'Mesa toda';
    }

    return item.consumedByIds
      .map((id) => participants.find((p) => p.id === id)?.name ?? '')
      .filter(Boolean)
      .join(', ');
  }

  getItemDisplayPriceCents(item: Item): number {
    const filter = this.selectedFilter();
    if (filter === 'all') return item.priceCents;

    const splitCount = item.consumedByIds.length;
    const index = item.consumedByIds.indexOf(filter);
    if (index === -1 || splitCount === 0) return 0;

    const baseShare = Math.floor(item.priceCents / splitCount);
    const remainder = item.priceCents % splitCount;
    return baseShare + (index < remainder ? 1 : 0);
  }

  async copyFormattedBill(): Promise<void> {
    const currentTable = this.table();
    if (!currentTable) return;

    const lines = [
      `🧾 *SplitMate — ${currentTable.venueName}* (Sala: ${currentTable.code})`,
      currentTable.serviceFeeEnabled ? '✅ Com 10% de serviço' : '❌ Sem taxa de serviço',
      '',
      ...this.participantSummaries().map(
        (p) => `• *${p.name}*: ${this.tableService.formatCentsToBrl(p.totalCents)}`
      ),
      '',
      `*Total da Mesa: ${this.tableService.formatCentsToBrl(
        this.participantSummaries().reduce((sum, p) => sum + p.totalCents, 0)
      )}*`,
    ];

    await navigator.clipboard.writeText(lines.join('\n'));
    this.copiedSummary.set(true);
    setTimeout(() => this.copiedSummary.set(false), 2500);
  }
}