import { Component, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { TableService } from '../../services/table.service';

interface SelectableFriend {
  id: string;
  name: string;
  selected: boolean;
}

@Component({
  selector: 'app-create-table',
  templateUrl: './create-table.html',
  styleUrl: './create-table.css',
})
export class CreateTable {
  private router = inject(Router);
  private tableService = inject(TableService);

  venueName = signal('');
  creatorName = signal('Gabriel');
  searchQuery = signal('');
  newFriendName = signal('');
  activeTab = signal<'all' | 'added'>('all');
  isSubmitting = signal(false);

  friends = signal<SelectableFriend[]>([
    { id: '1', name: 'Douglas', selected: false },
    { id: '2', name: 'Vinicius', selected: false },
    { id: '3', name: 'Isabella', selected: false },
    { id: '4', name: 'Jessé', selected: false },
    { id: '5', name: 'Paula', selected: false },
    { id: '6', name: 'Daniel', selected: false },
  ]);

  filteredFriends = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const tab = this.activeTab();

    return this.friends().filter((friend) => {
      const matchesTab = tab === 'all' || friend.selected;
      const matchesQuery = !query || friend.name.toLowerCase().includes(query);
      return matchesTab && matchesQuery;
    });
  });

  selectedFriends = computed(() => this.friends().filter((f) => f.selected));

  toggleFriend(id: string): void {
    this.friends.update((list) =>
      list.map((friend) =>
        friend.id === id ? { ...friend, selected: !friend.selected } : friend
      )
    );
  }

  addCustomFriend(): void {
    const name = this.newFriendName().trim();
    if (!name) return;

    this.friends.update((list) => [
      { id: crypto.randomUUID(), name, selected: true },
      ...list,
    ]);
    this.newFriendName.set('');
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  async createAndStartTable(): Promise<void> {
    if (this.isSubmitting()) return;
    this.isSubmitting.set(true);

    try {
      const venue = this.venueName().trim() || 'Bar do Zé';
      const creator = this.creatorName().trim() || 'Gabriel';
      const table = await this.tableService.createTable(venue, creator);

      for (const friend of this.selectedFriends()) {
        await this.tableService.addParticipant(friend.name);
      }

      this.router.navigate(['/table', table.code]);
    } finally {
      this.isSubmitting.set(false);
    }
  }
}