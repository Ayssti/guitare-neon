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
  readonly tunings = input<TuningDefinition[]>([]);
  readonly selectedTuningId = input<string>('standard');
  readonly activeTab = input<'explorer' | 'songs'>('explorer');

  readonly langChange = output<NotationLang>();
  readonly displayModeChange = output<DisplayMode>();
  readonly instrumentModeChange = output<InstrumentMode>();
  readonly tuningChange = output<string>();
  readonly tabChange = output<'explorer' | 'songs'>();

  readonly isElectron = Boolean((window as unknown as { electronAPI?: { isElectron?: boolean } }).electronAPI?.isElectron);

  onTuningSelect(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.tuningChange.emit(value);
  }
}
