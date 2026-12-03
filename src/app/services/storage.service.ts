import { Injectable, signal } from '@angular/core';

const KEYS = {
  // sessionStorage — dados da sessão ativa (sobrevive F5, não sobrevive fechar aba)
  ACTIVE_TABLE_CODE: 'splitmate_active_table_code',
  PARTICIPANT_ID:    'splitmate_participant_id',

  // localStorage — dados persistentes entre sessões
  FREQUENT_FRIENDS: 'splitmate_frequent_friends',
  USER_NAME:        'splitmate_user_name',
  USER_PHOTO:       'splitmate_user_photo',
  SAVED_ITEMS:      'splitmate_saved_items',
} as const;

export interface FrequentFriend {
  name: string;
  usageCount: number;
  lastUsed: string;
}

export interface FavoriteItem {
  name: string;
  priceCents: number;
  savedAt: string;
}

/**
 * Serviço centralizado para persistência local.
 * Encapsula sessionStorage e localStorage com signals reativos.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {

  // Signals reativos para uso direto em templates
  activeTableCode = signal<string | null>(this._readSession(KEYS.ACTIVE_TABLE_CODE));
  participantId   = signal<string | null>(this._readSession(KEYS.PARTICIPANT_ID));

  // ─── sessionStorage ─────────────────────────────────────────────────────────

  getActiveTableCode(): string | null {
    return this._readSession(KEYS.ACTIVE_TABLE_CODE);
  }

  setActiveTableCode(code: string): void {
    sessionStorage.setItem(KEYS.ACTIVE_TABLE_CODE, code);
    this.activeTableCode.set(code);
  }

  getParticipantId(): string | null {
    return this._readSession(KEYS.PARTICIPANT_ID);
  }

  setParticipantId(id: string): void {
    sessionStorage.setItem(KEYS.PARTICIPANT_ID, id);
    this.participantId.set(id);
  }

  hasActiveTable(): boolean {
    return this.getActiveTableCode() !== null;
  }

  /** Remove mesa e participante da sessão atual. */
  clearSession(): void {
    sessionStorage.removeItem(KEYS.ACTIVE_TABLE_CODE);
    sessionStorage.removeItem(KEYS.PARTICIPANT_ID);
    this.activeTableCode.set(null);
    this.participantId.set(null);
  }

  // ─── localStorage ───────────────────────────────────────────────────────────

  getFrequentFriends(): FrequentFriend[] {
    try {
      const raw = localStorage.getItem(KEYS.FREQUENT_FRIENDS);
      return raw ? (JSON.parse(raw) as FrequentFriend[]) : [];
    } catch {
      return [];
    }
  }

  /**
   * Adiciona ou incrementa um amigo na lista de frequentes.
   * Mantém os top 20 por contagem de uso.
   */
  addFrequentFriend(name: string): void {
    const friends = this.getFrequentFriends();
    const existing = friends.find(f => f.name.toLowerCase() === name.toLowerCase());

    if (existing) {
      existing.usageCount++;
      existing.lastUsed = new Date().toISOString();
    } else {
      friends.push({ name, usageCount: 1, lastUsed: new Date().toISOString() });
    }

    friends.sort((a, b) => b.usageCount - a.usageCount);
    localStorage.setItem(KEYS.FREQUENT_FRIENDS, JSON.stringify(friends.slice(0, 20)));
  }

  getUserName(): string | null {
    return localStorage.getItem(KEYS.USER_NAME);
  }

  setUserName(name: string): void {
    localStorage.setItem(KEYS.USER_NAME, name);
  }

  getUserPhoto(): string | null {
    return localStorage.getItem(KEYS.USER_PHOTO);
  }

  setUserPhoto(photo: string): void {
    localStorage.setItem(KEYS.USER_PHOTO, photo);
  }

  /** Remove todos os dados locais (reset completo). */
  clearAll(): void {
    this.clearSession();
    localStorage.removeItem(KEYS.FREQUENT_FRIENDS);
    localStorage.removeItem(KEYS.USER_NAME);
    localStorage.removeItem(KEYS.USER_PHOTO);
    localStorage.removeItem(KEYS.SAVED_ITEMS);
  }

  // ─── Itens Salvos (Favoritos) ────────────────────────────────────────────

  getSavedItems(): FavoriteItem[] {
    try {
      const raw = localStorage.getItem(KEYS.SAVED_ITEMS);
      return raw ? (JSON.parse(raw) as FavoriteItem[]) : [];
    } catch {
      return [];
    }
  }

  /**
   * Salva um item nos favoritos (evita duplicatas pelo nome).
   * Mantém os 20 mais recentes.
   */
  saveFavoriteItem(name: string, priceCents: number): void {
    const items = this.getSavedItems().filter(
      i => i.name.toLowerCase() !== name.toLowerCase()
    );
    items.unshift({ name, priceCents, savedAt: new Date().toISOString() });
    localStorage.setItem(KEYS.SAVED_ITEMS, JSON.stringify(items.slice(0, 20)));
  }

  removeFavoriteItem(name: string): void {
    const items = this.getSavedItems().filter(
      i => i.name.toLowerCase() !== name.toLowerCase()
    );
    localStorage.setItem(KEYS.SAVED_ITEMS, JSON.stringify(items));
  }

  isFavorite(name: string): boolean {
    return this.getSavedItems().some(
      i => i.name.toLowerCase() === name.toLowerCase()
    );
  }

  // ─── helpers ────────────────────────────────────────────────────────────────

  private _readSession(key: string): string | null {
    if (typeof sessionStorage === 'undefined') return null;
    return sessionStorage.getItem(key);
  }
}
