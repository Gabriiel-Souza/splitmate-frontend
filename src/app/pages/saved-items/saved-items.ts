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
    this.editPriceRaw.set(this.formatPriceInput(item.priceCents.toString()));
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

  private formatPriceInput(rawValue: string): string {
    const digits = rawValue.replace(/\D/g, '');
    if (!digits) return 'R$ 0,00';
    const cents = parseInt(digits, 10);
    const reais = Math.floor(cents / 100);
    const centsPart = (cents % 100).toString().padStart(2, '0');
    return `R$ ${reais.toLocaleString('pt-BR')},${centsPart}`;
  }

  onPriceInput(raw: string): void {
    this.editPriceRaw.set(this.formatPriceInput(raw));
  }

  private parsePriceToCents(raw: string): number {
    const digits = raw.replace(/\D/g, '');
    return parseInt(digits || '0', 10);
  }

  get editPriceCents(): number {
    return this.parsePriceToCents(this.editPriceRaw());
  }

  canSaveEdit(): boolean {
    return this.editName().trim().length > 0 && this.editPriceCents > 0;
  }
}
