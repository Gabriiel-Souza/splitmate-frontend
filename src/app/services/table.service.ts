import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpHeaders } from '@angular/common/http';
import { SKIP_LOADING_HEADER } from '../interceptors/loading.interceptor';
import { HttpClient } from '@angular/common/http';
import { io, Socket } from 'socket.io-client';
import { firstValueFrom } from 'rxjs';
import { Table, TableSummary, TableUpdatePayload } from '../models/table.models';
import { environment } from '../../environments/environment';
import { HistoryService } from './history.service';

@Injectable({
  providedIn: 'root',
})
export class TableService {
  private http = inject(HttpClient);
  private historyService = inject(HistoryService);
  private readonly apiUrl = environment.apiUrl;
  private readonly socketUrl = environment.socketUrl;
  private readonly storageTableKey = 'splitmate_active_table_code';
  private readonly storageParticipantKey = 'splitmate_participant_id';
  private readonly storageFriendsKey = 'splitmate_frequent_friends';
  private socket: Socket;

  currentTable = signal<Table | null>(null);
  tableSummary = signal<TableSummary | null>(null);
  currentParticipantId = signal<string | null>(null);
  isConnected = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  tableClosedCode   = signal<string | null>(null);
  tableReopenedCode = signal<string | null>(null);
  wasRemovedFromTable = signal(false);
  wasUnclaimedFromTable = signal(false);
  tableDeletedSignal = signal(false);

  // Mesa de visualização (histórico) - não afeta a mesa ativa
  viewTable = signal<Table | null>(null);
  viewSummary = signal<TableSummary | null>(null);

  currentParticipant = computed(() => {
    const table = this.currentTable();
    const myId = this.currentParticipantId();
    if (!table || !myId) return null;
    return table.participants.find((p) => p.id === myId) ?? null;
  });

