import { Injectable, signal } from '@angular/core';

export interface TableHistoryEntry {
  code: string;
  venueName: string;
  date: string;              // ISO date
  totalCents: number;        // Total da mesa
  myTotalCents: number;      // Valor individual do participante
  participantName: string;
  participantCount: number;
}

const STORAGE_KEY = 'splitmate_table_history';
const MAX_ENTRIES = 10;

@Injectable({
  providedIn: 'root',
})
export class HistoryService {
  private readonly storageKey = STORAGE_KEY;

  history = signal<TableHistoryEntry[]>(this.loadHistory());

  private loadHistory(): TableHistoryEntry[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? (JSON.parse(raw) as TableHistoryEntry[]) : [];
    } catch {
      return [];
    }
  }

  private saveHistory(entries: TableHistoryEntry[]): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(this.storageKey, JSON.stringify(entries));
    this.history.set(entries);
  }

  addEntry(entry: Omit<TableHistoryEntry, 'date'>): void {
    const current = this.loadHistory();

    // Remove entrada existente com mesmo código (atualiza)
    const filtered = current.filter(e => e.code !== entry.code);

    const newEntry: TableHistoryEntry = {
      ...entry,
      date: new Date().toISOString(),
    };

    // Adiciona no início e limita ao máximo
    const updated = [newEntry, ...filtered].slice(0, MAX_ENTRIES);
    this.saveHistory(updated);
  }

  removeEntry(code: string): void {
    const current = this.loadHistory();
    const filtered = current.filter(e => e.code !== code);
    this.saveHistory(filtered);
  }

  clearHistory(): void {
    this.saveHistory([]);
  }

  getEntry(code: string): TableHistoryEntry | undefined {
    return this.history().find(e => e.code === code);
  }
}
