import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TableService } from '../../services/table.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private router = inject(Router);
  tableService = inject(TableService);

  hideAmount = signal(false);
  showJoinModal = signal(false);
  joinCode = signal('');
  guestName = signal('');
  joinError = signal<string | null>(null);
  isJoining = signal(false);

  // Visual preview items for the MVP dashboard
  recentTables = [
    { venueName: 'Bar do Zé', total: 'R$ 560', date: '12/03/2026', members: ['G', 'D', 'V'] },
    { venueName: 'Boteco Paulista', total: 'R$ 420', date: '08/03/2026', members: ['G', 'I'] },
  ];

  recentExpenses = [
    { venueName: 'Bar do Zé', date: '12/03/2026', amount: 'R$ 54,25' },
    { venueName: 'Boteco Paulista', date: '08/03/2026', amount: 'R$ 89,90' },
    { venueName: 'Vila Madalena', date: '02/03/2026', amount: 'R$ 62,00' },
  ];

  toggleAmountVisibility(): void {
    this.hideAmount.update((prev) => !prev);
  }

  goToNewTable(): void {
    this.router.navigate(['/new-table']);
  }

  openJoinModal(): void {
    this.joinCode.set('');
    this.joinError.set(null);
    this.showJoinModal.set(true);
  }

  closeJoinModal(): void {
    this.showJoinModal.set(false);
  }

  async submitJoinTable(): Promise<void> {
    const code = this.joinCode().trim().toUpperCase();
    const name = this.guestName().trim();

    if (code.length !== 4) {
      this.joinError.set('Digite o código de 4 letras da mesa.');
      return;
    }

    if (!name) {
      this.joinError.set('Digite seu nome para entrar na mesa.');
      return;
    }

    this.isJoining.set(true);
    this.joinError.set(null);

    try {
      const table = await this.tableService.joinTable(code, name);
      this.showJoinModal.set(false);
      this.router.navigate(['/table', table.code]);
    } catch {
      this.joinError.set('Mesa não encontrada. Confira o código.');
    } finally {
      this.isJoining.set(false);
    }
  }
}