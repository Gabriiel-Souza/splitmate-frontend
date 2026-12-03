import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { StorageService, FavoriteItem } from '../../services/storage.service';
import { TableService } from '../../services/table.service';

@Component({
  selector: 'app-saved-items',
  templateUrl: './saved-items.html',
  styleUrl: './saved-items.css',
})
export class SavedItems implements OnInit {
  private router  = inject(Router);
  private route   = inject(ActivatedRoute);
  private storage = inject(StorageService);
  tableService    = inject(TableService);

  readonly userAvatarUrl =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAqyQvNzkLu8B1pcW4rk_0kHZw1dSY-H7VsgV6fvyO5PeWBykDmux-bmSknnW168FY5Jycm0hkNEGHDAbZpuvy8wPFjlFtTQmxGYzwTIshOilLs-M_vDuNSbbnlepm9tqzoeQbrADN5iTFWtK6rm-sou-pVa8TGDBHL1PZAoQ0k7dCsDoCv3LclrpM_FCmvUs-qjMUstpgzmfHrShur0GataokJZUln3COP3VraubU';

  userAvatarFailed = signal(false);
  items            = signal<FavoriteItem[]>([]);

  // ─── Estado do modal de edição ────────────────────────────────────────────
  editingItem  = signal<FavoriteItem | null>(null);
  editName     = signal('');
  editPriceRaw = signal('');

  ngOnInit(): void {
    this.items.set(this.storage.getSavedItems());
  }

  // ─── Navegação ────────────────────────────────────────────────────────────

  goBack(): void {
    const code = this.tableService.currentTable()?.code;
    code
      ? this.router.navigate(['/table', code, 'add-item'])
      : this.router.navigate(['/']);
  }

  /** Volta ao formulário com os campos pré-preenchidos */
  addToForm(item: FavoriteItem): void {
    const code = this.tableService.currentTable()?.code;
    const target = code ? ['/table', code, 'add-item'] : ['/'];
    this.router.navigate(target, {
      state: { prefill: { name: item.name, priceCents: item.priceCents } },
    });
  }

  // ─── Remover ──────────────────────────────────────────────────────────────

  showRemoveConfirm = signal(false);
  itemToRemove      = signal('');

  requestRemove(name: string): void {
    this.itemToRemove.set(name);
    this.showRemoveConfirm.set(true);
  }

  confirmRemove(): void {
    this.storage.removeFavoriteItem(this.itemToRemove());
    this.items.set(this.storage.getSavedItems());
    this.showRemoveConfirm.set(false);
  }

  removeItem(name: string): void {
    this.storage.removeFavoriteItem(name);
    this.items.set(this.storage.getSavedItems());
  }

  // ─── Editar ───────────────────────────────────────────────────────────────

  openEdit(item: FavoriteItem): void {
    this.editingItem.set(item);
    this.editName.set(item.name);
    this.editPriceRaw.set((item.priceCents / 100).toFixed(2).replace('.', ','));
  }

  closeEdit(): void {
    this.editingItem.set(null);
  }

  saveEdit(): void {
    const original = this.editingItem();
    if (!original) return;

    const newName  = this.editName().trim();
    const newPrice = this.parsePriceToCents(this.editPriceRaw());

    if (!newName || newPrice <= 0) return;

    // Remove o antigo e salva com o novo nome/preço
    this.storage.removeFavoriteItem(original.name);
    this.storage.saveFavoriteItem(newName, newPrice);

    this.items.set(this.storage.getSavedItems());
    this.closeEdit();
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private parsePriceToCents(raw: string): number {
    const cleaned = raw.replace(/[^\d,\.]/g, '').replace('.', '').replace(',', '.');
    const parsed  = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : Math.round(parsed * 100);
  }

  get editPriceCents(): number {
    return this.parsePriceToCents(this.editPriceRaw());
  }

  canSaveEdit(): boolean {
    return this.editName().trim().length > 0 && this.editPriceCents > 0;
  }
}
