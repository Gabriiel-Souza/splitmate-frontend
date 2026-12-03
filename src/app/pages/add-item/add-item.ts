import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { TableService } from '../../services/table.service';
import { NotificationService } from '../../services/notification.service';
import { LoadingService } from '../../services/loading.service';
import { StorageService, FavoriteItem } from '../../services/storage.service';
import { HapticService } from '../../services/haptic.service';
import { Participant } from '../../models/table.models';

@Component({
  selector: 'app-add-item',
  templateUrl: './add-item.html',
  styleUrl: './add-item.css',
})
export class AddItem implements OnInit {
  private router       = inject(Router);
  private route        = inject(ActivatedRoute);
  tableService         = inject(TableService);
  private notification = inject(NotificationService);
  private loading      = inject(LoadingService);
  private storage      = inject(StorageService);
  private haptic       = inject(HapticService);

  readonly userAvatarUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAqyQvNzkLu8B1pcW4rk_0kHZw1dSY-H7VsgV6fvyO5PeWBykDmux-bmSknnW168FY5Jycm0hkNEGHDAbZpuvy8wPFjlFtTQmxGYzwTIshOilLs-M_vDuNSbbnlepm9tqzoeQbrADN5iTFWtK6rm-sou-pVa8TGDBHL1PZAoQ0k7dCsDoCv3LclrpM_FCmvUs-qjMUstpgzmfHrShur0GataokJZUln3COP3VraubU';

  private readonly knownAvatars: Record<string, string> = {
    'Gabriel Rocha': 'https://lh3.googleusercontent.com/aida-public/AB6AXuAZ7raX36IMRT3To4Gu85U5-vf2GgK3jkYWHPY3WuH7VLHFMLjxvVeloNfHlXYMVQpw1TbcqRI_Z_GTW5kyMC58phL4zgVj-rIN8sDKNMUVtFoFBLMU7ZPJYfgnLzzvCzzLtdh5NDfB8_FKXV6XV7YilC4F_lg2YdPbFi_KdNB7AQ3CK-_4cnRXncCHZV8wYkuJNlS0bYGDVXxSavF3AYwg1Fx_9uUcXYikV-PlBY0',
    Gabriel: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAZ7raX36IMRT3To4Gu85U5-vf2GgK3jkYWHPY3WuH7VLHFMLjxvVeloNfHlXYMVQpw1TbcqRI_Z_GTW5kyMC58phL4zgVj-rIN8sDKNMUVtFoFBLMU7ZPJYfgnLzzvCzzLtdh5NDfB8_FKXV6XV7YilC4F_lg2YdPbFi_KdNB7AQ3CK-_4cnRXncCHZV8wYkuJNlS0bYGDVXxSavF3AYwg1Fx_9uUcXYikV-PlBY0',
    'Douglas Silva': 'https://lh3.googleusercontent.com/aida-public/AB6AXuDGpb2WgoBTHJVEK5F-f0V_tUlYybd0vLjLcPYo7YdFUrwrrFtsPfj9y4NI6BErtc7aJlzls1YX8G7ovmWnSNPFJk-4T32piW0DLz_PjaydylcLnH8zHtnzy-T3mR_oxuKB7rtpRaNtywB1TLEeWPlCVsIgpkYOcHu_q8wOM5YWZx0U1WodH6oSBTEFPg5NmYkQUbEesspc5Dv9VK884jpLPePSn1_QBFeRC0p22Zc',
    Douglas: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDGpb2WgoBTHJVEK5F-f0V_tUlYybd0vLjLcPYo7YdFUrwrrFtsPfj9y4NI6BErtc7aJlzls1YX8G7ovmWnSNPFJk-4T32piW0DLz_PjaydylcLnH8zHtnzy-T3mR_oxuKB7rtpRaNtywB1TLEeWPlCVsIgpkYOcHu_q8wOM5YWZx0U1WodH6oSBTEFPg5NmYkQUbEesspc5Dv9VK884jpLPePSn1_QBFeRC0p22Zc',
    'Vinicius Lima': 'https://lh3.googleusercontent.com/aida-public/AB6AXuBPT_FL-rKoRXznPHEBP5A-4WPceTquloWjcbaG-oMl6lII6MTPWeFa-QfcSpI_-Bzfcb4OjeX0wVttCWkjqE0izI847fZ75H9kTic0s84xYDjPRDyOTx3OLinIqkG2FKL8ghZWczJ4ABvxUz4qqB-2SVD6zDc6lHE9bfSfKMBR4-ngpVuoizGjUCUDdKIyhvjQQYzrK7roXDSBuDEs4sm_D2y85PODMbm1gC0k72M',
    Vinicius: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBPT_FL-rKoRXznPHEBP5A-4WPceTquloWjcbaG-oMl6lII6MTPWeFa-QfcSpI_-Bzfcb4OjeX0wVttCWkjqE0izI847fZ75H9kTic0s84xYDjPRDyOTx3OLinIqkG2FKL8ghZWczJ4ABvxUz4qqB-2SVD6zDc6lHE9bfSfKMBR4-ngpVuoizGjUCUDdKIyhvjQQYzrK7roXDSBuDEs4sm_D2y85PODMbm1gC0k72M',
    'Isabella Mendes': 'https://lh3.googleusercontent.com/aida-public/AB6AXuDvFJZm6pzonjO4Z4k9uj8MRXnbjeTh_W2-KXUrNlQBKXVbU1rcdGS9UWqSkMlDspw5I9DbkR8GzfBBDInJi0glcLzbzjYiC0ThhOSMZeBheCN2Y0rf6SxbUFP7uZeggtahul7eyLggU_Pwdp6oTHqifWXWsSeeqMTyWkXmUUk-R3TpWEtn7pymWRuATl7amULbNoyUFF5-a9h-Vg0DLaIb8Iz5dZv6qgIVQYiJLrw',
    Isabella: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDvFJZm6pzonjO4Z4k9uj8MRXnbjeTh_W2-KXUrNlQBKXVbU1rcdGS9UWqSkMlDspw5I9DbkR8GzfBBDInJi0glcLzbzjYiC0ThhOSMZeBheCN2Y0rf6SxbUFP7uZeggtahul7eyLggU_Pwdp6oTHqifWXWsSeeqMTyWkXmUUk-R3TpWEtn7pymWRuATl7amULbNoyUFF5-a9h-Vg0DLaIb8Iz5dZv6qgIVQYiJLrw',
  };

