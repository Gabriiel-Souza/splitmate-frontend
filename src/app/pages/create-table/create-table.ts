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

  readonly userAvatarUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAqyQvNzkLu8B1pcW4rk_0kHZw1dSY-H7VsgV6fvyO5PeWBykDmux-bmSknnW168FY5Jycm0hkNEGHDAbZpuvy8wPFjlFtTQmxGYzwTIshOilLs-M_vDuNSbbnlepm9tqzoeQbrADN5iTFWtK6rm-sou-pVa8TGDBHL1PZAoQ0k7dCsDoCv3LclrpM_FCmvUs-qjMUstpgzmfHrShur0GataokJZUln3COP3VraubU';

  readonly creatorAvatarUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAD6QYkxTOSIQ3aNLiU0cv8xue3T1pPGEGurGnu0jx3eJbUJN4PJ542bu7KGCRuyOoT__YNhP_yqOpQc43a1P0vbyDHu32TDwQbEfV1nCMTCxJPx6JSRvxIGKY_8kLZN5M62UUMFeqw4MCUgU2B5x6mK2Ie7orsdrUuCksD8m8toURE8PnsElPd--gcVM01RglsIwhHbnItBK0maFCacfmNL3Ma-HYMrGnFy9c6WaM';

  private readonly defaultAvatars: Record<string, string> = {
    'Douglas Silva':
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC6Ns3w9YBIkY7oJeAYfdhiD1etZT_C_MZYZ76mTOdktqzmnWc9k8ksJZKT-P27PN4fVxgy193ychwT5RyHgHLcUCTKby-QpsDloesx9k_kH8GYm0J8Mihuc4NfSJ8pW3FlMbV_mPhRwLFEprigm0voznyjwlnel3IFSjuwrVasVN7_5VmzUzKtQT9UaoqVR9zMUSt9diMx6F1pINMBag3OxU0mAYzqQRZSNqb7Ek',
    'Vinicius Lima':
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD0cYo4XNVu1tgqV-7q058r3FkJgjJezbsyg2PQN0d9I8_Q2DEv_0I31L5Ug_1fG6AvLkZwKRDncBENRw1-TBR3XESgSDSA-bxsY8JolfxAYAsQcivVt5f0dqQVXh_SA_t21v0VdkQ4TjlRGt0vgH5EV5oJPNzt2RDeWHcGg3pYQF3n_TqK6WdK0cEtnSFhG0dFMbPOz1sWSejTODuqiCxaYZGyvJAQncXBcZVq3nQ',
    'Isabella Mendes':
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDX04bb5Ny2YDm9t2-OPTiO3SFZJ1C78VgUnSPFa7PWd6H85w3c5E8Vf58tmE6kPfOwUtYsXcutfrdJu0dUp2vLdctwHBQsNmos4alLDo-kaHEZ3koybJvZP79uzrjZ7gbpy04alfiJfrDHQ00CK8_ARoSAx3-LDKJvJPwwt1ftFoTas_nwjwurqYpmoSnxSbx-mD_7rPLAJ8vZt2EWjcKmv4ERqQm252WmhpdOs30',
  };

  creatorName = signal('Gabriel Rocha');
  venueName = signal('Bar do Zé & Petiscos');
  venuePhotoPreview = signal<string | null>(null);
  userAvatarFailed = signal(false);
  creatorAvatarFailed = signal(false);

  activeTab = signal<'all' | 'added'>('all');
  searchTerm = signal('');
  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);

  showGuestModal = signal(false);
  newGuestName = signal('');

  friends = signal<SelectableFriend[]>([]);

  ngOnInit(): void {
    const savedNames = this.tableService.getSavedFriendNames();
    const initialNames =
      savedNames.length > 0
        ? savedNames
        : ['Douglas Silva', 'Vinicius Lima', 'Isabella Mendes'];

    this.friends.set(
      initialNames.map((name, index) => ({
        id: `friend-${index}-${name}`,
        name,
        avatarUrl: this.defaultAvatars[name] ?? null,
        selected: index < 2 && savedNames.length === 0,
      }))
    );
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
        avatarUrl: this.defaultAvatars[name] ?? null,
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
    const venue = this.venueName().trim() || 'Mesa SplitMate';
    const hostName = this.creatorName().trim() || 'Gabriel Rocha';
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