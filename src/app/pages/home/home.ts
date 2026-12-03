import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { Table } from '../../models/table.models';
import { TableService } from '../../services/table.service';

interface RecentExpense {
  venueName: string;
  meta: string;
  amount: string;
  status: string;
  icon: string;
  iconColor: 'purple' | 'green' | 'red';
}

@Component({
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private router = inject(Router);
  tableService = inject(TableService);

  readonly userAvatarUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAqyQvNzkLu8B1pcW4rk_0kHZw1dSY-H7VsgV6fvyO5PeWBykDmux-bmSknnW168FY5Jycm0hkNEGHDAbZpuvy8wPFjlFtTQmxGYzwTIshOilLs-M_vDuNSbbnlepm9tqzoeQbrADN5iTFWtK6rm-sou-pVa8TGDBHL1PZAoQ0k7dCsDoCv3LclrpM_FCmvUs-qjMUstpgzmfHrShur0GataokJZUln3COP3VraubU';

  readonly defaultVenueUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDBNcIo4JNUM2KoEbq_tRmr72qJK15Zsk70AMQEOTDrvD6hcDWqzVmfXeMTekLpSyw-TaxCEb0Bk7IpfCZX2NKetFxgWhpmRj0KX1DPkrICJeqc_zdt9nDe3qpCO8C7tVRpm9rtB35ZsBB_mNCVxwIB1NePrzO7bFzM21mePogFqDLyJRJNohrZs42oMe8Q-UwOACbAKK_KOmyCGtgnITrxIIyMv1ktmGm5fa08u6g';

  hideAmount = signal(false);
  userAvatarFailed = signal(false);
  venuePhotoFailed = signal(false);

  // Join Modal state (2-step: 1. Room code -> 2. Claim existing seat or join as new)
  showJoinModal = signal(false);
  joinStep = signal<'code' | 'claim' | 'confirm'>('code');
  joinCode = signal('');
  previewTable = signal<Table | null>(null);
  showNewGuestInput = signal(false);
  guestName = signal('');
  joinError = signal<string | null>(null);
  isJoining = signal(false);
  pendingAction = signal<'create' | 'join' | null>(null);
  confirmingParticipant = signal<{ id: string; name: string } | null>(null);

  readonly previewMembers = ['Gabriel', 'Douglas', 'Vinicius', 'Isabella'];

  readonly recentExpenses: RecentExpense[] = [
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
    const summary = this.tableService.tableSummary();
    if (summary) return summary.grandTotalCents;

    const table = this.tableService.currentTable();
    if (!table) return 56000;

    return table.items.reduce(
      (sum, item) => sum + item.priceCents * item.quantity,
      0
    );
  });

  activeUserShareCents = computed(() => {
    const summary = this.tableService.tableSummary();
    const myId = this.tableService.currentParticipantId();
    if (summary && myId) {
      const mine = summary.participants.find((p) => p.participantId === myId);
      if (mine) return mine.totalCents;
    }

    const table = this.tableService.currentTable();
    if (!table) return 14000;

    const count = Math.max(1, table.participants.length);
    return Math.round(this.activeTableTotalCents() / count);
  });

  ngOnInit(): void {
    this.tableService.restoreActiveTable();
  }

  toggleAmountVisibility(): void {
    this.hideAmount.update((v) => !v);
  }

  openActiveTable(): void {
    const code = this.tableService.currentTable()?.code;
    if (code) {
      this.router.navigate(['/table', code]);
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
    const next = this.pendingAction();
    this.pendingAction.set(null);
    this.tableService.leaveCurrentTable();

    if (next === 'create') {
      this.router.navigate(['/new-table']);
    } else if (next === 'join') {
      this.openJoinModal();
    }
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
  }

  backToCodeStep(): void {
    this.joinStep.set('code');
    this.previewTable.set(null);
    this.showNewGuestInput.set(false);
    this.joinError.set(null);
  }

  async lookupTableForJoin(): Promise<void> {
    const code = this.joinCode().trim().toUpperCase();
    if (code.length !== 4) {
      this.joinError.set('Digite o código de 4 letras da mesa.');
      return;
    }

    this.isJoining.set(true);
    this.joinError.set(null);

    try {
      const table = await this.tableService.fetchTablePreview(code);

      if (table.isSessionEnded) {
        this.joinError.set('Esta sessão foi encerrada pelo anfitrião.');
        return;
      }

      this.previewTable.set(table);
      this.joinStep.set('claim');
      const hasWaitingSeats = table.participants.some((p) => !p.claimed);
      this.showNewGuestInput.set(!hasWaitingSeats);
    } catch {
      this.joinError.set('Mesa não encontrada. Confira o código de 4 letras.');
    } finally {
      this.isJoining.set(false);
    }
  }

  async claimExistingParticipant(participantId: string): Promise<void> {
    const table = this.previewTable();
    if (!table) return;

    // Mostra confirmação antes de reivindicar
    const participant = table.participants.find(p => p.id === participantId);
    if (!participant) return;

    this.confirmingParticipant.set({ id: participant.id, name: participant.name });
    this.joinStep.set('confirm');
  }

  async confirmAndClaim(): Promise<void> {
    const participant = this.confirmingParticipant();
    const table = this.previewTable();
    if (!participant || !table) return;

    this.isJoining.set(true);
    this.joinError.set(null);

    try {
      const updated = await this.tableService.claimSeat(table.code, participant.id);
      this.showJoinModal.set(false);
      this.router.navigate(['/table', updated.code]);
    } catch {
      this.joinError.set('Não foi possível selecionar este participante.');
      this.joinStep.set('claim');
    } finally {
      this.isJoining.set(false);
    }
  }

  cancelConfirm(): void {
    this.confirmingParticipant.set(null);
    this.joinStep.set('claim');
  }

  async switchProfile(): Promise<void> {
    const table = this.tableService.currentTable();
    if (!table) return;

    await this.tableService.unclaimSeat();

    // Reabre o modal de seleção de assento direto na etapa de escolha
    this.previewTable.set(table);
    this.joinCode.set(table.code);
    this.joinStep.set('claim');
    this.joinError.set(null);
    this.showNewGuestInput.set(false);
    this.confirmingParticipant.set(null);
    this.showJoinModal.set(true);
  }

  async submitNewParticipantJoin(): Promise<void> {
    const table = this.previewTable();
    const name = this.guestName().trim();
    if (!table) return;

    if (!name) {
      this.joinError.set('Digite seu nome para entrar na mesa.');
      return;
    }

    this.isJoining.set(true);
    this.joinError.set(null);

    try {
      const updated = await this.tableService.joinTableAsNew(table.code, name);
      this.showJoinModal.set(false);
      this.router.navigate(['/table', updated.code]);
    } catch {
      this.joinError.set('Não foi possível entrar na mesa.');
    } finally {
      this.isJoining.set(false);
    }
  }
}