  // ─── Itens Salvos ─────────────────────────────────────────────────────────
  savedItems = signal<FavoriteItem[]>([]);

  // ─── Form state ───────────────────────────────────────────────────────────
  itemName      = signal('');
  priceRaw      = signal('');
  quantity      = signal(1);
  selectedIds   = signal<string[]>([]);
  saveAsFav     = signal(false);
  isSubmitting  = signal(false);
  userAvatarFailed   = signal(false);
  failedAvatarIds    = signal<Record<string, boolean>>({});

  // ─── Computed ─────────────────────────────────────────────────────────────
  /** Participantes que ainda não pagaram (podem ser adicionados em itens) */
  participants = computed(() =>
    (this.tableService.currentTable()?.participants ?? []).filter(p => !p.hasPaid)
  );

  itemPriceCents = computed(() => {
    const cleaned = this.priceRaw()
      .replace(/[^\d,\.]/g, '')
      .replace('.', '')
      .replace(',', '.');
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : Math.round(parsed * 100);
  });

  totalCents = computed(() => this.itemPriceCents() * this.quantity());

  splitCount = computed(() => this.selectedIds().length);

  perPersonCents = computed(() =>
    this.splitCount() > 0 ? Math.round(this.totalCents() / this.splitCount()) : 0
  );

  canSubmit = computed(() =>
    this.itemName().trim().length > 0 &&
    this.itemPriceCents() > 0 &&
    this.splitCount() > 0
  );

  // ─── Lifecycle ────────────────────────────────────────────────────────────
  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code');
    if (code && !this.tableService.currentTable()) {
      this.tableService.loadTableByCode(code);
    }

    // Carrega favoritos do storage
    this.savedItems.set(this.storage.getSavedItems());

    // Pré-preenche campos se voltou da tela de itens salvos
    const prefill = (window.history.state as { prefill?: { name: string; priceCents: number } })?.prefill;
    if (prefill) {
      this.itemName.set(prefill.name);
      this.priceRaw.set((prefill.priceCents / 100).toFixed(2).replace('.', ','));
    }

    // Pré-seleciona o usuário atual
    const myId = this.tableService.currentParticipantId();
    if (myId) this.selectedIds.set([myId]);
  }

  // ─── Navegação ────────────────────────────────────────────────────────────
  goBack(): void {
    const code = this.tableService.currentTable()?.code;
    code ? this.router.navigate(['/table', code]) : this.router.navigate(['/']);
  }

  goToSavedItems(): void {
    const code = this.tableService.currentTable()?.code;
    if (code) this.router.navigate(['/table', code, 'saved-items']);
  }

  // ─── Formulário ───────────────────────────────────────────────────────────
  decrementQty(): void {
    if (this.quantity() > 1) this.quantity.update(q => q - 1);
  }

  incrementQty(): void {
    this.quantity.update(q => q + 1);
  }

  toggleParticipant(id: string): void {
    const list = this.selectedIds();
    this.selectedIds.set(
      list.includes(id) ? list.filter(i => i !== id) : [...list, id]
    );
    this.haptic.light();
  }

  isSelected(id: string): boolean {
    return this.selectedIds().includes(id);
  }

  quickAdd(item: FavoriteItem): void {
    this.itemName.set(item.name);
    this.priceRaw.set((item.priceCents / 100).toFixed(2).replace('.', ','));
    this.quantity.set(1);
  }

  toggleSaveAsFav(): void {
    this.saveAsFav.update(v => !v);
  }

  isFavorite(): boolean {
    return this.storage.isFavorite(this.itemName().trim());
  }

  // ─── Avatares ─────────────────────────────────────────────────────────────
  getAvatar(person: Participant): string | null {
    if (this.failedAvatarIds()[person.id]) return null;
    return this.knownAvatars[person.name] ?? null;
  }

  markFailed(id: string): void {
    this.failedAvatarIds.update(prev => ({ ...prev, [id]: true }));
  }

  isCurrentUser(person: Participant): boolean {
    return person.id === this.tableService.currentParticipantId();
  }

  // ─── Submit ───────────────────────────────────────────────────────────────
  async handleAddItem(): Promise<void> {
    if (!this.canSubmit() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.loading.show();

    try {
      await this.tableService.addItem(
        this.itemName().trim(),
        this.itemPriceCents(),
        this.quantity(),
        this.selectedIds()
      );

      // Navega imediatamente — toast aparece na tela de destino
      // Salva como favorito se solicitado
      if (this.saveAsFav()) {
        this.storage.saveFavoriteItem(this.itemName().trim(), this.itemPriceCents());
      }

      const name = this.itemName().trim();
      this.haptic.success();
      this.goBack();
      this.notification.show(`"${name}" adicionado à mesa!`);
    } catch {
      // erro silencioso — table service já trata
    } finally {
      this.isSubmitting.set(false);
      this.loading.hide();
    }
  }
}
