import { Component, inject } from '@angular/core';
import { I18nService } from '../../services/i18n.service';
import { AppStore } from '../../store/app.store';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  readonly i18n = inject(I18nService);
  readonly store = inject(AppStore);

  readonly isDesktop = '__TAURI_INTERNALS__' in window;

  toggleTheme(): void {
    this.store.toggleTheme();
  }

  onTuningSelect(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.store.setSelectedTuningId(value);
  }
}