  constructor() {
    if (typeof localStorage !== 'undefined') {
      const savedParticipantId = localStorage.getItem(this.storageParticipantKey);
      if (savedParticipantId) {
        this.currentParticipantId.set(savedParticipantId);
      }
    }

    this.socket = io(this.socketUrl, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    this.setupSocketListeners();
    this.setupVisibilityListener();
  }

  private persistSession(code: string | null, participantId: string | null): void {
    if (typeof localStorage === 'undefined') return;

    if (code) {
      localStorage.setItem(this.storageTableKey, code);
    } else {
      localStorage.removeItem(this.storageTableKey);
    }

    if (participantId) {
      localStorage.setItem(this.storageParticipantKey, participantId);
    } else {
      localStorage.removeItem(this.storageParticipantKey);
    }
  }

  getSavedFriendNames(): string[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(this.storageFriendsKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }

  saveFriendNames(names: string[]): void {
    if (typeof localStorage === 'undefined') return;
    const existing = this.getSavedFriendNames();
    const merged = Array.from(
      new Set([...names.map((n) => n.trim()).filter(Boolean), ...existing])
    ).slice(0, 20);
    localStorage.setItem(this.storageFriendsKey, JSON.stringify(merged));
  }

  private setupSocketListeners(): void {
    this.socket.on('connect', () => {
      this.isConnected.set(true);
      const activeCode = this.currentTable()?.code;
      if (activeCode) {
        this.socket.emit('joinTable', activeCode);
      }
    });

    this.socket.on('disconnect', () => {
      this.isConnected.set(false);
    });

    this.socket.on('tableUpdated', (payload: TableUpdatePayload) => {
      // Só atualiza se for a mesa ativa
      if (this.currentTable()?.code === payload.table.code) {
        this.currentTable.set(payload.table);
        this.tableSummary.set(payload.summary);
      }
      // Atualiza viewTable se for a mesa de visualização
      if (this.viewTable()?.code === payload.table.code) {
        this.viewTable.set(payload.table);
        this.viewSummary.set(payload.summary);
      }
    });

    this.socket.on('tableClosed', (payload: TableUpdatePayload) => {
      // Só atualiza se for a mesa ativa
      if (this.currentTable()?.code === payload.table.code) {
        this.currentTable.set(payload.table);
        this.tableSummary.set(payload.summary);
        this.tableClosedCode.set(payload.table.code);
        this.saveToHistory(payload.table, payload.summary);
      }
      // Atualiza viewTable se for a mesa de visualização
      if (this.viewTable()?.code === payload.table.code) {
        this.viewTable.set(payload.table);
        this.viewSummary.set(payload.summary);
      }
    });

    this.socket.on('tableReopened', (payload: TableUpdatePayload) => {
      // Só atualiza se for a mesa ativa
      if (this.currentTable()?.code === payload.table.code) {
        this.currentTable.set(payload.table);
        this.tableSummary.set(payload.summary);
        this.tableClosedCode.set(null);
        this.tableReopenedCode.set(payload.table.code);
      }
      // Atualiza viewTable se for a mesa de visualização
      if (this.viewTable()?.code === payload.table.code) {
        this.viewTable.set(payload.table);
        this.viewSummary.set(payload.summary);
      }
    });

    this.socket.on('participantRemoved', (payload: { participantId: string }) => {
      if (payload.participantId === this.currentParticipantId()) {
        this.wasRemovedFromTable.set(true);
      }
    });

    this.socket.on('participantUnclaimed', (payload: { participantId: string }) => {
      if (payload.participantId === this.currentParticipantId()) {
        this.wasUnclaimedFromTable.set(true);
        this.currentParticipantId.set(null);
        localStorage.removeItem(this.storageParticipantKey);
      }
    });

    this.socket.on('tableDeleted', () => {
      this.tableDeletedSignal.set(true);
      this.leaveCurrentTable();
    });
  }

  private setupVisibilityListener(): void {
    if (typeof document === 'undefined') return;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        const activeCode = this.currentTable()?.code;
        if (activeCode) {
          if (!this.socket.connected) {
            this.socket.connect();
          }
          this.socket.emit('joinTable', activeCode);
        }
      }
    });
  }

  async restoreActiveTable(): Promise<void> {
    if (this.currentTable() || typeof localStorage === 'undefined') return;

    const savedCode = localStorage.getItem(this.storageTableKey);
    if (!savedCode) return;

    try {
      const table = await firstValueFrom(
        this.http.get<Table>(`${this.apiUrl}/tables/${savedCode}`)
      );
      this.currentTable.set(table);
      this.socket.emit('joinTable', table.code);
    } catch {
      this.persistSession(null, null);
    }
  }

  leaveCurrentTable(): void {
    const previousCode = this.currentTable()?.code;
    if (previousCode) {
      this.socket.emit('leaveTable', previousCode);
    }

    this.currentTable.set(null);
    this.tableSummary.set(null);
    this.currentParticipantId.set(null);
    this.persistSession(null, null);
  }

  async createTable(venueName: string, creatorName: string): Promise<Table> {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const previousCode = this.currentTable()?.code;
    if (previousCode) {
      this.socket.emit('leaveTable', previousCode);
    }

    try {
      const table = await firstValueFrom(
        this.http.post<Table>(`${this.apiUrl}/tables`, { venueName, creatorName }, { headers: new HttpHeaders({ [SKIP_LOADING_HEADER]: '1' }) })
      );
      const creatorId = table.participants[0]?.id ?? null;

      this.currentTable.set(table);
      this.tableSummary.set(null);
      this.currentParticipantId.set(creatorId);
      this.persistSession(table.code, creatorId);
      this.socket.emit('joinTable', table.code);
      return table;
    } catch (err) {
      this.errorMessage.set('Não foi possível criar a mesa.');
      throw err;
    } finally {
      this.isLoading.set(false);
    }
  }

  async fetchTablePreview(code: string): Promise<Table> {
    const normalizedCode = code.trim().toUpperCase();
    return firstValueFrom(
      this.http.get<Table>(`${this.apiUrl}/tables/${normalizedCode}`)
    );
  }

  async claimSeat(code: string, participantId: string, color?: string): Promise<Table> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    const normalizedCode = code.trim().toUpperCase();

    const previousCode = this.currentTable()?.code;
    if (previousCode && previousCode !== normalizedCode) {
      this.socket.emit('leaveTable', previousCode);
    }

    try {
      const table = await firstValueFrom(
        this.http.post<Table>(
          `${this.apiUrl}/tables/${normalizedCode}/participants/${participantId}/claim`,
          color ? { color } : {}
        )
      );

      this.currentParticipantId.set(participantId);  // set BEFORE currentTable to avoid guard race
      this.currentTable.set(table);
      this.persistSession(normalizedCode, participantId);
      this.socket.emit('joinTable', normalizedCode);
      return table;
    } catch (err) {
      this.errorMessage.set('Não foi possível selecionar este participante.');
      throw err;
    } finally {
      this.isLoading.set(false);
    }
  }

  async unclaimSeat(): Promise<void> {
    const code = this.currentTable()?.code;
    const participantId = this.currentParticipantId();
    if (!code || !participantId) return;

    this.isLoading.set(true);
    try {
      const updatedTable = await firstValueFrom(
        this.http.post<Table>(
          `${this.apiUrl}/tables/${code}/participants/${participantId}/unclaim`,
          {}
        )
      );
      // Atualiza currentTable com o estado fresco do backend
      if (updatedTable) this.currentTable.set(updatedTable);
    } catch {
      // Mesmo se falhar no backend, limpa a sessão localmente
    } finally {
      this.currentParticipantId.set(null);
      localStorage.removeItem(this.storageParticipantKey);
      this.isLoading.set(false);
    }
  }

  /** Remove o próprio participante da mesa e limpa a sessão */
  async leaveAndRemoveSelf(): Promise<void> {
    const code = this.currentTable()?.code;
    const participantId = this.currentParticipantId();
    if (!code || !participantId) return;

    try {
      await firstValueFrom(
        this.http.delete(`${this.apiUrl}/tables/${code}/participants/${participantId}`)
      );
    } catch {
      // Mesmo se falhar, limpa localmente
    } finally {
      this.socket.emit('leaveTable', code.toUpperCase());
      this.currentTable.set(null);
      this.tableSummary.set(null);
      this.currentParticipantId.set(null);
      this.persistSession(null, null);
    }
  }

  async joinTableAsNew(code: string, participantName: string, color?: string): Promise<Table> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    const normalizedCode = code.trim().toUpperCase();

    const previousCode = this.currentTable()?.code;
    if (previousCode && previousCode !== normalizedCode) {
      this.socket.emit('leaveTable', previousCode);
    }

    try {
      const table = await firstValueFrom(
        this.http.post<Table>(`${this.apiUrl}/tables/${normalizedCode}/participants`, {
          name: participantName.trim(),
          claimed: true,
          ...(color ? { color } : {}),
        })
      );

      const added = table.participants[table.participants.length - 1];
      const addedId = added?.id ?? null;

      this.currentParticipantId.set(addedId);  // set BEFORE currentTable
      this.currentTable.set(table);
      this.persistSession(normalizedCode, addedId);
      this.socket.emit('joinTable', normalizedCode);
      return table;
    } catch (err) {
      this.errorMessage.set('Não foi possível entrar na mesa.');
      throw err;
    } finally {
      this.isLoading.set(false);
    }
  }

  async addParticipant(name: string, claimed: boolean): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;

    await firstValueFrom(
      this.http.post<Table>(`${this.apiUrl}/tables/${code}/participants`, {
        name,
        claimed,
      })
    );
  }

  async addItem(
    name: string,
    priceCents: number,
    quantity: number,
    consumedByIds: string[]
  ): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;

    await firstValueFrom(
      this.http.post<Table>(`${this.apiUrl}/tables/${code}/items`, {
        name,
        priceCents,
        quantity,
        consumedByIds,
      }, { headers: new HttpHeaders({ [SKIP_LOADING_HEADER]: '1' }) })
    );
  }

  async removeItem(itemId: string): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;

    await firstValueFrom(
      this.http.delete<Table>(`${this.apiUrl}/tables/${code}/items/${itemId}`)
    );
  }

  async updateItem(
    itemId: string,
    updates: { name?: string; priceCents?: number; quantity?: number; consumedByIds?: string[] }
  ): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;

    await firstValueFrom(
      this.http.patch(`${this.apiUrl}/tables/${code}/items/${itemId}`, updates)
    );
  }

  async refreshCurrentTable(): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;
    try {
      const fresh = await firstValueFrom(
        this.http.get<Table>(`${this.apiUrl}/tables/${code}`)
      );
      this.currentTable.set(fresh);
    } catch { /* mantém o estado atual */ }
  }

  async unclaimParticipantById(participantId: string): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/tables/${code}/participants/${participantId}/unclaim`, {})
    );
  }

  async removeParticipant(participantId: string): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;

    await firstValueFrom(
      this.http.delete(`${this.apiUrl}/tables/${code}/participants/${participantId}`)
    );
  }

  async toggleServiceFee(enabled: boolean): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;

    await firstValueFrom(
      this.http.patch<Table>(`${this.apiUrl}/tables/${code}/service-fee`, { enabled })
    );
  }

  /** Encerra a sessão permanentemente */
  async endTableSession(): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/tables/${code}/end-session`, {})
    );
  }
  async closeTable(): Promise<void> {
    const code = this.currentTable()?.code;
    const myId = this.currentParticipantId(); // Guarda antes de qualquer operação
    if (!code) return;
    this.isLoading.set(true);
    try {
      const closedTable = await firstValueFrom(
        this.http.post<Table>(`${this.apiUrl}/tables/${code}/close`, {}, { headers: new HttpHeaders({ [SKIP_LOADING_HEADER]: '1' }) })
      );
      // Atualiza a mesa e busca summary para salvar no histórico
      this.currentTable.set(closedTable);
      const summary = await firstValueFrom(
        this.http.get<TableSummary>(`${this.apiUrl}/tables/${code}/summary`)
      );
      this.tableSummary.set(summary);
      this.tableClosedCode.set(code);
      this.saveToHistoryWithId(closedTable, summary, myId);
    } finally {
      this.isLoading.set(false);
    }
  }

  /** Deleta a mesa completamente */
  async deleteTable(): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;
    await firstValueFrom(this.http.delete(`${this.apiUrl}/tables/${code}`));
    this.leaveCurrentTable();
  }

  /** Reabre a mesa fechada */
  async reopenTable(): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;
    this.isLoading.set(true);
    try {
      await firstValueFrom(this.http.post<Table>(`${this.apiUrl}/tables/${code}/reopen`, {}, { headers: new HttpHeaders({ [SKIP_LOADING_HEADER]: '1' }) }));
    } finally {
      this.isLoading.set(false);
    }
  }

  /** Sinaliza que o participante pagou sua parte e salva no histórico */
  async payForSelf(): Promise<void> {
    const code = this.currentTable()?.code;
    const participantId = this.currentParticipantId();
    if (!code || !participantId) return;
    
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/tables/${code}/participants/${participantId}/pay`, {}, { headers: new HttpHeaders({ [SKIP_LOADING_HEADER]: '1' }) })
    );
    
    // Busca dados atualizados e salva no histórico
    try {
      const table = await firstValueFrom(
        this.http.get<Table>(`${this.apiUrl}/tables/${code}`)
      );
      const summary = await firstValueFrom(
        this.http.get<TableSummary>(`${this.apiUrl}/tables/${code}/summary`)
      );
      this.currentTable.set(table);
      this.tableSummary.set(summary);
      this.saveToHistoryWithId(table, summary, participantId);
    } catch {
      // Falha ao buscar dados, não salva no histórico
    }
  }

  /** Host marca qualquer participante como pago */
  async payParticipant(participantId: string): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/tables/${code}/participants/${participantId}/pay`, {}, { headers: new HttpHeaders({ [SKIP_LOADING_HEADER]: '1' }) })
    );
  }

  /** Desfaz o pagamento — volta status para Pendente */
  async unpayForSelf(): Promise<void> {
    const code = this.currentTable()?.code;
    const participantId = this.currentParticipantId();
    if (!code || !participantId) return;
    await firstValueFrom(
      this.http.delete(`${this.apiUrl}/tables/${code}/participants/${participantId}/pay`)
    );
  }

  /** Transfere o papel de host para outro participante */
  async transferHost(newHostId: string): Promise<void> {
    const code = this.currentTable()?.code;
    if (!code) return;

    this.isLoading.set(true);
    try {
      const table = await firstValueFrom(
        this.http.patch<Table>(`${this.apiUrl}/tables/${code}/host`, { newHostId })
      );
      this.currentTable.set(table);
    } finally {
      this.isLoading.set(false);
    }
  }

  formatCentsToBrl(cents: number): string {
    return (cents / 100).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  private saveToHistory(table: Table, summary: TableSummary): void {
    this.saveToHistoryWithId(table, summary, this.currentParticipantId());
  }

  private saveToHistoryWithId(table: Table, summary: TableSummary, participantId: string | null): void {
    const me = table.participants.find(p => p.id === participantId);
    if (!me) return;

    const mySummary = summary.participants.find(p => p.participantId === participantId);

    this.historyService.addEntry({
      code: table.code,
      venueName: table.venueName,
      totalCents: summary.grandTotalCents,
      myTotalCents: mySummary?.totalCents ?? 0,
      participantName: me.name,
      participantCount: table.participants.length,
    });
  }

  async loadTableByCode(code: string): Promise<Table> {
    const normalizedCode = code.trim().toUpperCase();
    const existing = this.currentTable();
    if (existing && existing.code === normalizedCode) {
      this.socket.emit('joinTable', normalizedCode);
      // Busca summary atualizado mesmo se já tem a mesa
      this.fetchSummary(normalizedCode);
      return existing;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    try {
      const table = await firstValueFrom(
        this.http.get<Table>(`${this.apiUrl}/tables/${normalizedCode}`)
      );
      this.currentTable.set(table);
      this.persistSession(table.code, this.currentParticipantId());
      this.socket.emit('joinTable', table.code);
      // Busca summary
      this.fetchSummary(normalizedCode);
      return table;
    } catch (err) {
      this.errorMessage.set('Mesa não encontrada ou já encerrada.');
      throw err;
    } finally {
      this.isLoading.set(false);
    }
  }

  /** Carrega uma mesa apenas para visualização (histórico), sem afetar a mesa ativa */
  async loadTableForView(code: string): Promise<Table> {
    const normalizedCode = code.trim().toUpperCase();
    
    // Se for a mesa ativa, usa ela
    const active = this.currentTable();
    if (active && active.code === normalizedCode) {
      this.viewTable.set(active);
      this.viewSummary.set(this.tableSummary());
      return active;
    }

    this.isLoading.set(true);
    try {
      const table = await firstValueFrom(
        this.http.get<Table>(`${this.apiUrl}/tables/${normalizedCode}`)
      );
      this.viewTable.set(table);
      
      // Busca summary para visualização
      const summary = await firstValueFrom(
        this.http.get<TableSummary>(`${this.apiUrl}/tables/${normalizedCode}/summary`)
      );
      this.viewSummary.set(summary);
      
      return table;
    } catch (err) {
      this.errorMessage.set('Mesa não encontrada ou já encerrada.');
      throw err;
    } finally {
      this.isLoading.set(false);
    }
  }

  clearViewTable(): void {
    this.viewTable.set(null);
    this.viewSummary.set(null);
  }

  private async fetchSummary(code: string): Promise<void> {
    try {
      const summary = await firstValueFrom(
        this.http.get<TableSummary>(`${this.apiUrl}/tables/${code}/summary`)
      );
      this.tableSummary.set(summary);
    } catch {
      // Ignora erro - summary será atualizado via socket
    }
  }
}