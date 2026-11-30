import { Component, inject, input, output } from '@angular/core';
import { DisplayMode, InstrumentMode, NotationLang, TuningDefinition } from '../../models/music.models';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  readonly i18n = inject(I18nService);
  readonly lang = input<NotationLang>('FR');
  readonly displayMode = input<DisplayMode>('NOTES');
  readonly instrumentMode = input<InstrumentMode>('guitar');
  readonly extendedStrings = input<boolean>(false);
  readonly tunings = input<TuningDefinition[]>([]);
  readonly selectedTuningId = input<string>('standard');
  readonly leftHanded = input<boolean>(false);
  readonly theme = input<'solarized' | 'rosewood'>('solarized');
  readonly activeTab = input<'explorer' | 'songs'>('explorer');

  readonly langChange = output<NotationLang>();
  readonly displayModeChange = output<DisplayMode>();
  readonly instrumentModeChange = output<InstrumentMode>();
  readonly extendedStringsChange = output<boolean>();
  readonly tuningChange = output<string>();
  readonly leftHandedChange = output<boolean>();
  readonly themeChange = output<'solarized' | 'rosewood'>();
  readonly tabChange = output<'explorer' | 'songs'>();

  readonly isDesktop = '__TAURI_INTERNALS__' in window;

  toggleTheme(): void {
    this.themeChange.emit(this.theme() === 'solarized' ? 'rosewood' : 'solarized');
  }

  onTuningSelect(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.tuningChange.emit(value);
  }
}
