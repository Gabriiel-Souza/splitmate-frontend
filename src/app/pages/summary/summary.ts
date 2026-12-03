import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { TableService } from '../../services/table.service';
import { NotificationService } from '../../services/notification.service';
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

  readonly userAvatarUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAqyQvNzkLu8B1pcW4rk_0kHZw1dSY-H7VsgV6fvyO5PeWBykDmux-bmSknnW168FY5Jycm0hkNEGHDAbZpuvy8wPFjlFtTQmxGYzwTIshOilLs-M_vDuNSbbnlepm9tqzoeQbrADN5iTFWtK6rm-sou-pVa8TGDBHL1PZAoQ0k7dCsDoCv3LclrpM_FCmvUs-qjMUstpgzmfHrShur0GataokJZUln3COP3VraubU';

  readonly heroBgUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDcbt051Vngchklg_LQspG5pH5ftNEWhTSTFZY8yRytylC4Mg0XTGDUzJjiSXyJIEjO202OKONlJgeCoGabZN5x8wa0iRJcw4n6bAdCrjEzcaGwKSzFfDjLaGGQ6Vi2tz1ZAcivo8iUFcZTRiDfOBjO-3chcH_yenl2cBRSnTztcHNiYkx6q9h6FDcfDmiO4fccKbKjtYI3KgIRZ2gF9U1HK6y_6YWGRiqXnrIrhsc';

  userAvatarFailed = signal(false);
  loadFailed       = signal(false);

  private readonly dotColors = [
    'var(--color-purple-30)',
    'var(--color-purple-20)',
    'var(--color-green-30)',
    'var(--color-yellow-30)',
  ];

  table   = this.tableService.currentTable;
  summary = this.tableService.tableSummary;

  formattedDate = computed(() => {
    const now = new Date();
    const wd = now.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    return `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${now.toLocaleDateString('pt-BR')}`;
  });

  itemCount = computed(() => this.table()?.items.length ?? 0);

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code');
    if (code && !this.tableService.currentTable()) {
      this.tableService.loadTableByCode(code).catch(() => this.loadFailed.set(true));
    }
  }

  getDotColor(index: number): string {
    return this.dotColors[index % this.dotColors.length];
  }

  isCurrentUser(participantId: string): boolean {
    return participantId === this.tableService.currentParticipantId();
  }

  isPaid(participantId: string): boolean {
    return this.isCurrentUser(participantId);
  }

  getBreakdown(ps: ParticipantSummary): string {
    const table = this.tableService.currentTable();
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

  goBack(): void {
    const code = this.table()?.code;
    code ? this.router.navigate(['/table', code]) : this.router.navigate(['/']);
  }

  async shareTable(): Promise<void> {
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

    if (navigator.share) {
      try {
        await navigator.share({ title: `${table.venueName} — SplitMate`, text });
      } catch { /* usuário cancelou */ }
    } else {
      await navigator.clipboard.writeText(text);
      this.notification.show('Resumo copiado para a área de transferência!');
    }
  }

  saveToHistory(): void {
    this.notification.show('Em breve: histórico de comandas!', 'info');
  }
}
