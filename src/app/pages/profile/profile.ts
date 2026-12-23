import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ProfileService } from '../../services/profile.service';
import { NotificationService } from '../../services/notification.service';
import { HapticService } from '../../services/haptic.service';
import { HistoryService } from '../../services/history.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile {
  private router = inject(Router);
  profileService = inject(ProfileService);
  private notification = inject(NotificationService);
  private haptic = inject(HapticService);
  private historyService = inject(HistoryService);

  isEditing = signal(false);
  editName = signal('');
  showClearHistoryModal = signal(false);

  goBack(): void {
    this.router.navigate(['/']);
  }

  startEditing(): void {
    this.editName.set(this.profileService.name());
    this.isEditing.set(true);
  }

  cancelEditing(): void {
    this.isEditing.set(false);
    this.editName.set('');
  }

  saveName(): void {
    const name = this.editName().trim();
    if (!name) return;

    this.profileService.setName(name);
    this.isEditing.set(false);
    this.haptic.success();
    this.notification.show('Nome atualizado! ✓');
  }

  confirmClearHistory(): void {
    this.historyService.clearHistory();
    this.showClearHistoryModal.set(false);
    this.haptic.warning();
    this.notification.show('Histórico limpo');
  }
}
