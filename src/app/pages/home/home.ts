import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { TableService } from '../../services/table.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private router = inject(Router);
  tableService = inject(TableService);

  hideAmount = signal(false);
  showJoinModal = signal(false);
  joinCode = signal('');
  guestName = signal('');
  joinError = signal<string | null>(null);
  isJoining = signal(false);
  pendingAction = signal<'create' | 'join' | null>(null);

  userAvatarFailed = signal(false);
  venuePhotoFailed = signal(false);

  readonly userAvatarUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDvVDi9sZLgBta1sKMUp9ROlt2UOXCbt6hYIL95hT-mkBh64-asGDLntcGhC-Bqg4dg_Nf-AtVZ8NJ-QaX9TQrEpq3mXVnpEPfuyGlthQUPLI9RoxCT5MpqMIo9WnTV25NGWLvwCdIdJJ-Iwp3SlCOmVEaScVBho7Z5lTc_01E2Yybwklq1hOwyUY6HL_VArW0Z1CM8WO2ffgN-0Xj6C_LpdFuQCZ0iDjC5xtR5MMo';

  readonly defaultVenueUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDBNcIo4JNUM2KoEbq_tRmr72qJK15Zsk70AMQEOTDrvD6hcDWqzVmfXeMTekLpSyw-TaxCEb0Bk7IpfCZX2NKetFxgWhpmRj0KX1DPkrICJeqc_zdt9nDe3qpCO8C7tVRpm9rtB35ZsBB_mNCVxwIB1NePrzO7bFzM21mePogFqDLyJRJNohrZs42oMe8Q-UwOACbAKK_KOmyCGtgnITrxIIyMv1ktmGm5fa08u6g';

  readonly previewMembers = ['Gabriel', 'Douglas', 'Vinicius', 'Isabella'];

  recentExpenses = [
    {
      venueName: 'Boteco Copacabana',
      meta: '09/03/2024 • 3 amigos',
      amount: 'R$ 54,25',
      status: 'Comanda fechada',
      icon: 'local_bar',
      iconColor: 'purple',
    },
    {
      venueName: 'Restaurante Al Mare',
      meta: '05/03/2024 • 6 amigos',
      amount: 'R$ 82,10',
      status: 'Cartão',
      icon: 'restaurant',
      iconColor: 'green',
    },
    {
      venueName: 'Pizzaria da Vila',
      meta: '01/03/2024 • 4 amigos',
      amount: 'R$ 48,90',
      status: 'Comanda fechada',
      icon: 'local_pizza',
      iconColor: 'red',
    },
  ];

  activeTableTotalCents = computed(() => {
    const table = this.tableService.currentTable();
    if (!table) return 56000;

    const subtotal = table.items.reduce((sum, item) => sum + item.priceCents, 0);
    return table.serviceFeeEnabled ? subtotal + Math.round(subtotal * 0.1) : subtotal;
  });

  activeUserShareCents = computed(() => {
    const table = this.tableService.currentTable();
    if (!table) return 14000;

    const myId = this.tableService.currentParticipantId() ?? table.participants[0]?.id;
    if (!myId) return 0;

    let subtotalCents = 0;
    for (const item of table.items) {
      if (item.consumedByIds.includes(myId)) {
        const splitCount = item.consumedByIds.length;
        const baseShare = Math.floor(item.priceCents / splitCount);
        const remainder = item.priceCents % splitCount;
        const index = item.consumedByIds.indexOf(myId);
        subtotalCents += baseShare + (index < remainder ? 1 : 0);
      }
    }

    return table.serviceFeeEnabled
      ? subtotalCents + Math.round(subtotalCents * 0.1)
      : subtotalCents;
  });

  async ngOnInit(): Promise<void> {
    await this.tableService.restoreActiveTable();
  }

  toggleAmountVisibility(): void {
    this.hideAmount.update((prev) => !prev);
  }

  openActiveTable(): void {
    const activeTable = this.tableService.currentTable();
    if (activeTable) {
      this.router.navigate(['/table', activeTable.code]);
    } else {
      this.router.navigate(['/new-table']);
    }
  }

  handleCreateClick(): void {
    if (this.tableService.currentTable()) {
      this.pendingAction.set('create');
      return;
    }
    this.router.navigate(['/new-table']);
  }

  handleJoinClick(): void {
    if (this.tableService.currentTable()) {
      this.pendingAction.set('join');
      return;
    }
    this.openJoinModal();
  }

  cancelPendingAction(): void {
    this.pendingAction.set(null);
  }

  confirmLeaveAndProceed(): void {
    const action = this.pendingAction();
    this.pendingAction.set(null);
    this.tableService.leaveCurrentTable();

    if (action === 'create') {
      this.router.navigate(['/new-table']);
    } else if (action === 'join') {
      this.openJoinModal();
    }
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