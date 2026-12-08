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

  // ─── Itens Salvos ─────────────────────────────────────────────────────────
  savedItems = signal<FavoriteItem[]>([]);

  // ─── Form state ───────────────────────────────────────────────────────────
  itemName      = signal('');
  priceRaw      = signal('');
  quantity      = signal(1);
  selectedIds   = signal<string[]>([]);
  saveAsFav     = signal(false);
  isSubmitting  = signal(false);
  failedAvatarIds    = signal<Record<string, boolean>>({});

  // ─── Computed ─────────────────────────────────────────────────────────────
  /** Participantes que ainda não pagaram (podem ser adicionados em itens) */
  participants = computed(() =>
    (this.tableService.currentTable()?.participants ?? []).filter(p => !p.hasPaid)
  );

  itemPriceCents = computed(() => {
    const digits = this.priceRaw().replace(/\D/g, '');
    return parseInt(digits || '0', 10);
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

  allSelected = computed(() =>
    this.participants().length > 0 &&
    this.participants().every(p => this.selectedIds().includes(p.id))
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
      this.priceRaw.set(this.formatPrice(prefill.priceCents.toString()));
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

  setQuantity(raw: string): void {
    const val = parseInt(raw.replace(/\D/g, ''), 10);
    this.quantity.set(isNaN(val) || val < 1 ? 1 : val);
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
    this.priceRaw.set(this.formatPrice((item.priceCents).toString()));
    this.quantity.set(1);
  }

  selectAll(): void {
    if (this.allSelected()) {
      this.selectedIds.set([]);
    } else {
      this.selectedIds.set(this.participants().map(p => p.id));
    }
    this.haptic.light();
  }

  formatPrice(rawValue: string): string {
    const digits = rawValue.replace(/\D/g, '');
    if (!digits) return 'R$ 0,00';
    const cents = parseInt(digits, 10);
    const reais = Math.floor(cents / 100);
    const centsPart = (cents % 100).toString().padStart(2, '0');
    return `R$ ${reais.toLocaleString('pt-BR')},${centsPart}`;
  }

  onPriceInput(rawValue: string): void {
    this.priceRaw.set(this.formatPrice(rawValue));
  }

  toggleSaveAsFav(): void {
    this.saveAsFav.update(v => !v);
  }

  isFavorite(): boolean {
    return this.storage.isFavorite(this.itemName().trim());
  }

  // ─── Avatares ─────────────────────────────────────────────────────────────
  getAvatar(_person: Participant): null {
    return null;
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
