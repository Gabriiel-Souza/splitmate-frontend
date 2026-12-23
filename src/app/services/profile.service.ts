import { Injectable, signal, computed } from '@angular/core';

const STORAGE_KEY = 'splitmate_profile';

export interface UserProfile {
  name: string;
  createdAt: string;
}

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly storageKey = STORAGE_KEY;

  private profileData = signal<UserProfile | null>(this.loadProfile());

  profile = this.profileData.asReadonly();

  name = computed(() => this.profileData()?.name ?? '');

  hasProfile = computed(() => !!this.profileData()?.name);

  initial = computed(() => {
    const n = this.name();
    return n ? n.charAt(0).toUpperCase() : '';
  });

  private loadProfile(): UserProfile | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      // Migra do formato antigo se existir
      const oldName = localStorage.getItem('splitmate_creator_name');
      if (oldName && !localStorage.getItem(this.storageKey)) {
        const profile: UserProfile = {
          name: oldName,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(this.storageKey, JSON.stringify(profile));
        localStorage.removeItem('splitmate_creator_name');
        return profile;
      }

      const raw = localStorage.getItem(this.storageKey);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  }

  private saveProfile(profile: UserProfile | null): void {
    if (typeof localStorage === 'undefined') return;
    if (profile) {
      localStorage.setItem(this.storageKey, JSON.stringify(profile));
    } else {
      localStorage.removeItem(this.storageKey);
    }
    this.profileData.set(profile);
  }

  setName(name: string): void {
    const trimmed = name.trim();
    if (!trimmed) return;

    const current = this.profileData();
    const updated: UserProfile = {
      name: trimmed,
      createdAt: current?.createdAt ?? new Date().toISOString(),
    };
    this.saveProfile(updated);
  }

  clearProfile(): void {
    this.saveProfile(null);
  }
}
