import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { TableService } from '../../services/table.service';

export interface SelectableFriend {
  id: string;
  name: string;
  avatarUrl: string | null;
  selected: boolean;
}

@Component({
  selector: 'app-create-table',
  templateUrl: './create-table.html',
  styleUrl: './create-table.css',
})
export class CreateTable implements OnInit {
  private router = inject(Router);
  tableService = inject(TableService);

  creatorName = signal('');
  venueName = signal('');
  venuePhotoPreview = signal<string | null>(null);

  activeTab = signal<'all' | 'added'>('all');
  searchTerm = signal('');
  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);
  venueNameTouched = signal(false);
  showNameModal = signal(false);

  showGuestModal = signal(false);
  newGuestName = signal('');

  friends = signal<SelectableFriend[]>([]);

  ngOnInit(): void {
    const savedNames = this.tableService.getSavedFriendNames();
    const initialNames =
      savedNames.length > 0
        ? savedNames
        : [];

    this.friends.set(
      initialNames.map((name, index) => ({
        id: `friend-${index}-${name}`,
        name,
        avatarUrl: null,
        selected: index < 2 && savedNames.length === 0,
      }))
    );

    const savedCreatorName = localStorage.getItem('splitmate_creator_name');
    if (savedCreatorName) {
      this.creatorName.set(savedCreatorName);
    }
  }

  totalCount = computed(() => 1 + this.friends().length);

  addedCount = computed(
    () => 1 + this.friends().filter((f) => f.selected).length
  );

  showCreatorRow = computed(() => {
    const query = this.searchTerm().toLowerCase().trim();
    return !query || this.creatorName().toLowerCase().includes(query);
  });

  visibleFriends = computed(() => {
    const query = this.searchTerm().toLowerCase().trim();
    const tab = this.activeTab();

    return this.friends().filter((friend) => {
      const matchesTab = tab === 'all' || friend.selected;
      const matchesSearch = !query || friend.name.toLowerCase().includes(query);
      return matchesTab && matchesSearch;
    });
  });

  goBack(): void {
    this.router.navigate(['/']);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      this.venuePhotoPreview.set(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  switchTab(tab: 'all' | 'added'): void {
    this.activeTab.set(tab);
  }

  toggleFriend(id: string): void {
    this.friends.update((list) =>
      list.map((person) =>
        person.id === id ? { ...person, selected: !person.selected } : person
      )
    );
  }

  openGuestModal(): void {
    this.newGuestName.set('');
    this.showGuestModal.set(true);
  }

  closeGuestModal(): void {
    this.showGuestModal.set(false);
  }

  addWalkInGuest(): void {
    const name = this.newGuestName().trim();
    if (!name) return;

    this.friends.update((list) => [
      {
        id: `guest-${Date.now()}`,
        name,
        avatarUrl: null,
        selected: true,
      },
      ...list,
    ]);

    this.showGuestModal.set(false);
  }

  onAvatarError(id: string): void {
    this.friends.update((list) =>
      list.map((person) =>
        person.id === id ? { ...person, avatarUrl: null } : person
      )
    );
  }

  async handleContinue(): Promise<void> {
    const venue = this.venueName().trim();

    if (!venue) {
      this.venueNameTouched.set(true);
      return;
    }

    if (!this.creatorName().trim()) {
      this.showNameModal.set(true);
      return;
    }

    await this.createTable();
  }

  confirmName(): void {
    if (!this.creatorName().trim()) return;
    localStorage.setItem('splitmate_creator_name', this.creatorName().trim());
    this.showNameModal.set(false);
    this.createTable();
  }

  async createTable(): Promise<void> {
    this.showNameModal.set(false);    const venue = this.venueName().trim();
    const hostName = this.creatorName().trim();
    const selectedFriends = this.friends().filter((f) => f.selected);

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    try {
      const table = await this.tableService.createTable(venue, hostName);

      for (const friend of selectedFriends) {
        await this.tableService.addParticipant(friend.name, false);
      }

      if (selectedFriends.length > 0) {
        this.tableService.saveFriendNames(selectedFriends.map((f) => f.name));
      }

      this.router.navigate(['/table', table.code], { replaceUrl: true });
    } catch {
      this.errorMessage.set('Não foi possível criar a mesa. Tente novamente.');
    } finally {
      this.isSubmitting.set(false);
    }
  }
}