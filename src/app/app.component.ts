import { Component, inject } from '@angular/core';
import { I18nService } from './services/i18n.service';
import { AppStore } from './store/app.store';
import { HeaderComponent } from './components/header/header.component';
import { TheoryControlsComponent } from './components/theory-controls/theory-controls.component';
import { FretboardComponent } from './components/fretboard/fretboard.component';
import { ChordDiagramComponent } from './components/chord-diagram/chord-diagram.component';
import { PianoKeyboardComponent } from './components/piano-keyboard/piano-keyboard.component';
import { PianoChordPanelComponent } from './components/piano-chord-panel/piano-chord-panel.component';
import { SongPlayerComponent } from './components/song-player/song-player.component';
import { ReverseChordBarComponent } from './components/reverse-chord-bar/reverse-chord-bar.component';
import { CircleOfFifthsComponent } from './components/circle-of-fifths/circle-of-fifths.component';
import { ImprovProgressionComponent } from './components/improv-progression/improv-progression.component';

export type { UiTheme } from './store/app.store';

@Component({
  selector: 'app-root',
  imports: [
    HeaderComponent,
    TheoryControlsComponent,
    FretboardComponent,
    ChordDiagramComponent,
    PianoKeyboardComponent,
    PianoChordPanelComponent,
    SongPlayerComponent,
    ReverseChordBarComponent,
    CircleOfFifthsComponent,
    ImprovProgressionComponent
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  readonly i18n = inject(I18nService);
  readonly store = inject(AppStore);
}
