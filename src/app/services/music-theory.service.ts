import { Injectable } from '@angular/core';
import {
  ChordDefinition,
  ChordVoicing,
  DiatonicChord,
  HarmonicRole,
  NotationLang,
  NoteIdentity,
  PianoVoicing,
  ScaleDefinition,
  TuningDefinition,
  VoicingCategory,
  VoicingDifficulty
} from '../models/music.models';
import { UiLang } from './i18n.service';

export const NATURAL_LETTERS_EN = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const NATURAL_LETTERS_FR = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
export const NATURAL_PITCHES = [0, 2, 4, 5, 7, 9, 11];

export const KEY_ROOTS: NoteIdentity[] = [
  { letterIndex: 0, accidental: 0, pitchClass: 0 },   // C
  { letterIndex: 0, accidental: 1, pitchClass: 1 },   // C#
  { letterIndex: 1, accidental: -1, pitchClass: 1 },  // Db
  { letterIndex: 1, accidental: 0, pitchClass: 2 },   // D
  { letterIndex: 2, accidental: -1, pitchClass: 3 },  // Eb
  { letterIndex: 2, accidental: 0, pitchClass: 4 },   // E
  { letterIndex: 3, accidental: 0, pitchClass: 5 },   // F
  { letterIndex: 3, accidental: 1, pitchClass: 6 },   // F#
  { letterIndex: 4, accidental: -1, pitchClass: 6 },  // Gb
  { letterIndex: 4, accidental: 0, pitchClass: 7 },   // G
  { letterIndex: 5, accidental: -1, pitchClass: 8 },  // Ab
  { letterIndex: 5, accidental: 0, pitchClass: 9 },   // A
  { letterIndex: 6, accidental: -1, pitchClass: 10 }, // Bb
  { letterIndex: 6, accidental: 0, pitchClass: 11 }   // B
];

export const SCALES: ScaleDefinition[] = [
  {
    id: 'major',
    nameFr: 'Majeure (Ionien)',
    nameEn: 'Major (Ionian)',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degreeOffsets: [0, 1, 2, 3, 4, 5, 6],
    intervalLabels: ['R', '2', '3', '4', '5', '6', '7'],
    isHeptatonic: true
  },
  {
    id: 'natural_minor',
    nameFr: 'Mineure Naturelle (Éolien)',
    nameEn: 'Natural Minor (Aeolian)',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degreeOffsets: [0, 1, 2, 3, 4, 5, 6],
    intervalLabels: ['R', '2', 'b3', '4', '5', 'b6', 'b7'],
    isHeptatonic: true
  },
  {
    id: 'harmonic_minor',
    nameFr: 'Mineure Harmonique',
    nameEn: 'Harmonic Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    degreeOffsets: [0, 1, 2, 3, 4, 5, 6],
    intervalLabels: ['R', '2', 'b3', '4', '5', 'b6', '7'],
    isHeptatonic: true
  },
  {
    id: 'melodic_minor',
    nameFr: 'Mineure Mélodique',
    nameEn: 'Melodic Minor',
    intervals: [0, 2, 3, 5, 7, 9, 11],
    degreeOffsets: [0, 1, 2, 3, 4, 5, 6],
    intervalLabels: ['R', '2', 'b3', '4', '5', '6', '7'],
    isHeptatonic: true
  },
  {
    id: 'dorian',
    nameFr: 'Dorien',
    nameEn: 'Dorian',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    degreeOffsets: [0, 1, 2, 3, 4, 5, 6],
    intervalLabels: ['R', '2', 'b3', '4', '5', '6', 'b7'],
    isHeptatonic: true
  },
  {
    id: 'phrygian',
    nameFr: 'Phrygien',
    nameEn: 'Phrygian',
    intervals: [0, 1, 3, 5, 7, 8, 10],
    degreeOffsets: [0, 1, 2, 3, 4, 5, 6],
    intervalLabels: ['R', 'b2', 'b3', '4', '5', 'b6', 'b7'],
    isHeptatonic: true
  },
  {
    id: 'lydian',
    nameFr: 'Lydien',
    nameEn: 'Lydian',
    intervals: [0, 2, 4, 6, 7, 9, 11],
    degreeOffsets: [0, 1, 2, 3, 4, 5, 6],
    intervalLabels: ['R', '2', '3', '#4', '5', '6', '7'],
    isHeptatonic: true
  },
  {
    id: 'mixolydian',
    nameFr: 'Mixolydien',
    nameEn: 'Mixolydian',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    degreeOffsets: [0, 1, 2, 3, 4, 5, 6],
    intervalLabels: ['R', '2', '3', '4', '5', '6', 'b7'],
    isHeptatonic: true
  },
  {
    id: 'locrian',
    nameFr: 'Locrien',
    nameEn: 'Locrian',
    intervals: [0, 1, 3, 5, 6, 8, 10],
    degreeOffsets: [0, 1, 2, 3, 4, 5, 6],
    intervalLabels: ['R', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
    isHeptatonic: true
  },
  {
    id: 'pentatonic_major',
    nameFr: 'Pentatonique Majeure',
    nameEn: 'Major Pentatonic',
    intervals: [0, 2, 4, 7, 9],
    degreeOffsets: [0, 1, 2, 4, 5],
    intervalLabels: ['R', '2', '3', '5', '6'],
    isHeptatonic: false
  },
  {
    id: 'pentatonic_minor',
    nameFr: 'Pentatonique Mineure',
    nameEn: 'Minor Pentatonic',
    intervals: [0, 3, 5, 7, 10],
    degreeOffsets: [0, 2, 3, 4, 6],
    intervalLabels: ['R', 'b3', '4', '5', 'b7'],
    isHeptatonic: false
  },
  {
    id: 'blues',
    nameFr: 'Gamme Blues',
    nameEn: 'Blues Scale',
    intervals: [0, 3, 5, 6, 7, 10],
    degreeOffsets: [0, 2, 3, 4, 4, 6],
    intervalLabels: ['R', 'b3', '4', 'b5', '5', 'b7'],
    isHeptatonic: false
  }
];

export const CHORDS: ChordDefinition[] = [
  { id: 'maj', symbol: '', nameFr: 'Majeur', nameEn: 'Major', intervals: [0, 4, 7], degreeOffsets: [0, 2, 4], intervalLabels: ['R', '3', '5'] },
  { id: 'min', symbol: 'm', nameFr: 'Mineur', nameEn: 'Minor', intervals: [0, 3, 7], degreeOffsets: [0, 2, 4], intervalLabels: ['R', 'b3', '5'] },
  { id: 'dim', symbol: 'dim', nameFr: 'Diminué', nameEn: 'Diminished', intervals: [0, 3, 6], degreeOffsets: [0, 2, 4], intervalLabels: ['R', 'b3', 'b5'] },
  { id: 'aug', symbol: 'aug', nameFr: 'Augmenté', nameEn: 'Augmented', intervals: [0, 4, 8], degreeOffsets: [0, 2, 4], intervalLabels: ['R', '3', '#5'] },
  { id: 'sus2', symbol: 'sus2', nameFr: 'Sus2', nameEn: 'Sus2', intervals: [0, 2, 7], degreeOffsets: [0, 1, 4], intervalLabels: ['R', '2', '5'] },
  { id: 'sus4', symbol: 'sus4', nameFr: 'Sus4', nameEn: 'Sus4', intervals: [0, 5, 7], degreeOffsets: [0, 3, 4], intervalLabels: ['R', '4', '5'] },
  { id: '5', symbol: '5', nameFr: 'Power Chord (5)', nameEn: 'Power Chord (5)', intervals: [0, 7], degreeOffsets: [0, 4], intervalLabels: ['R', '5'] },
  { id: 'maj7', symbol: 'maj7', nameFr: 'Majeur 7', nameEn: 'Major 7', intervals: [0, 4, 7, 11], degreeOffsets: [0, 2, 4, 6], intervalLabels: ['R', '3', '5', '7'] },
  { id: '7', symbol: '7', nameFr: 'Dominante 7', nameEn: 'Dominant 7', intervals: [0, 4, 7, 10], degreeOffsets: [0, 2, 4, 6], intervalLabels: ['R', '3', '5', 'b7'] },
  { id: 'm7', symbol: 'm7', nameFr: 'Mineur 7', nameEn: 'Minor 7', intervals: [0, 3, 7, 10], degreeOffsets: [0, 2, 4, 6], intervalLabels: ['R', 'b3', '5', 'b7'] },
  { id: 'm7b5', symbol: 'm7♭5', nameFr: 'Demi-diminué (m7♭5)', nameEn: 'Half-Diminished', intervals: [0, 3, 6, 10], degreeOffsets: [0, 2, 4, 6], intervalLabels: ['R', 'b3', 'b5', 'b7'] },
  { id: 'dim7', symbol: 'dim7', nameFr: 'Diminué 7', nameEn: 'Diminished 7', intervals: [0, 3, 6, 9], degreeOffsets: [0, 2, 4, 6], intervalLabels: ['R', 'b3', 'b5', 'bb7'] },
  { id: 'mMaj7', symbol: 'mMaj7', nameFr: 'Mineur Maj7', nameEn: 'Minor Maj7', intervals: [0, 3, 7, 11], degreeOffsets: [0, 2, 4, 6], intervalLabels: ['R', 'b3', '5', '7'] },
  { id: 'add9', symbol: 'add9', nameFr: 'Add9', nameEn: 'Add9', intervals: [0, 4, 7, 2], degreeOffsets: [0, 2, 4, 1], intervalLabels: ['R', '3', '5', '9'] },
  { id: '6', symbol: '6', nameFr: 'Majeur 6', nameEn: 'Major 6', intervals: [0, 4, 7, 9], degreeOffsets: [0, 2, 4, 5], intervalLabels: ['R', '3', '5', '6'] },
  { id: 'm6', symbol: 'm6', nameFr: 'Mineur 6', nameEn: 'Minor 6', intervals: [0, 3, 7, 9], degreeOffsets: [0, 2, 4, 5], intervalLabels: ['R', 'b3', '5', '6'] },
  { id: '7sus4', symbol: '7sus4', nameFr: '7 Sus4', nameEn: '7 Sus4', intervals: [0, 5, 7, 10], degreeOffsets: [0, 3, 4, 6], intervalLabels: ['R', '4', '5', 'b7'] },
  { id: '9', symbol: '9', nameFr: 'Dominante 9', nameEn: 'Dominant 9', intervals: [0, 4, 7, 10, 2], degreeOffsets: [0, 2, 4, 6, 1], intervalLabels: ['R', '3', '5', 'b7', '9'] },
  { id: 'maj9', symbol: 'maj9', nameFr: 'Majeur 9', nameEn: 'Major 9', intervals: [0, 4, 7, 11, 2], degreeOffsets: [0, 2, 4, 6, 1], intervalLabels: ['R', '3', '5', '7', '9'] },
  { id: 'm9', symbol: 'm9', nameFr: 'Mineur 9', nameEn: 'Minor 9', intervals: [0, 3, 7, 10, 2], degreeOffsets: [0, 2, 4, 6, 1], intervalLabels: ['R', 'b3', '5', 'b7', '9'] },
  { id: '7#9', symbol: '7♯9', nameFr: '7♯9 (Hendrix)', nameEn: '7♯9 (Hendrix)', intervals: [0, 4, 7, 10, 3], degreeOffsets: [0, 2, 4, 6, 1], intervalLabels: ['R', '3', '5', 'b7', '#9'] },
  { id: '7b9', symbol: '7♭9', nameFr: 'Dominante 7♭9', nameEn: 'Dominant 7♭9', intervals: [0, 4, 7, 10, 1], degreeOffsets: [0, 2, 4, 6, 1], intervalLabels: ['R', '3', '5', 'b7', 'b9'] },
  { id: '13', symbol: '13', nameFr: 'Dominante 13', nameEn: 'Dominant 13', intervals: [0, 4, 7, 10, 9], degreeOffsets: [0, 2, 4, 6, 5], intervalLabels: ['R', '3', '5', 'b7', '13'] }
];

export const TUNINGS: TuningDefinition[] = [
  { id: 'standard', name: 'Standard (E A D G B E)', midiNotes: [40, 45, 50, 55, 59, 64] },
  { id: 'drop_d', name: 'Drop D (D A D G B E)', midiNotes: [38, 45, 50, 55, 59, 64] },
  { id: 'eb_standard', name: 'E♭ Standard (E♭ A♭ D♭ G♭ B♭ E♭)', midiNotes: [39, 44, 49, 54, 58, 63] },
  { id: 'dadgad', name: 'DADGAD (D A D G A D)', midiNotes: [38, 45, 50, 55, 57, 62] }
];

export const GUITAR_7_TUNINGS: TuningDefinition[] = [
  { id: 'standard_7', name: 'Standard 7 (B E A D G B E)', midiNotes: [35, 40, 45, 50, 55, 59, 64] },
  { id: 'drop_a_7', name: 'Drop A 7 (A E A D G B E)', midiNotes: [33, 40, 45, 50, 55, 59, 64] },
  { id: 'bb_standard_7', name: 'B♭ Standard 7 (B♭ E♭ A♭ D♭ G♭ B♭ E♭)', midiNotes: [34, 39, 44, 49, 54, 58, 63] }
];

export const BASS_4_TUNINGS: TuningDefinition[] = [
  { id: 'bass_standard_4', name: 'Standard 4 (E A D G)', midiNotes: [28, 33, 38, 43] },
  { id: 'bass_drop_d_4', name: 'Drop D 4 (D A D G)', midiNotes: [26, 33, 38, 43] },
  { id: 'bass_eb_4', name: 'E♭ Standard 4 (E♭ A♭ D♭ G♭)', midiNotes: [27, 32, 37, 42] },
  { id: 'bass_d_4', name: 'D Standard 4 (D G C F)', midiNotes: [26, 31, 36, 41] }
];

export const BASS_5_TUNINGS: TuningDefinition[] = [
  { id: 'bass_standard_5', name: 'Standard 5 (B E A D G)', midiNotes: [23, 28, 33, 38, 43] },
  { id: 'bass_drop_a_5', name: 'Drop A 5 (A E A D G)', midiNotes: [21, 28, 33, 38, 43] },
  { id: 'bass_tenor_5', name: 'High-C 5 (E A D G C)', midiNotes: [28, 33, 38, 43, 48] }
];

export interface ReverseChordMatch {
  root: NoteIdentity;
  chordId: string;
  bass: NoteIdentity | null; // non-null if slash/inversion
  score: number;
  isExact: boolean;
  omittedFifth: boolean;
}

export interface CompatibleScaleMatch {
  root: NoteIdentity;
  scale: ScaleDefinition;
}

export interface KeyHarmonyInfo {
  keySignatureCount: number; // positive = sharps, negative = flats
  accidentals: string[];
  subdominant: NoteIdentity;
  dominant: NoteIdentity;
  relative: { root: NoteIdentity; scaleId: 'major' | 'natural_minor' };
  secondaryDominants: { label: string; root: NoteIdentity; chordId: string }[];
  modalBorrowings: { label: string; root: NoteIdentity; chordId: string }[];
}

export type ProgressionStyleId = 'jazz' | 'blues' | 'bossa' | 'neosoul' | 'funk' | 'pop' | 'rock' | 'lofi';

export interface ProgressionPreset {
  styleId: ProgressionStyleId;
  nameFr: string;
  nameEn: string;
  bpm: number;
  variants: {
    labelFr: string;
    labelEn: string;
    bpm?: number;
    steps: { degreeSemitones: number; chordId: string }[];
  }[];
}

export const PROGRESSION_PRESETS: ProgressionPreset[] = [
  {
    styleId: 'jazz',
    nameFr: 'Jazz',
    nameEn: 'Jazz',
    bpm: 112,
    variants: [
      {
        labelFr: 'II–V–I–VI classique',
        labelEn: 'Classic II–V–I–VI',
        steps: [
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '7' },
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 9, chordId: '7' }
        ]
      },
      {
        labelFr: 'Cycle Autumn Leaves (8 mes.)',
        labelEn: 'Autumn Leaves Cycle (8 bars)',
        bpm: 116,
        steps: [
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '7' },
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 11, chordId: 'm7b5' },
          { degreeSemitones: 4, chordId: '7' },
          { degreeSemitones: 9, chordId: 'm7' },
          { degreeSemitones: 9, chordId: 'm7' }
        ]
      },
      {
        labelFr: 'II–V–I mineur',
        labelEn: 'Minor II–V–I',
        bpm: 106,
        steps: [
          { degreeSemitones: 2, chordId: 'm7b5' },
          { degreeSemitones: 7, chordId: '7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 0, chordId: 'm7' }
        ]
      },
      {
        labelFr: 'Turnaround I–VI–II–V',
        labelEn: 'Turnaround I–VI–II–V',
        bpm: 122,
        steps: [
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 9, chordId: 'm7' },
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '9' }
        ]
      },
      {
        labelFr: 'Cycle de quartes (Fly Me · 8 mes.)',
        labelEn: 'Cycle of 4ths (Fly Me · 8 bars)',
        bpm: 118,
        steps: [
          { degreeSemitones: 9, chordId: 'm7' },
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '7' },
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 11, chordId: 'm7b5' },
          { degreeSemitones: 4, chordId: '7' },
          { degreeSemitones: 9, chordId: 'm7' }
        ]
      },
      {
        labelFr: 'Jazz Blues (12 mes.)',
        labelEn: 'Jazz Blues (12 bars)',
        bpm: 124,
        steps: [
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 6, chordId: 'dim7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 9, chordId: '7' },
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '9' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      }
    ]
  },
  {
    styleId: 'blues',
    nameFr: 'Blues',
    nameEn: 'Blues',
    bpm: 94,
    variants: [
      {
        labelFr: 'Blues 12 mesures classique',
        labelEn: 'Classic 12-Bar Blues',
        steps: [
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 7, chordId: '9' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      },
      {
        labelFr: 'Quick-Change (4 mes.)',
        labelEn: 'Quick-Change (4 bars)',
        steps: [
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      },
      {
        labelFr: 'Blues Mineur (12 mes.)',
        labelEn: 'Minor Blues (12 bars)',
        bpm: 86,
        steps: [
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 5, chordId: 'm7' },
          { degreeSemitones: 5, chordId: 'm7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 8, chordId: 'maj7' },
          { degreeSemitones: 7, chordId: '7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      },
      {
        labelFr: 'Slow Blues (8 mes.)',
        labelEn: 'Slow Blues (8 bars)',
        bpm: 72,
        steps: [
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 7, chordId: '7' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 7, chordId: '9' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      },
      {
        labelFr: 'Blues Gospel / Stormy (8 mes.)',
        labelEn: 'Gospel / Stormy Blues (8 bars)',
        bpm: 82,
        steps: [
          { degreeSemitones: 0, chordId: '9' },
          { degreeSemitones: 5, chordId: '9' },
          { degreeSemitones: 0, chordId: '9' },
          { degreeSemitones: 0, chordId: '7' },
          { degreeSemitones: 5, chordId: '9' },
          { degreeSemitones: 6, chordId: 'dim7' },
          { degreeSemitones: 0, chordId: '9' },
          { degreeSemitones: 7, chordId: '9' }
        ]
      }
    ]
  },
  {
    styleId: 'bossa',
    nameFr: 'Bossa Nova',
    nameEn: 'Bossa Nova',
    bpm: 124,
    variants: [
      {
        labelFr: 'Ipanema feel (8 mes.)',
        labelEn: 'Ipanema Feel (8 bars)',
        steps: [
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 2, chordId: '7' },
          { degreeSemitones: 2, chordId: '7' },
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '7' },
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      },
      {
        labelFr: 'Blue Bossa mineur (8 mes.)',
        labelEn: 'Blue Bossa Minor (8 bars)',
        bpm: 128,
        steps: [
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 5, chordId: 'm7' },
          { degreeSemitones: 5, chordId: 'm7' },
          { degreeSemitones: 2, chordId: 'm7b5' },
          { degreeSemitones: 7, chordId: '7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 0, chordId: 'm7' }
        ]
      },
      {
        labelFr: 'Bossa douce (4 mes.)',
        labelEn: 'Smooth Bossa (4 bars)',
        bpm: 116,
        steps: [
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 9, chordId: '7' },
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '9' }
        ]
      },
      {
        labelFr: 'Bossa modulant (8 mes.)',
        labelEn: 'Modulating Bossa (8 bars)',
        bpm: 118,
        steps: [
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 5, chordId: 'm7' },
          { degreeSemitones: 10, chordId: '7' },
          { degreeSemitones: 3, chordId: 'maj7' },
          { degreeSemitones: 2, chordId: 'm7b5' },
          { degreeSemitones: 7, chordId: '7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      }
    ]
  },
  {
    styleId: 'neosoul',
    nameFr: 'Neo-Soul',
    nameEn: 'Neo-Soul',
    bpm: 84,
    variants: [
      {
        labelFr: 'IVmaj7–iii7–ii7–Imaj7',
        labelEn: 'IVmaj7–iii7–ii7–Imaj7',
        steps: [
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 4, chordId: 'm7' },
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 0, chordId: 'maj7' }
        ]
      },
      {
        labelFr: 'Groove mineur 9',
        labelEn: 'Minor 9 Groove',
        steps: [
          { degreeSemitones: 9, chordId: 'm7' },
          { degreeSemitones: 2, chordId: '9' },
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 4, chordId: '7' }
        ]
      },
      {
        labelFr: 'Soul velouté (ii7–V9–iii7–VI7)',
        labelEn: 'Lush Soul (ii7–V9–iii7–VI7)',
        bpm: 78,
        steps: [
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '9' },
          { degreeSemitones: 4, chordId: 'm7' },
          { degreeSemitones: 9, chordId: '7' }
        ]
      },
      {
        labelFr: 'Montée Gospel (8 mes.)',
        labelEn: 'Gospel Walkup (8 bars)',
        bpm: 88,
        steps: [
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 2, chordId: '7' },
          { degreeSemitones: 4, chordId: 'm7' },
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 7, chordId: '9' },
          { degreeSemitones: 9, chordId: 'm7' },
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '9' }
        ]
      }
    ]
  },
  {
    styleId: 'funk',
    nameFr: 'Funk',
    nameEn: 'Funk',
    bpm: 104,
    variants: [
      {
        labelFr: 'Vamp Dorien (i7–IV7)',
        labelEn: 'Dorian Vamp (i7–IV7)',
        steps: [
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 5, chordId: '7' },
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 5, chordId: '9' }
        ]
      },
      {
        labelFr: 'Funk Mixolydien (I9–IV9)',
        labelEn: 'Mixolydian Funk (I9–IV9)',
        bpm: 108,
        steps: [
          { degreeSemitones: 0, chordId: '9' },
          { degreeSemitones: 0, chordId: '9' },
          { degreeSemitones: 5, chordId: '9' },
          { degreeSemitones: 0, chordId: '9' }
        ]
      },
      {
        labelFr: 'Descente Soul-Funk',
        labelEn: 'Soul-Funk Descent',
        bpm: 100,
        steps: [
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 10, chordId: 'maj' },
          { degreeSemitones: 8, chordId: 'maj7' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      },
      {
        labelFr: 'Acid Jazz / Disco (8 mes.)',
        labelEn: 'Acid Jazz / Disco (8 bars)',
        bpm: 112,
        steps: [
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '9' },
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '9' },
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 4, chordId: 'm7' },
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '9' }
        ]
      }
    ]
  },
  {
    styleId: 'pop',
    nameFr: 'Pop',
    nameEn: 'Pop',
    bpm: 118,
    variants: [
      {
        labelFr: 'I–V–vi–IV (Classique)',
        labelEn: 'I–V–vi–IV (Classic)',
        steps: [
          { degreeSemitones: 0, chordId: 'maj' },
          { degreeSemitones: 7, chordId: 'maj' },
          { degreeSemitones: 9, chordId: 'min' },
          { degreeSemitones: 5, chordId: 'maj' }
        ]
      },
      {
        labelFr: 'Ballade vi–IV–I–V',
        labelEn: 'Ballad vi–IV–I–V',
        bpm: 96,
        steps: [
          { degreeSemitones: 9, chordId: 'min' },
          { degreeSemitones: 5, chordId: 'maj' },
          { degreeSemitones: 0, chordId: 'maj' },
          { degreeSemitones: 7, chordId: 'maj' }
        ]
      },
      {
        labelFr: 'Pop moderne (add9)',
        labelEn: 'Modern Pop (add9)',
        bpm: 112,
        steps: [
          { degreeSemitones: 0, chordId: 'add9' },
          { degreeSemitones: 9, chordId: 'm7' },
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 7, chordId: 'sus4' }
        ]
      },
      {
        labelFr: 'Canon (8 mes.)',
        labelEn: 'Canon Loop (8 bars)',
        bpm: 102,
        steps: [
          { degreeSemitones: 0, chordId: 'maj' },
          { degreeSemitones: 7, chordId: 'maj' },
          { degreeSemitones: 9, chordId: 'min' },
          { degreeSemitones: 4, chordId: 'min' },
          { degreeSemitones: 5, chordId: 'maj' },
          { degreeSemitones: 0, chordId: 'maj' },
          { degreeSemitones: 5, chordId: 'maj' },
          { degreeSemitones: 7, chordId: 'maj' }
        ]
      }
    ]
  },
  {
    styleId: 'rock',
    nameFr: 'Rock / Folk',
    nameEn: 'Rock / Folk',
    bpm: 116,
    variants: [
      {
        labelFr: 'Rock Mixolydien (I–♭VII–IV–I)',
        labelEn: 'Mixolydian Rock (I–♭VII–IV–I)',
        steps: [
          { degreeSemitones: 0, chordId: 'maj' },
          { degreeSemitones: 10, chordId: 'maj' },
          { degreeSemitones: 5, chordId: 'maj' },
          { degreeSemitones: 0, chordId: 'maj' }
        ]
      },
      {
        labelFr: 'Cadence Andalouse (i–♭VII–♭VI–V7)',
        labelEn: 'Andalusian Cadence (i–♭VII–♭VI–V7)',
        bpm: 106,
        steps: [
          { degreeSemitones: 0, chordId: 'min' },
          { degreeSemitones: 10, chordId: 'maj' },
          { degreeSemitones: 8, chordId: 'maj' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      },
      {
        labelFr: 'Folk Mineur (i–♭VI–♭III–♭VII)',
        labelEn: 'Acoustic Folk Minor (i–♭VI–♭III–♭VII)',
        bpm: 96,
        steps: [
          { degreeSemitones: 0, chordId: 'min' },
          { degreeSemitones: 8, chordId: 'maj' },
          { degreeSemitones: 3, chordId: 'maj' },
          { degreeSemitones: 10, chordId: 'maj' }
        ]
      },
      {
        labelFr: '50s Doo-Wop (I–vi–IV–V)',
        labelEn: '50s Doo-Wop (I–vi–IV–V)',
        bpm: 108,
        steps: [
          { degreeSemitones: 0, chordId: 'maj' },
          { degreeSemitones: 9, chordId: 'm7' },
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      }
    ]
  },
  {
    styleId: 'lofi',
    nameFr: 'Lo-Fi / Chill',
    nameEn: 'Lo-Fi / Chill',
    bpm: 76,
    variants: [
      {
        labelFr: 'Rainy Day (ii7–V9–Imaj7–IVmaj7)',
        labelEn: 'Rainy Day (ii7–V9–Imaj7–IVmaj7)',
        steps: [
          { degreeSemitones: 2, chordId: 'm7' },
          { degreeSemitones: 7, chordId: '9' },
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 5, chordId: 'maj7' }
        ]
      },
      {
        labelFr: 'Dérive Maj7 (Imaj7–vi7–IVmaj7–iii7)',
        labelEn: 'Dreamy Maj7 Drift (Imaj7–vi7–IVmaj7–iii7)',
        bpm: 72,
        steps: [
          { degreeSemitones: 0, chordId: 'maj7' },
          { degreeSemitones: 9, chordId: 'm7' },
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 4, chordId: 'm7' }
        ]
      },
      {
        labelFr: 'Minuit Mineur (i7–♭VImaj7–iiø7–V7)',
        labelEn: 'Midnight Minor (i7–♭VImaj7–iiø7–V7)',
        bpm: 74,
        steps: [
          { degreeSemitones: 0, chordId: 'm7' },
          { degreeSemitones: 8, chordId: 'maj7' },
          { degreeSemitones: 2, chordId: 'm7b5' },
          { degreeSemitones: 7, chordId: '7' }
        ]
      },
      {
        labelFr: 'Boucle Nostalgique (IVmaj7–V9–iii7–vi7)',
        labelEn: 'Nostalgic Tape Loop (IVmaj7–V9–iii7–vi7)',
        bpm: 80,
        steps: [
          { degreeSemitones: 5, chordId: 'maj7' },
          { degreeSemitones: 7, chordId: '9' },
          { degreeSemitones: 4, chordId: 'm7' },
          { degreeSemitones: 9, chordId: 'm7' }
        ]
      }
    ]
  }
];

export const CIRCLE_OF_FIFTHS_MAJOR: NoteIdentity[] = [
  { letterIndex: 0, accidental: 0, pitchClass: 0 },   // C
  { letterIndex: 4, accidental: 0, pitchClass: 7 },   // G
  { letterIndex: 1, accidental: 0, pitchClass: 2 },   // D
  { letterIndex: 5, accidental: 0, pitchClass: 9 },   // A
  { letterIndex: 2, accidental: 0, pitchClass: 4 },   // E
  { letterIndex: 6, accidental: 0, pitchClass: 11 },  // B
  { letterIndex: 3, accidental: 1, pitchClass: 6 },   // F#
  { letterIndex: 1, accidental: -1, pitchClass: 1 },  // Db
  { letterIndex: 5, accidental: -1, pitchClass: 8 },  // Ab
  { letterIndex: 2, accidental: -1, pitchClass: 3 },  // Eb
  { letterIndex: 6, accidental: -1, pitchClass: 10 }, // Bb
  { letterIndex: 3, accidental: 0, pitchClass: 5 }    // F
];

export const CIRCLE_OF_FIFTHS_MINOR: NoteIdentity[] = [
  { letterIndex: 5, accidental: 0, pitchClass: 9 },   // Am
  { letterIndex: 2, accidental: 0, pitchClass: 4 },   // Em
  { letterIndex: 6, accidental: 0, pitchClass: 11 },  // Bm
  { letterIndex: 3, accidental: 1, pitchClass: 6 },   // F#m
  { letterIndex: 0, accidental: 1, pitchClass: 1 },   // C#m
  { letterIndex: 4, accidental: 1, pitchClass: 8 },   // G#m
  { letterIndex: 2, accidental: -1, pitchClass: 3 },  // Ebm
  { letterIndex: 6, accidental: -1, pitchClass: 10 }, // Bbm
  { letterIndex: 3, accidental: 0, pitchClass: 5 },   // Fm
  { letterIndex: 0, accidental: 0, pitchClass: 0 },   // Cm
  { letterIndex: 4, accidental: 0, pitchClass: 7 },   // Gm
  { letterIndex: 1, accidental: 0, pitchClass: 2 }    // Dm
];

const ROMAN_UPPER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

@Injectable({ providedIn: 'root' })
export class MusicTheoryService {
  readonly roots = KEY_ROOTS;
  readonly scales = SCALES;
  readonly chords = CHORDS;
  readonly tunings = TUNINGS;
  readonly guitar7Tunings = GUITAR_7_TUNINGS;
  readonly bass4Tunings = BASS_4_TUNINGS;
  readonly bass5Tunings = BASS_5_TUNINGS;
  readonly progressions = PROGRESSION_PRESETS;
  private readonly voicingCache = new Map<string, ChordVoicing[]>();

  getTuningsForInstrument(mode: 'guitar' | 'bass', extendedStrings: boolean): TuningDefinition[] {
    if (mode === 'bass') {
      return extendedStrings ? this.bass5Tunings : this.bass4Tunings;
    }
    return extendedStrings ? this.guitar7Tunings : this.tunings;
  }
  readonly circleMajor = CIRCLE_OF_FIFTHS_MAJOR;
  readonly circleMinor = CIRCLE_OF_FIFTHS_MINOR;

  formatAccidental(acc: number): string {
    if (acc === 0) return '';
    if (acc === 1) return '♯';
    if (acc === 2) return '♯♯';
    if (acc === -1) return '♭';
    if (acc === -2) return '♭♭';
    return acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc);
  }

  formatNote(note: NoteIdentity, lang: NotationLang): string {
    const base = lang === 'FR' ? NATURAL_LETTERS_FR[note.letterIndex] : NATURAL_LETTERS_EN[note.letterIndex];
    return `${base}${this.formatAccidental(note.accidental)}`;
  }

  formatNoteAscii(note: NoteIdentity): string {
    const base = NATURAL_LETTERS_EN[note.letterIndex];
    const acc = note.accidental > 0 ? '#'.repeat(note.accidental) : note.accidental < 0 ? 'b'.repeat(-note.accidental) : '';
    return `${base}${acc}`;
  }

  formatInterval(label: string): string {
    return label.replace(/b/g, '♭').replace(/#/g, '♯');
  }

  formatPitchClassFallback(pc: number, lang: NotationLang, preferFlats = false): string {
    const sharpMap: [number, number][] = [
      [0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0],
      [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]
    ];
    const flatMap: [number, number][] = [
      [0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0],
      [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]
    ];
    const [letterIndex, accidental] = (preferFlats ? flatMap : sharpMap)[((pc % 12) + 12) % 12];
    return this.formatNote({ letterIndex, accidental, pitchClass: ((pc % 12) + 12) % 12 }, lang);
  }

  /**
   * Calcule la note exacte (orthographe enharmonique stricte) à partir d'une tonique,
   * d'un décalage de degré diatonique (0..6) et d'un intervalle en demi-tons (0..11).
   */
  spellInterval(root: NoteIdentity, degreeOffset: number, semitones: number): NoteIdentity {
    const letterIndex = (root.letterIndex + degreeOffset) % 7;
    const targetPitch = (root.pitchClass + semitones) % 12;
    const naturalPitch = NATURAL_PITCHES[letterIndex];
    let diff = (targetPitch - naturalPitch + 12) % 12;
    if (diff > 6) diff -= 12; // ramène dans [-5, +6]
    return {
      letterIndex,
      accidental: diff,
      pitchClass: targetPitch
    };
  }

  getScaleById(id: string): ScaleDefinition {
    return this.scales.find(s => s.id === id) ?? this.scales[0];
  }

  getChordById(id: string): ChordDefinition {
    return this.chords.find(c => c.id === id) ?? this.chords[0];
  }

  getScaleNotes(root: NoteIdentity, scaleId: string): NoteIdentity[] {
    const scale = this.getScaleById(scaleId);
    return scale.intervals.map((semitone, idx) =>
      this.spellInterval(root, scale.degreeOffsets[idx], semitone)
    );
  }

  getChordNotes(root: NoteIdentity, chordId: string): NoteIdentity[] {
    const chord = this.getChordById(chordId);
    return chord.intervals.map((semitone, idx) =>
      this.spellInterval(root, chord.degreeOffsets[idx], semitone)
    );
  }

  /**
   * Génère les accords diatoniques (triades ou tétrades) de toute gamme heptatonique.
   */
  getDiatonicChords(root: NoteIdentity, scaleId: string, seventhChords = true): DiatonicChord[] {
    const scale = this.getScaleById(scaleId);
    if (!scale.isHeptatonic) return [];
    const notes = this.getScaleNotes(root, scaleId);
    const result: DiatonicChord[] = [];

    for (let i = 0; i < 7; i++) {
      const n1 = notes[i];
      const n3 = notes[(i + 2) % 7];
      const n5 = notes[(i + 4) % 7];
      const n7 = notes[(i + 6) % 7];

      const i3 = (n3.pitchClass - n1.pitchClass + 12) % 12;
      const i5 = (n5.pitchClass - n1.pitchClass + 12) % 12;
      const i7 = (n7.pitchClass - n1.pitchClass + 12) % 12;

      let chordId = 'maj';

      if (!seventhChords) {
        if (i3 === 4 && i5 === 7) { chordId = 'maj'; }
        else if (i3 === 3 && i5 === 7) { chordId = 'min'; }
        else if (i3 === 3 && i5 === 6) { chordId = 'dim'; }
        else if (i3 === 4 && i5 === 8) { chordId = 'aug'; }
      } else {
        if (i3 === 4 && i5 === 7 && i7 === 11) { chordId = 'maj7'; }
        else if (i3 === 4 && i5 === 7 && i7 === 10) { chordId = '7'; }
        else if (i3 === 3 && i5 === 7 && i7 === 10) { chordId = 'm7'; }
        else if (i3 === 3 && i5 === 6 && i7 === 10) { chordId = 'm7b5'; }
        else if (i3 === 3 && i5 === 6 && i7 === 9) { chordId = 'dim7'; }
        else if (i3 === 3 && i5 === 7 && i7 === 11) { chordId = 'mMaj7'; }
        else if (i3 === 4 && i5 === 8 && i7 === 11) { chordId = 'aug'; }
      }

      const chordDef = this.getChordById(chordId);
      result.push({
        degree: i + 1,
        roman: this.getRomanDegree(n1, chordId, root, scaleId),
        root: n1,
        chordId,
        chordSymbol: chordDef.symbol,
        notes: seventhChords ? [n1, n3, n5, n7] : [n1, n3, n5]
      });
    }
    return result;
  }

  getHarmonicRole(intervalLabel: string | null): HarmonicRole {
    if (!intervalLabel) return 'none';
    if (intervalLabel === 'R') return 'root';
    if (intervalLabel === '3' || intervalLabel === 'b3') return 'third';
    if (intervalLabel === '5' || intervalLabel === 'b5' || intervalLabel === '#5') return 'fifth';
    if (intervalLabel === '7' || intervalLabel === 'b7' || intervalLabel === 'bb7') return 'seventh';
    if (['2', 'b2', '#2', '4', '#4', '6', 'b6', '9', 'b9', '#9', '11', '#11', '13', 'b13'].includes(intervalLabel)) return 'extension';
    return 'scale';
  }

  /**
   * Calcule l'intervalle théorique exact (ex: 'R', '2', 'b3', '#4', '5', 'b7') d'une note cible
   * par rapport à une fondamentale de référence (théorie accords/gammes).
   */
  getIntervalLabelBetween(root: NoteIdentity, target: NoteIdentity): string {
    const semitones = ((target.pitchClass - root.pitchClass) % 12 + 12) % 12;
    if (semitones === 0) return 'R';

    const degreeOffset = (target.letterIndex - root.letterIndex + 7) % 7;
    const majorSemitones = [0, 2, 4, 5, 7, 9, 11];
    let diff = semitones - majorSemitones[degreeOffset];
    if (diff > 6) diff -= 12;
    if (diff < -6) diff += 12;

    if (degreeOffset > 0 && Math.abs(diff) <= 2) {
      const degNum = String(degreeOffset + 1);
      if (diff === 0) return degNum;
      if (diff === 1) return `#${degNum}`;
      if (diff === 2) return `##${degNum}`;
      if (diff === -1) return `b${degNum}`;
      return `bb${degNum}`;
    }

    const chromaticFallback = ['R', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
    return chromaticFallback[semitones];
  }

  /**
   * Résout l'orthographe enharmonique, l'intervalle et le rôle harmonique de toute pitch-class
   * jouée dans un voicing (note d'accord, basse slash ou extension ajoutée type 9/13 d'un Rootless).
   */
  describeVoicingPitchClass(
    chordRoot: NoteIdentity,
    chordId: string,
    chordBass: NoteIdentity | null,
    pitchClass: number
  ): { note: NoteIdentity; intervalLabel: string; role: HarmonicRole; inChord: boolean; isSlashBass: boolean } {
    const pc = ((pitchClass % 12) + 12) % 12;
    const chordDef = this.getChordById(chordId);
    const chordNotes = this.getChordNotes(chordRoot, chordId);
    const chordIdx = chordNotes.findIndex(n => n.pitchClass === pc);

    if (chordIdx >= 0) {
      const intervalLabel = chordDef.intervalLabels[chordIdx];
      return {
        note: chordNotes[chordIdx],
        intervalLabel,
        role: this.getHarmonicRole(intervalLabel),
        inChord: true,
        isSlashBass: !!(chordBass && chordBass.pitchClass === pc && chordBass.pitchClass !== chordRoot.pitchClass)
      };
    }

    if (chordBass && chordBass.pitchClass === pc) {
      const intervalLabel = this.getIntervalLabelBetween(chordRoot, chordBass);
      return {
        note: chordBass,
        intervalLabel,
        role: 'extension',
        inChord: false,
        isSlashBass: true
      };
    }

    const semitones = ((pc - chordRoot.pitchClass) % 12 + 12) % 12;
    const tensionMap: Record<number, { degOffset: number; label: string }> = {
      1: { degOffset: 1, label: 'b9' },
      2: { degOffset: 1, label: '9' },
      3: { degOffset: 1, label: '#9' },
      5: { degOffset: 3, label: '11' },
      6: { degOffset: 3, label: '#11' },
      8: { degOffset: 5, label: 'b13' },
      9: { degOffset: 5, label: '13' }
    };
    const tension = tensionMap[semitones];
    if (tension) {
      return {
        note: this.spellInterval(chordRoot, tension.degOffset, semitones),
        intervalLabel: tension.label,
        role: 'extension',
        inChord: false,
        isSlashBass: false
      };
    }

    const fallbackNote = this.transposeNote(chordRoot, semitones);
    const intervalLabel = this.getIntervalLabelBetween(chordRoot, fallbackNote);
    return {
      note: fallbackNote,
      intervalLabel,
      role: this.getHarmonicRole(intervalLabel),
      inChord: false,
      isSlashBass: false
    };
  }

  /**
   * Parse un symbole d'accord (EN ou FR, ASCII ou Unicode, avec ou sans basse slash, ex: "Am7", "D/F#", "Fa♯ maj7")
   */
  parseChordSymbol(raw: string): { root: NoteIdentity; chordId: string; bass: NoteIdentity | null } | null {
    const clean = raw.trim();
    if (!clean) return null;

    const parseNotePrefix = (text: string): { note: NoteIdentity; rest: string } | null => {
      const frRegex = /^(Do|Ré|Re|Mi|Fa|Sol|La|Si)(#|♯|b|♭)?\s*(.*)$/i;
      const enRegex = /^([A-G])(#|♯|b|♭)?\s*(.*)$/;

      let letterIndex: number;
      let accStr: string;
      let rest: string;

      const frMatch = text.match(frRegex);
      if (frMatch) {
        const map: Record<string, number> = {
          'do': 0, 'ré': 1, 're': 1, 'mi': 2, 'fa': 3, 'sol': 4, 'la': 5, 'si': 6
        };
        letterIndex = map[frMatch[1].toLowerCase()];
        accStr = frMatch[2] || '';
        rest = (frMatch[3] || '').trim();
      } else {
        const enMatch = text.match(enRegex);
        if (!enMatch) return null;
        letterIndex = NATURAL_LETTERS_EN.indexOf(enMatch[1]);
        accStr = enMatch[2] || '';
        rest = (enMatch[3] || '').trim();
      }

      const accidental = (accStr === '#' || accStr === '♯') ? 1 : (accStr === 'b' || accStr === '♭') ? -1 : 0;
      const pitchClass = (NATURAL_PITCHES[letterIndex] + accidental + 12) % 12;
      return { note: { letterIndex, accidental, pitchClass }, rest };
    };

    const parsedRoot = parseNotePrefix(clean);
    if (!parsedRoot) return null;
    const root = parsedRoot.note;
    const suffix = parsedRoot.rest;

    // Parse optional slash bass note (e.g. "D/F#", "C/E", "G/B")
    const slashParts = suffix.split('/');
    const baseSuffix = slashParts[0].trim();
    let bass: NoteIdentity | null = null;
    if (slashParts[1]) {
      const parsedBass = parseNotePrefix(slashParts[1].trim());
      if (parsedBass && parsedBass.note.pitchClass !== root.pitchClass) {
        bass = parsedBass.note;
      }
    }

    const normalized = baseSuffix.replace(/♭/g, 'b').replace(/♯/g, '#').replace(/\s+/g, '').toLowerCase();

    let chordId = 'maj';
    if (normalized === '' || normalized === 'maj' || normalized === 'majeur') chordId = 'maj';
    else if (normalized === 'm' || normalized === 'min' || normalized === '-') chordId = 'min';
    else if (normalized === 'm7' || normalized === 'min7' || normalized === '-7') chordId = 'm7';
    else if (normalized === 'maj7' || normalized === 'm7+' || normalized === 'δ7' || normalized === 'δ') chordId = 'maj7';
    else if (normalized === '7') chordId = '7';
    else if (normalized === 'm7b5' || normalized === 'ø' || normalized === 'ø7' || normalized === 'min7b5') chordId = 'm7b5';
    else if (normalized === 'dim7' || normalized === '°7') chordId = 'dim7';
    else if (normalized === 'dim' || normalized === '°') chordId = 'dim';
    else if (normalized === 'aug' || normalized === '+') chordId = 'aug';
    else if (normalized === 'sus2') chordId = 'sus2';
    else if (normalized === 'sus4' || normalized === 'sus') chordId = 'sus4';
    else if (normalized === '7sus4' || normalized === '7sus') chordId = '7sus4';
    else if (normalized === '5') chordId = '5';
    else if (normalized === '6' || normalized === 'maj6') chordId = '6';
    else if (normalized === 'm6' || normalized === 'min6') chordId = 'm6';
    else if (normalized === 'mmaj7' || normalized === 'minmaj7') chordId = 'mMaj7';
    else if (normalized === 'add9') chordId = 'add9';
    else if (normalized === 'maj9' || normalized === 'δ9') chordId = 'maj9';
    else if (normalized === 'm9' || normalized === 'min9' || normalized === '-9') chordId = 'm9';
    else if (normalized === '7#9' || normalized === '7+9') chordId = '7#9';
    else if (normalized === '7b9' || normalized === '7-9') chordId = '7b9';
    else if (normalized === '13') chordId = '13';
    else if (normalized === '9') chordId = '9';

    return { root, chordId, bass };
  }

  parseRootString(raw: string): NoteIdentity {
    const parsed = this.parseChordSymbol(raw);
    return parsed ? parsed.root : this.roots[0];
  }

  formatChordParts(
    root: NoteIdentity,
    chordId: string,
    lang: NotationLang,
    bass?: NoteIdentity | null
  ): { rootLabel: string; qualityLabel: string; separator: string } {
    const chord = this.getChordById(chordId);
    const rootLabel = this.formatNote(root, lang);
    const bassSuffix = bass && bass.pitchClass !== root.pitchClass ? `/${this.formatNote(bass, lang)}` : '';
    const qualityLabel = `${chord.symbol}${bassSuffix}`;
    if (!qualityLabel) {
      return { rootLabel, qualityLabel: '', separator: '' };
    }
    const wordSuffixes = new Set(['aug', 'dim', 'dim7', 'sus2', 'sus4', '7sus4', 'add9']);
    const separator = chord.symbol && (lang === 'FR' || wordSuffixes.has(chordId)) ? ' ' : '';
    return { rootLabel, qualityLabel, separator };
  }

  formatChordName(root: NoteIdentity, chordId: string, lang: NotationLang, bass?: NoteIdentity | null): string {
    const { rootLabel, qualityLabel, separator } = this.formatChordParts(root, chordId, lang, bass);
    return `${rootLabel}${separator}${qualityLabel}`;
  }

  /**
   * Détermine les classes de hauteur obligatoires selon la théorie musicale :
   * - Fondamentale et tierce (ou sus2/sus4) toujours obligatoires
   * - Quinte obligatoire si altérée (b5 / #5) ou pour les triades / power chords
   * - Septième et extensions (9ème) toujours obligatoires lorsqu'elles font partie de l'accord
   */
  private getRequiredPitchClasses(rootPc: number, chordDef: ChordDefinition): number[] {
    const req = new Set<number>();
    chordDef.intervals.forEach((interval, idx) => {
      const pc = (rootPc + interval) % 12;
      if (idx === 0 || idx === 1) {
        req.add(pc);
      } else if (chordDef.intervals.length <= 3) {
        req.add(pc);
      } else if (interval !== 7) {
        // Sur les accords 4+ sons, seule la quinte juste (7 demi-tons) peut être omise ;
        // b5 (6), #5 (8), 7èmes (9/10/11) et 9ème (2) sont indispensables à l'identité de l'accord.
        req.add(pc);
      }
    });
    return Array.from(req);
  }

  /**
   * Estime le nombre minimal de doigts nécessaires (en autorisant un barré d'index sur minFret).
   */
  private estimateFingers(frets: (number | null)[]): { fingers: number; barreFret: number | null } {
    const frettedEntries = frets
      .map((f, s) => ({ f, s }))
      .filter((e): e is { f: number; s: number } => e.f !== null && e.f > 0);

    if (frettedEntries.length === 0) return { fingers: 0, barreFret: null };

    const minFret = Math.min(...frettedEntries.map(e => e.f));
    const atMin = frettedEntries.filter(e => e.f === minFret);
    const hasOpen = frets.some(f => f === 0);

    if (!hasOpen && atMin.length >= 2) {
      const firstS = atMin[0].s;
      const lastS = atMin[atMin.length - 1].s;
      const canBarre = frets.slice(firstS, lastS + 1).every(f => f !== null && f >= minFret);
      if (canBarre) {
        const extraFingers = frettedEntries.filter(e => e.f > minFret).length;
        return { fingers: 1 + extraFingers, barreFret: minFret };
      }
    }

    // Mini-barré sur 2 ou 3 cordes aiguës adjacentes sur la même frette (ex: forme La ou triades)
    const freqByFret = new Map<number, number[]>();
    for (const e of frettedEntries) {
      const arr = freqByFret.get(e.f) ?? [];
      arr.push(e.s);
      freqByFret.set(e.f, arr);
    }
    let saved = 0;
    for (const [f, strings] of freqByFret.entries()) {
      if (strings.length >= 2) {
        const contiguous = strings[strings.length - 1] - strings[0] === strings.length - 1;
        const higherBlocked = frets.slice(strings[0], strings[strings.length - 1] + 1).some(x => x === null || x < f);
        if (contiguous && !higherBlocked && f === minFret) {
          saved = Math.max(saved, strings.length - 1);
        }
      }
    }

    return { fingers: frettedEntries.length - saved, barreFret: null };
  }

  /**
   * Génère de façon exhaustive et rigoureuse des positions d'accords guitare :
   * 1. Accords ouverts (cordes à vide + variantes résonantes)
   * 2. Positions complètes CAGED / barrés (cordes 6, 5, 4) + Drop 2 (accords 7èmes)
   * 3. Toutes les triades sur les 4 groupes de 3 cordes (1-2-3, 2-3-4, 3-4-5, 4-5-6) × 3 renversements
   *    (et voicings Shell 3 notes pour les accords 7èmes / 9èmes)
   */
  generateVoicings(
    root: NoteIdentity,
    chordId: string,
    tuning: TuningDefinition,
    uiLang: UiLang = 'fr',
    bass?: NoteIdentity | null
  ): ChordVoicing[] {
    const activeBass = bass && bass.pitchClass !== root.pitchClass ? bass : null;
    const cacheKey = `${root.pitchClass}:${chordId}:${tuning.id}:${uiLang}:${activeBass ? `${activeBass.pitchClass}:${activeBass.letterIndex}:${activeBass.accidental}` : 'none'}`;
    const cached = this.voicingCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const numStrings = tuning.midiNotes.length;
    const lastString = numStrings - 1;
    const emptyFrets = (): (number | null)[] => Array.from({ length: numStrings }, () => null);

    const chordDef = this.getChordById(chordId);
    const chordPcs = chordDef.intervals.map(i => (root.pitchClass + i) % 12);
    const chordPitchSet = new Set(chordPcs);
    const allowedPitchSet = new Set(activeBass ? [...chordPcs, activeBass.pitchClass] : chordPcs);
    const requiredPcs = this.getRequiredPitchClasses(root.pitchClass, chordDef);
    const isFr = uiLang === 'fr';

    const voicings: ChordVoicing[] = [];
    const seen = new Set<string>();

    const tryAdd = (
      frets: (number | null)[],
      name: string,
      category: VoicingCategory,
      opts: {
        allowGap?: boolean;
        checkRequired?: boolean;
        maxSpan?: number;
        maxOpenFret?: number;
        allowSlashBass?: boolean;
        forceDifficulty?: VoicingDifficulty;
      } = {}
    ): boolean => {
      const sig = `${category}:${frets.join(',')}`;
      if (seen.has(sig)) return false;

      const playedIndices = frets.map((f, s) => (f !== null ? s : -1)).filter(s => s >= 0);
      if (playedIndices.length < (chordPcs.length === 2 ? 2 : 3)) return false;

      // Vérifie l'absence de corde muette au milieu d'un accord gratté
      if (!opts.allowGap) {
        const firstS = playedIndices[0];
        const lastS = playedIndices[playedIndices.length - 1];
        for (let s = firstS; s <= lastS; s++) {
          if (frets[s] === null) return false;
        }
      }

      const fretted = frets.filter((f): f is number => f !== null && f > 0);
      const hasOpen = frets.some(f => f === 0);
      const minFret = fretted.length ? Math.min(...fretted) : 1;
      const maxFret = fretted.length ? Math.max(...fretted) : 1;
      const maxSpan = opts.maxSpan ?? 4;

      if (fretted.length > 0 && maxFret - minFret > maxSpan) return false;
      if (hasOpen && fretted.length > 0 && maxFret > (opts.maxOpenFret ?? 4)) return false;

      const { fingers, barreFret } = this.estimateFingers(frets);
      if (fingers > 4) return false;

      const pitchSetToCheck = opts.allowSlashBass ? allowedPitchSet : chordPitchSet;
      const presentPcs = new Set<number>();
      for (const s of playedIndices) {
        const pc = (tuning.midiNotes[s] + frets[s]!) % 12;
        if (!pitchSetToCheck.has(pc)) return false;
        presentPcs.add(pc);
      }

      if (opts.checkRequired !== false) {
        if (requiredPcs.some(pc => !presentPcs.has(pc))) return false;
      }

      const span = fretted.length > 1 ? maxFret - minFret : 0;
      const isExtended = chordPcs.length >= 4 && chordId !== 'add9';
      let difficulty: VoicingDifficulty;
      if (opts.forceDifficulty) {
        difficulty = opts.forceDifficulty;
      } else if (barreFret !== null) {
        difficulty = 'barre';
      } else if ((hasOpen || (fingers <= 3 && span <= 3)) && !isExtended) {
        difficulty = 'easy';
      } else if (isExtended || category === 'triad' || category === 'shell') {
        difficulty = hasOpen && fingers <= 3 ? 'easy' : 'jazz';
      } else {
        difficulty = fingers <= 3 && span <= 3 ? 'easy' : 'barre';
      }

      const baseFret = (hasOpen && maxFret <= 4) || maxFret <= 4 ? 1 : minFret;
      seen.add(sig);
      voicings.push({
        name,
        category,
        difficulty,
        frets,
        baseFret,
        ...(barreFret !== null ? { barres: [barreFret] } : {})
      });
      return true;
    };

    // Solveur exact sur cordes contiguës à partir d'une basse (fondamentale)
    const searchBestFullShape = (
      bassString: number,
      bassFret: number,
      minFret: number,
      maxFret: number,
      allowOpen: boolean,
      requireOpen: boolean
    ): (number | null)[] | null => {
      if (bassString >= lastString - 1) return null;
      const perStringOptions: number[][] = [];
      for (let s = bassString + 1; s < numStrings; s++) {
        const openMidi = tuning.midiNotes[s];
        const opts: number[] = [];
        if (allowOpen && chordPitchSet.has(openMidi % 12)) {
          opts.push(0);
        }
        for (let f = Math.max(1, minFret); f <= maxFret; f++) {
          if (chordPitchSet.has((openMidi + f) % 12)) {
            opts.push(f);
          }
        }
        perStringOptions.push(opts);
      }

      let bestShape: (number | null)[] | null = null;
      let bestScore = -Infinity;

      // Teste jusqu'à quelle corde aiguë l'accord s'étend (toujours au moins 3 cordes, 4 si accord 4+ sons & assez de cordes)
      const minSpanStrings = chordPcs.length >= 4 && numStrings - bassString >= 4 ? 3 : 2;
      const minTopString = Math.min(lastString, bassString + minSpanStrings);
      const working: (number | null)[] = emptyFrets();
      working[bassString] = bassFret;

      const dfs = (s: number, topString: number) => {
        if (s > topString) {
          const shape = [...working];
          const hasOpen = shape.some(f => f === 0);
          if (requireOpen && !hasOpen) return;
          if (!allowOpen && hasOpen) return;

          const fretted = shape.filter((f): f is number => f !== null && f > 0);
          if (fretted.length > 0 && Math.max(...fretted) - Math.min(...fretted) > 4) return;
          if (hasOpen && fretted.length > 0 && Math.max(...fretted) > 4) return;

          const presentPcs = new Set<number>();
          for (let i = bassString; i <= topString; i++) {
            presentPcs.add((tuning.midiNotes[i] + shape[i]!) % 12);
          }
          if (requiredPcs.some(pc => !presentPcs.has(pc))) return;

          const { fingers, barreFret } = this.estimateFingers(shape);
          if (fingers > 4) return;

          const span = fretted.length > 1 ? Math.max(...fretted) - Math.min(...fretted) : 0;
          const openCount = shape.filter(f => f === 0).length;
          const playedCount = topString - bassString + 1;
          const hasFifth = chordDef.intervals.includes(7) && presentPcs.has((root.pitchClass + 7) % 12);

          let score = playedCount * 8 + presentPcs.size * 10 - span * 3 - fingers * 2;
          if (hasFifth) score += 4;
          if (requireOpen) score += openCount * 6;
          if (barreFret !== null) score += 2;
          if (topString === lastString) score += 4; // préfère aller jusqu'à la corde 1 quand jouable

          if (score > bestScore) {
            bestScore = score;
            bestShape = shape;
          }
          return;
        }

        const opts = perStringOptions[s - bassString - 1];
        for (const f of opts) {
          working[s] = f;
          dfs(s + 1, topString);
        }
        working[s] = null;
      };

      for (let topS = lastString; topS >= minTopString; topS--) {
        working.fill(null);
        working[bassString] = bassFret;
        dfs(bassString + 1, topS);
      }

      return bestShape;
    };

    const stringLabel = (s: number) => {
      const strNum = numStrings - s;
      return isFr ? `Basse corde ${strNum}` : `String ${strNum} bass`;
    };

    const bassCandidateStrings: number[] = [];
    for (let s = 0; s <= Math.max(0, numStrings - 3); s++) {
      bassCandidateStrings.push(s);
    }

    // =========================================================================
    // 0. ACCORDS SLASH / RENVERSEMENTS À LA BASSE (ex: D/F#, C/E, C/G, Cmaj7/B)
    // =========================================================================
    if (activeBass) {
      const bassName = this.formatNote(activeBass, isFr ? 'FR' : 'EN');
      const invMatchIdx = chordPcs.indexOf(activeBass.pitchClass);
      const invTag = invMatchIdx === 1
        ? (isFr ? '1er renv.' : '1st inv.')
        : invMatchIdx === 2
          ? (isFr ? '2e renv.' : '2nd inv.')
          : invMatchIdx === 3
            ? (isFr ? '3e renv.' : '3rd inv.')
            : null;
      const prefix = invTag ? `${invTag} /${bassName}` : `Slash /${bassName}`;

      for (const bassString of bassCandidateStrings) {
        const openMidi = tuning.midiNotes[bassString];
        let addedOnString = 0;
        for (let f = 0; f <= 12 && addedOnString < 3; f++) {
          if ((openMidi + f) % 12 !== activeBass.pitchClass) continue;
          const allowOpen = f <= 4;
          const minF = f === 0 ? 1 : Math.max(1, f - 2);
          const maxF = f === 0 ? 4 : Math.min(15, f + 3);
          const shape = searchBestFullShape(bassString, f, minF, maxF, allowOpen, false);
          if (shape) {
            const hasOpenInShape = shape.some(x => x === 0);
            const openTag = hasOpenInShape ? (isFr ? ' · À vide' : ' · Open') : '';
            const lbl = `${prefix}${openTag} (${stringLabel(bassString)}${f > 0 ? ` · Fr. ${f}` : ''})`;
            if (tryAdd(shape, lbl, 'full', { maxSpan: 4, maxOpenFret: 4, allowSlashBass: true })) {
              addedOnString++;
            }
          }
          if (f >= 3 && addedOnString < 3) {
            const bwd = searchBestFullShape(bassString, f, Math.max(1, f - 3), f, false, false);
            if (bwd) {
              const minFr = Math.min(...bwd.filter((x): x is number => x !== null && x > 0));
              const lbl = `${prefix} (${stringLabel(bassString)} · Fr. ${minFr})`;
              if (tryAdd(bwd, lbl, 'full', { maxSpan: 4, allowSlashBass: true })) {
                addedOnString++;
              }
            }
          }
        }
      }
    }

    // =========================================================================
    // 1. ACCORDS AVEC CORDES À VIDE (intégrés dans "Accords", adaptés à l'accordage actif)
    // =========================================================================
    for (const bassString of bassCandidateStrings) {
      const openMidi = tuning.midiNotes[bassString];
      for (let f = 0; f <= 4; f++) {
        if ((openMidi + f) % 12 !== root.pitchClass) continue;
        const shape = searchBestFullShape(bassString, f, 1, 4, true, true);
        if (shape) {
          const label = isFr
            ? `Ouvert · Cordes à vide (${stringLabel(bassString)})`
            : `Open · Open strings (${stringLabel(bassString)})`;
          tryAdd(shape, label, 'full', { maxSpan: 4, maxOpenFret: 4 });
        }
      }
    }

    // 1b. Variantes résonantes avec cordes à vide (adaptées à tout accordage : Standard, Drop D, DADGAD, Open G, 7c, Basse)
    const resonantTargetBassPc = activeBass ? activeBass.pitchClass : root.pitchClass;
    // 1b-i : Basse frettée (Fr. 4..10) + cordes aiguës à vide appartenant à l'accord
    for (const bassString of bassCandidateStrings.slice(0, Math.min(3, bassCandidateStrings.length))) {
      const openMidi = tuning.midiNotes[bassString];
      const upperOpenStrings: number[] = [];
      for (let s = bassString + 1; s < numStrings; s++) {
        if (chordPitchSet.has(tuning.midiNotes[s] % 12)) {
          upperOpenStrings.push(s);
        }
      }
      if (upperOpenStrings.length === 0) continue;

      for (let f = 4; f <= 10; f++) {
        if ((openMidi + f) % 12 !== resonantTargetBassPc) continue;
        const frets: (number | null)[] = emptyFrets();
        frets[bassString] = f;
        const used = new Set<number>([resonantTargetBassPc]);
        for (let s = bassString + 1; s < numStrings; s++) {
          const om = tuning.midiNotes[s];
          const isHighOpen = s >= lastString - 1 && chordPitchSet.has(om % 12);
          if (isHighOpen) {
            frets[s] = 0;
            used.add(om % 12);
            continue;
          }
          let chosen: number | null = null;
          let bestLocal = -1;
          for (let fr = Math.max(1, f - 1); fr <= f + 2; fr++) {
            const pc = (om + fr) % 12;
            if (!chordPitchSet.has(pc)) continue;
            const sc = (requiredPcs.includes(pc) && !used.has(pc) ? 10 : used.has(pc) ? 1 : 6);
            if (sc > bestLocal) {
              bestLocal = sc;
              chosen = fr;
            }
          }
          if (chosen === null && chordPitchSet.has(om % 12)) {
            chosen = 0;
          }
          if (chosen !== null) {
            frets[s] = chosen;
            used.add((om + chosen) % 12);
          }
        }
        const fretted = frets.filter((x): x is number => x !== null && x > 0);
        if (frets.some(x => x === 0) && fretted.length >= 2) {
          const minFr = Math.min(...fretted);
          const label = isFr
            ? `Cordes à vide résonantes · Fr. ${minFr}`
            : `Resonant open strings · Fr. ${minFr}`;
          if (tryAdd(frets, label, 'full', { maxSpan: 3, maxOpenFret: 12, allowSlashBass: !!activeBass })) {
            break;
          }
        }
      }
    }

    // 1b-ii : Corde grave à vide (f = 0) + position compacte plus haut sur le manche (ex: La/Mi/Ré à vide, Drop D, DADGAD)
    for (const bassString of bassCandidateStrings) {
      if (tuning.midiNotes[bassString] % 12 !== resonantTargetBassPc) continue;
      let addedDrone = 0;
      for (let anchor = 5; anchor <= 9 && addedDrone < 2; anchor++) {
        const frets: (number | null)[] = emptyFrets();
        frets[bassString] = 0;
        const used = new Set<number>([resonantTargetBassPc]);
        let playable = true;

        for (let s = bassString + 1; s < numStrings; s++) {
          const om = tuning.midiNotes[s];
          let chosen: number | null = null;
          let bestLocal = -1;
          for (let fr = anchor; fr <= anchor + 3; fr++) {
            const pc = (om + fr) % 12;
            if (!chordPitchSet.has(pc)) continue;
            const sc = (requiredPcs.includes(pc) && !used.has(pc) ? 12 : used.has(pc) ? 2 : 7) - (fr - anchor);
            if (sc > bestLocal) {
              bestLocal = sc;
              chosen = fr;
            }
          }
          if (chosen === null && chordPitchSet.has(om % 12)) {
            chosen = 0;
          }
          if (chosen !== null) {
            frets[s] = chosen;
            used.add((om + chosen) % 12);
          } else {
            playable = false;
            break;
          }
        }

        if (!playable) continue;
        const fretted = frets.filter((x): x is number => x !== null && x > 0);
        if (fretted.length >= 2) {
          const minFr = Math.min(...fretted);
          const label = isFr
            ? `Basse à vide (${stringLabel(bassString)}) · Fr. ${minFr}`
            : `Open bass (${stringLabel(bassString)}) · Fr. ${minFr}`;
          if (tryAdd(frets, label, 'full', { maxSpan: 3, maxOpenFret: 12, allowSlashBass: !!activeBass })) {
            addedDrone++;
          }
        }
      }
    }

    // =========================================================================
    // 2. POSITIONS COMPLÈTES (CAGED / BARRÉS) + DROP 2
    // =========================================================================
    for (const bassString of bassCandidateStrings) {
      const openMidi = tuning.midiNotes[bassString];
      const strNum = numStrings - bassString;
      const openName = this.formatPitchClassFallback(openMidi % 12, isFr ? 'FR' : 'EN');
      let added = 0;
      for (let f = 1; f <= 12 && added < 2; f++) {
        if ((openMidi + f) % 12 !== root.pitchClass) continue;

        const fwd = searchBestFullShape(bassString, f, f, Math.min(15, f + 3), false, false);
        if (fwd) {
          const lbl = isFr
            ? `Position ${openName} (Corde ${strNum}) · Fr. ${f}`
            : `${openName}-Shape (String ${strNum}) · Fr. ${f}`;
          if (tryAdd(fwd, lbl, 'full', { maxSpan: 4 })) added++;
        }

        if (f >= 3 && added < 2) {
          const bwd = searchBestFullShape(bassString, f, Math.max(1, f - 3), f, false, false);
          if (bwd) {
            const minFr = Math.min(...bwd.filter((x): x is number => x !== null && x > 0));
            const lbl = isFr
              ? `Position compacte (Corde ${strNum}) · Fr. ${minFr}`
              : `Compact shape (String ${strNum}) · Fr. ${minFr}`;
            if (tryAdd(bwd, lbl, 'full', { maxSpan: 4 })) added++;
          }
        }
      }
    }

    // 2b. Voicings Drop 2 sur 4 cordes adjacentes pour les accords 7èmes (tous les 4 sons présents)
    if (chordPcs.length === 4 && numStrings >= 4) {
      const dropSets: { strings: [number, number, number, number]; fr: string; en: string }[] = [];
      for (let startS = numStrings - 4; startS >= Math.max(0, numStrings - 6); startS--) {
        const hiNum = numStrings - (startS + 3);
        const loNum = numStrings - startS;
        dropSets.push({
          strings: [startS, startS + 1, startS + 2, startS + 3],
          fr: `Drop 2 (cordes ${hiNum}–${loNum})`,
          en: `Drop 2 (strings ${hiNum}–${loNum})`
        });
      }
      const dropTargetBassPc = activeBass && chordPcs.includes(activeBass.pitchClass)
        ? activeBass.pitchClass
        : root.pitchClass;
      const dropInvIdx = chordPcs.indexOf(dropTargetBassPc);
      const dropInvTag = dropInvIdx === 1
        ? (isFr ? ' · 1er renv.' : ' · 1st inv.')
        : dropInvIdx === 2
          ? (isFr ? ' · 2e renv.' : ' · 2nd inv.')
          : dropInvIdx === 3
            ? (isFr ? ' · 3e renv.' : ' · 3rd inv.')
            : '';
      for (const ds of dropSets) {
        const [s0, s1, s2, s3] = ds.strings;
        let foundDrop = 0;
        for (let f0 = 0; f0 <= 12 && foundDrop < 2; f0++) {
          const pc0 = (tuning.midiNotes[s0] + f0) % 12;
          if (pc0 !== dropTargetBassPc) continue;
          const m0 = tuning.midiNotes[s0] + f0;
          const others = chordPcs.filter(pc => pc !== pc0);
          let bestCombo: [number, number, number, number] | null = null;
          let bestSpan = 99;
          for (let f1 = Math.max(0, f0 - 3); f1 <= f0 + 3; f1++) {
            const pc1 = (tuning.midiNotes[s1] + f1) % 12;
            if (!others.includes(pc1)) continue;
            for (let f2 = Math.max(0, f0 - 3); f2 <= f0 + 3; f2++) {
              const pc2 = (tuning.midiNotes[s2] + f2) % 12;
              if (pc2 === pc1 || !others.includes(pc2)) continue;
              for (let f3 = Math.max(0, f0 - 3); f3 <= f0 + 3; f3++) {
                const pc3 = (tuning.midiNotes[s3] + f3) % 12;
                if (pc3 === pc1 || pc3 === pc2 || !others.includes(pc3)) continue;
                const frs = [f0, f1, f2, f3].filter(x => x > 0);
                const span = frs.length > 1 ? Math.max(...frs) - Math.min(...frs) : 0;
                if (span <= 3 && tuning.midiNotes[s1] + f1 > m0 && span < bestSpan) {
                  bestSpan = span;
                  bestCombo = [f0, f1, f2, f3];
                }
              }
            }
          }
          if (bestCombo) {
            const frets: (number | null)[] = emptyFrets();
            frets[s0] = bestCombo[0];
            frets[s1] = bestCombo[1];
            frets[s2] = bestCombo[2];
            frets[s3] = bestCombo[3];
            const nonZeroDrop = bestCombo.filter(x => x > 0);
            const minDropFret = nonZeroDrop.length > 0 ? Math.min(...nonZeroDrop) : 0;
            const lbl = `${isFr ? ds.fr : ds.en}${dropInvTag} · Fr. ${minDropFret}`;
            if (tryAdd(frets, lbl, 'full', { maxSpan: 4, allowSlashBass: dropTargetBassPc !== root.pitchClass })) foundDrop++;
          }
        }
      }
    }

    // =========================================================================
    // 3. SHELL CHORDS (strictement 1–3–7 / 1–7–3, ou 1–3–6 pour 6e, 1–4–♭7 pour 7sus4)
    //    Pas de "shell" 1–3–5 sur les triades simples (elles sont dans Triades).
    // =========================================================================
    const supportsShell = chordPcs.length >= 4 && chordId !== 'add9';
    if (supportsShell && numStrings >= 3) {
      const shellTriples: { pcs: [number, number, number]; tag: string; revTag: string }[] = [];

      const coreShell: [number, number, number] = [chordPcs[0], chordPcs[1], chordPcs[3]];
      const isMinor3 = chordDef.intervals[1] === 3;
      const isSus4 = chordDef.intervals[1] === 5;
      const thirdLbl = isSus4 ? '4' : isMinor3 ? '♭3' : '3';
      const sevIv = chordDef.intervals[3];
      const sevLbl = chordId === '6' || chordId === 'm6'
        ? '6'
        : sevIv === 11
          ? '7'
          : sevIv === 9
            ? '♭♭7'
            : '♭7';
      const coreTag = `1–${thirdLbl}–${sevLbl}`;
      const coreRevTag = `1–${sevLbl}–${thirdLbl}`;

      if (activeBass && chordPcs.includes(activeBass.pitchClass)) {
        const bPc = activeBass.pitchClass;
        const rest = coreShell.includes(bPc)
          ? coreShell.filter(pc => pc !== bPc)
          : [chordPcs[1], chordPcs[3]];
        shellTriples.push({ pcs: [bPc, rest[0], rest[1]], tag: `${coreTag} inv.`, revTag: `${coreTag} inv.` });
      } else {
        shellTriples.push({ pcs: coreShell, tag: coreTag, revTag: coreRevTag });
      }

      // Pour m7b5 / dim7 : ajoute aussi le shell coloré 1–♭5–7 en plus du 1–♭3–7 standard
      if ((chordId === 'm7b5' || chordId === 'dim7') && !activeBass) {
        shellTriples.push({
          pcs: [chordPcs[0], chordPcs[2], chordPcs[3]],
          tag: `1–♭5–${sevLbl}`,
          revTag: `1–${sevLbl}–♭5`
        });
      }

      // Tous les jeux de 3 cordes classiques des Shell Chords :
      // - Skip classique (6–4–3, 5–3–2, 4–2–1…) -> formes 1–7–3 / Freddie Green
      // - Adjacent compact (6–5–4, 5–4–3, 4–3–2, 3–2–1…) -> formes 1–3–7
      // - Skip haut (6–5–3, 5–4–2, 4–3–1…) -> formes 1–3–7 ouvertes / étendues
      const shellStringSets: { strings: [number, number, number]; allowGap: boolean; fr: string; en: string }[] = [];

      // 1) Formes adjacentes (6–5–4, 5–4–3, 4–3–2, 3–2–1)
      for (let s0 = 0; s0 + 2 < numStrings; s0++) {
        const n0 = numStrings - s0;
        const n1 = numStrings - (s0 + 1);
        const n2 = numStrings - (s0 + 2);
        shellStringSets.push({
          strings: [s0, s0 + 1, s0 + 2],
          allowGap: false,
          fr: `cordes ${n0}–${n1}–${n2}`,
          en: `strings ${n0}–${n1}–${n2}`
        });
      }

      // 2) Formes à corde sautée basse (6–4–3, 5–3–2, 4–2–1) — grand classique Jazz
      if (numStrings >= 4) {
        for (let s0 = 0; s0 + 3 < numStrings; s0++) {
          const n0 = numStrings - s0;
          const n1 = numStrings - (s0 + 2);
          const n2 = numStrings - (s0 + 3);
          shellStringSets.push({
            strings: [s0, s0 + 2, s0 + 3],
            allowGap: true,
            fr: `cordes ${n0}–${n1}–${n2}`,
            en: `strings ${n0}–${n1}–${n2}`
          });
        }

        // 3) Formes à corde sautée haute (6–5–3, 5–4–2, 4–3–1)
        for (let s0 = 0; s0 + 3 < numStrings; s0++) {
          const n0 = numStrings - s0;
          const n1 = numStrings - (s0 + 1);
          const n2 = numStrings - (s0 + 3);
          shellStringSets.push({
            strings: [s0, s0 + 1, s0 + 3],
            allowGap: true,
            fr: `cordes ${n0}–${n1}–${n2}`,
            en: `strings ${n0}–${n1}–${n2}`
          });
        }
      }

      for (const sh of shellTriples) {
        const [bassPc, pcA, pcB] = sh.pcs;
        // Teste les deux dispositions : (bass -> A -> B) et (bass -> B -> A), ex: 1–3–7 ET 1–7–3
        const pairOrders: [number, number][] = [[pcA, pcB], [pcB, pcA]];

        for (const set of shellStringSets) {
          const [s0, s1, s2] = set.strings;
          for (const [midPc, topPc] of pairOrders) {
            let added = 0;
            for (let f0 = 0; f0 <= 14 && added < 2; f0++) {
              if ((tuning.midiNotes[s0] + f0) % 12 !== bassPc) continue;
              const midi0 = tuning.midiNotes[s0] + f0;
              const minSearch = f0 === 0 ? 0 : Math.max(0, f0 - 3);
              const maxSearch = f0 === 0 ? 4 : Math.min(16, f0 + 4);

              let bestPair: [number, number] | null = null;
              let bestScore = -Infinity;

              for (let f1 = minSearch; f1 <= maxSearch; f1++) {
                const midi1 = tuning.midiNotes[s1] + f1;
                if (midi1 % 12 !== midPc || midi1 <= midi0) continue;
                for (let f2 = minSearch; f2 <= maxSearch; f2++) {
                  const midi2 = tuning.midiNotes[s2] + f2;
                  if (midi2 % 12 !== topPc || midi2 <= midi1) continue;

                  const nonZero = [f0, f1, f2].filter(x => x > 0);
                  const maxFr = nonZero.length > 0 ? Math.max(...nonZero) : 0;
                  const minFr = nonZero.length > 0 ? Math.min(...nonZero) : 0;
                  const span = nonZero.length > 1 ? maxFr - minFr : 0;
                  const hasOpen = f0 === 0 || f1 === 0 || f2 === 0;

                  if (span > 4) continue;
                  if (hasOpen && maxFr > 4) continue;

                  const score = (hasOpen ? 8 : 0) - span * 6 - maxFr * 0.25;
                  if (score > bestScore) {
                    bestScore = score;
                    bestPair = [f1, f2];
                  }
                }
              }

              if (bestPair) {
                const frets: (number | null)[] = emptyFrets();
                frets[s0] = f0;
                frets[s1] = bestPair[0];
                frets[s2] = bestPair[1];
                const nonZero = [f0, bestPair[0], bestPair[1]].filter(x => x > 0);
                const minFr = nonZero.length > 0 ? Math.min(...nonZero) : 0;
                const hasOpen = f0 === 0 || bestPair[0] === 0 || bestPair[1] === 0;
                const openTag = hasOpen ? (isFr ? ' ouvert' : ' open') : '';
                const orderTag = midPc === pcA ? sh.tag : sh.revTag;
                const lbl = `Shell${openTag} (${orderTag} · ${isFr ? set.fr : set.en})${minFr > 0 ? ` · Fr. ${minFr}` : ''}`;
                if (tryAdd(frets, lbl, 'shell', {
                  allowGap: set.allowGap,
                  checkRequired: false,
                  maxSpan: 4,
                  maxOpenFret: 4,
                  allowSlashBass: !!activeBass
                })) {
                  added++;
                }
              }
            }
          }
        }
      }
    }

    // =========================================================================
    // 4. TRIADES FERMÉES (4 GROUPES DE 3 CORDES ADJACENTES × 3 RENVERSEMENTS)
    // =========================================================================
    if (chordPcs.length >= 3) {
      const triadPcs: [number, number, number] = [chordPcs[0], chordPcs[1], chordPcs[2]];
      const triadPrefix = isFr ? 'Triade' : 'Triad';
      const invNames: [string, string, string] = isFr
        ? ['Fond.', '1er renv.', '2e renv.']
        : ['Root pos.', '1st inv.', '2nd inv.'];

      const adjacentSets: { strings: [number, number, number]; fr: string; en: string }[] = [];
      for (let startS = numStrings - 3; startS >= 0; startS--) {
        const n1 = numStrings - (startS + 2);
        const n2 = numStrings - (startS + 1);
        const n3 = numStrings - startS;
        adjacentSets.push({
          strings: [startS, startS + 1, startS + 2],
          fr: `cordes ${n1}–${n2}–${n3}`,
          en: `strings ${n1}–${n2}–${n3}`
        });
      }

      for (const set of adjacentSets) {
        const [sA, sB, sC] = set.strings;
        const setName = isFr ? set.fr : set.en;

        for (let invIdx = 0; invIdx < 3; invIdx++) {
          const bassPc = triadPcs[invIdx];
          const midPc = triadPcs[(invIdx + 1) % 3];
          const topPc = triadPcs[(invIdx + 2) % 3];
          const orders: [number, number][] = [[midPc, topPc], [topPc, midPc]];

          let bestFrets: [number, number, number] | null = null;
          let bestScore = -Infinity;

          for (let fA = 0; fA <= 14; fA++) {
            if ((tuning.midiNotes[sA] + fA) % 12 !== bassPc) continue;
            const midiA = tuning.midiNotes[sA] + fA;

            for (const [pcB, pcC] of orders) {
              const fBCandidates: number[] = [];
              for (let fB = 0; fB <= 17; fB++) {
                const midiB = tuning.midiNotes[sB] + fB;
                if (midiB % 12 === pcB && midiB > midiA && midiB - midiA <= 11) {
                  fBCandidates.push(fB);
                }
              }

              for (const fB of fBCandidates) {
                const midiB = tuning.midiNotes[sB] + fB;
                for (let fC = 0; fC <= 17; fC++) {
                  const midiC = tuning.midiNotes[sC] + fC;
                  if (midiC % 12 !== pcC || midiC <= midiB || midiC - midiB > 11) continue;

                  const nonZero = [fA, fB, fC].filter(x => x > 0);
                  const minFr = nonZero.length ? Math.min(...nonZero) : 0;
                  const maxFr = nonZero.length ? Math.max(...nonZero) : 0;
                  const span = nonZero.length > 1 ? maxFr - minFr : 0;
                  const hasOpen = fA === 0 || fB === 0 || fC === 0;

                  if (span > 4) continue;
                  if (hasOpen && maxFr > 4) continue;

                  const isCanonicalOrder = pcB === midPc;
                  const score = (isCanonicalOrder ? 20 : 0) - span * 6 - maxFr * 0.6 + (hasOpen ? 2 : 0);
                  if (score > bestScore) {
                    bestScore = score;
                    bestFrets = [fA, fB, fC];
                  }
                }
              }
            }
          }

          if (bestFrets) {
            const frets: (number | null)[] = emptyFrets();
            frets[sA] = bestFrets[0];
            frets[sB] = bestFrets[1];
            frets[sC] = bestFrets[2];
            const label = `${triadPrefix} (${setName}) · ${invNames[invIdx]}`;
            tryAdd(frets, label, 'triad', { checkRequired: false, maxSpan: 4, maxOpenFret: 4 });
          }
        }
      }
    }

    if (this.voicingCache.size >= 200) {
      const oldestKey = this.voicingCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.voicingCache.delete(oldestKey);
      }
    }
    this.voicingCache.set(cacheKey, voicings);
    return voicings;
  }

  /**
   * Génère des voicings piano théoriquement exacts et jouables dans la tessiture C2..C6 (36..84) :
   * slash, état fondamental, renversements, accord ouvert 2 mains, Drop 2 (état fondamental),
   * Shell Jazz et Jazz Rootless Type A / B (Bill Evans / Mark Levine).
   */
  generatePianoVoicings(
    root: NoteIdentity,
    chordId: string,
    uiLang: UiLang = 'fr',
    bass?: NoteIdentity | null
  ): PianoVoicing[] {
    const chordDef = this.getChordById(chordId);
    const isFr = uiLang === 'fr';
    const baseMidi = 48 + root.pitchClass; // C3..B3

    const fitRange = (notes: number[], lh?: number[]): { midiNotes: number[]; leftHandNotes?: number[] } => {
      let arr = [...notes];
      let left = lh ? [...lh] : undefined;
      while (arr.length > 0 && Math.max(...arr) > 84 && Math.min(...arr) - 12 >= 36) {
        arr = arr.map(n => n - 12);
        if (left) left = left.map(n => n - 12);
      }
      while (arr.length > 0 && Math.min(...arr) < 36 && Math.max(...arr) + 12 <= 84) {
        arr = arr.map(n => n + 12);
        if (left) left = left.map(n => n + 12);
      }
      return left ? { midiNotes: arr, leftHandNotes: left } : { midiNotes: arr };
    };

    const splitHandsIfWide = (sorted: number[]): number[] | undefined => {
      if (sorted.length <= 2) return undefined;
      const totalSpan = sorted[sorted.length - 1] - sorted[0];
      if (totalSpan <= 12) return undefined;
      // Cherche une coupe naturelle MG / MD où chaque main couvre <= 12 demi-tons
      for (let cut = 1; cut < sorted.length; cut++) {
        const lhSpan = sorted[cut - 1] - sorted[0];
        const rhSpan = sorted[sorted.length - 1] - sorted[cut];
        if (lhSpan <= 11 && rhSpan <= 12) {
          return sorted.slice(0, cut);
        }
      }
      return [sorted[0]];
    };

    // Construction strictement ascendante de l'état fondamental
    const rootPos: number[] = [];
    chordDef.intervals.forEach((interval, idx) => {
      let note = baseMidi + interval;
      while (idx > 0 && note <= rootPos[idx - 1]) {
        note += 12;
      }
      rootPos.push(note);
    });

    // Pour l'accord 13e (R–3–5–b7–13), un étalement 2 mains R–b7 | 3–5–13 évite un écart injouable de 17 demi-tons à la MD
    const rootPosPlayable = chordId === '13'
      ? fitRange(
          [
            baseMidi,
            baseMidi + 10,
            baseMidi + 16,
            baseMidi + 19,
            baseMidi + 21
          ],
          [baseMidi, baseMidi + 10]
        )
      : fitRange(rootPos, splitHandsIfWide(rootPos));

    const voicings: PianoVoicing[] = [];

    // 0. Accord Slash (MG = basse demandée en C2..B2, MD = accord compact au-dessus)
    const activeBass = bass && bass.pitchClass !== root.pitchClass ? bass : null;
    if (activeBass) {
      const bassName = this.formatNote(activeBass, isFr ? 'FR' : 'EN');
      const bassMidi = 36 + activeBass.pitchClass; // C2..B2 (36..47), entièrement visible sur le clavier C2..C6
      const rhBase = chordId === '13'
        ? [baseMidi + 4, baseMidi + 7, baseMidi + 10, baseMidi + 21]
        : rootPos;
      let rhNotes = rhBase.map(n => n);
      while (rhNotes.length > 0 && rhNotes[0] <= bassMidi + 4) {
        rhNotes = rhNotes.map(n => n + 12);
      }
      const all = Array.from(new Set([bassMidi, ...rhNotes])).sort((a, b) => a - b);
      const fitted = fitRange(all, [bassMidi]);
      voicings.push({
        name: isFr ? `Basse /${bassName} (MG + MD)` : `Slash /${bassName} (LH + RH)`,
        ...fitted,
        kind: 'slash'
      });
    }

    // 1. État fondamental
    voicings.push({
      name: isFr ? 'État fondamental' : 'Root position',
      ...rootPosPlayable,
      kind: 'inversion',
      inversionIndex: 0
    });

    // 1b. Renversements strictement ascendants (basse garantie sur la 3e, 5e ou 7e/6e/9e)
    const maxInv = Math.min(3, chordDef.intervals.length - 1);
    const invNames = isFr
      ? ['1er renversement', '2e renversement', '3e renversement']
      : ['1st inversion', '2nd inversion', '3rd inversion'];

    for (let inv = 1; inv <= maxInv; inv++) {
      const bassIv = chordDef.intervals[inv];
      let invBassMidi = baseMidi + bassIv;
      if (invBassMidi >= 64) invBassMidi -= 12;

      let invNotes: number[];
      if (chordDef.intervals.length <= 4) {
        // Position serrée : toutes les autres classes de hauteur triées par distance ascendante au-dessus de la basse
        const others = chordDef.intervals
          .filter((_, i) => i !== inv)
          .map(iv => ((iv - bassIv) % 12 + 12) % 12)
          .sort((a, b) => a - b);
        invNotes = [invBassMidi, ...others.map(d => invBassMidi + d)];
      } else {
        // Accords à 5 sons (9, maj9, m9, 7#9, 7b9, 13) : renversement serré des 4 sons de base + extension placée musicalement
        const coreIvs = chordDef.intervals.slice(0, 4);
        const extIv = chordDef.intervals[4];
        const coreOthers = coreIvs
          .filter((_, i) => i !== inv)
          .map(iv => ((iv - bassIv) % 12 + 12) % 12)
          .sort((a, b) => a - b);
        const coreNotes = [invBassMidi, ...coreOthers.map(d => invBassMidi + d)];

        let extMidi = invBassMidi + (((extIv - bassIv) % 12 + 12) % 12);
        if (extMidi <= invBassMidi) extMidi += 12;

        // Règles d'harmonie : la #9 doit toujours sonner au-dessus de la 3ce majeure ; la 13e au-dessus de la b7
        if (chordId === '7#9') {
          const thirdPc = (root.pitchClass + 4) % 12;
          const thirdMidi = coreNotes.find(m => m % 12 === thirdPc) ?? invBassMidi;
          while (extMidi <= thirdMidi) extMidi += 12;
        } else if (chordId === '13') {
          const seventhPc = (root.pitchClass + 10) % 12;
          const seventhMidi = coreNotes.find(m => m % 12 === seventhPc) ?? invBassMidi;
          while (extMidi <= seventhMidi) extMidi += 12;
        }

        invNotes = Array.from(new Set([...coreNotes, extMidi])).sort((a, b) => a - b);
      }

      const fitted = fitRange(invNotes, splitHandsIfWide(invNotes));
      voicings.push({
        name: invNames[inv - 1],
        ...fitted,
        kind: 'inversion',
        inversionIndex: inv
      });
    }

    // 2. Accord ouvert (2 mains équilibrées : basse MG en C2..B2 + structure ouverte jouable MD)
    if (chordDef.intervals.length >= 3) {
      const bassNote = baseMidi - 12 >= 36 ? baseMidi - 12 : baseMidi; // C2..B2
      let openNotes: number[];
      let openLh: number[];

      if (chordDef.intervals.length === 3) {
        // Triade ouverte : MG = Fondamentale, MD = Quinte + Fondamentale + Tierce (écart <= 9 demi-tons)
        const fifth = baseMidi + chordDef.intervals[2];
        const octaveRoot = baseMidi + 12;
        const highThird = baseMidi + 12 + chordDef.intervals[1];
        openNotes = Array.from(new Set([bassNote, fifth, octaveRoot, highThird])).sort((a, b) => a - b);
        openLh = [bassNote];
      } else if (chordId === '13') {
        // 13e ouvert : MG = R + b7, MD = 3 + 5 + 13
        openLh = [bassNote, bassNote + 10];
        const rh = [baseMidi + 4, baseMidi + 7, baseMidi + 9];
        openNotes = Array.from(new Set([...openLh, ...rh])).sort((a, b) => a - b);
      } else if (chordDef.intervals.length === 4) {
        // Tétrade ouverte : MG = Fondamentale, MD = 5 + 7(ou 6/9) + 3 haute (écart <= 10 demi-tons)
        const fifth = baseMidi + chordDef.intervals[2];
        let fourthTone = baseMidi + chordDef.intervals[3];
        if (fourthTone <= fifth) fourthTone += 12;
        let highThird = baseMidi + chordDef.intervals[1];
        while (highThird <= fourthTone) highThird += 12;
        openLh = [bassNote];
        openNotes = Array.from(new Set([bassNote, fifth, fourthTone, highThird])).sort((a, b) => a - b);
      } else {
        // 5 sons (9, maj9, m9, 7b9, 7#9) : MG = R + 5 (ou R), MD = 3 + 7 + 9
        openLh = [bassNote, bassNote + chordDef.intervals[2]];
        const rhRaw = [chordDef.intervals[1], chordDef.intervals[3], chordDef.intervals[4]];
        const rh: number[] = [];
        rhRaw.forEach((iv, idx) => {
          let n = baseMidi + iv;
          while (n <= openLh[openLh.length - 1] + 2) n += 12;
          while (idx > 0 && n <= rh[idx - 1]) n += 12;
          rh.push(n);
        });
        openNotes = Array.from(new Set([...openLh, ...rh])).sort((a, b) => a - b);
      }

      const fitted = fitRange(openNotes, openLh);
      voicings.push({
        name: isFr ? 'Accord ouvert (MG + MD)' : 'Open voicing (LH + RH)',
        ...fitted,
        kind: 'open'
      });
    }

    // 3. Drop 2 Piano en état fondamental (R – 5 – 7 – 3, issu du 2e renversement serré en descendant la 2e voix aiguë)
    if (chordDef.intervals.length >= 4) {
      const rNote = rootPos[0];
      const fifthNote = rootPos[2];
      const seventhOrExtNote = rootPos[3];
      let highThirdNote = rootPos[1] + 12;
      while (highThirdNote <= seventhOrExtNote) highThirdNote += 12;
      const drop2 = Array.from(new Set([rNote, fifthNote, seventhOrExtNote, highThirdNote])).sort((a, b) => a - b);
      const fitted = fitRange(drop2, drop2.length >= 4 ? [drop2[0], drop2[1]] : [drop2[0]]);
      voicings.push({
        name: isFr ? 'Drop 2 (MG + MD)' : 'Drop 2 (LH + RH)',
        ...fitted,
        kind: 'drop2'
      });
    }

    // 4. Shell Jazz (Fondamentale + Notes guides : R–3–7 / R–b3–b7 / R–3–6 / R–4–b7)
    if (chordDef.intervals.length >= 4 && chordId !== 'add9') {
      const shell = [rootPos[0], rootPos[1], rootPos[3]];
      const l3 = this.formatInterval(chordDef.intervalLabels[1]);
      const l7 = this.formatInterval(chordDef.intervalLabels[3]);
      const fitted = fitRange(shell, [shell[0]]);
      voicings.push({
        name: isFr ? `Shell Jazz (R–${l3}–${l7})` : `Jazz Shell (R–${l3}–${l7})`,
        ...fitted,
        kind: 'shell'
      });
    }

    // 5. Jazz Rootless Voicings Type A & Type B (Bill Evans / Mark Levine)
    const rootlessConfig: Record<string, { aIvs: number[]; bIvs: number[]; aLbl: string; bLbl: string }> = {
      maj7: { aIvs: [4, 7, 11, 2], bIvs: [11, 2, 4, 7], aLbl: '3–5–7–9', bLbl: '7–9–3–5' },
      maj9: { aIvs: [4, 7, 11, 2], bIvs: [11, 2, 4, 7], aLbl: '3–5–7–9', bLbl: '7–9–3–5' },
      m7:   { aIvs: [3, 7, 10, 2], bIvs: [10, 2, 3, 7], aLbl: '♭3–5–♭7–9', bLbl: '♭7–9–♭3–5' },
      m9:   { aIvs: [3, 7, 10, 2], bIvs: [10, 2, 3, 7], aLbl: '♭3–5–♭7–9', bLbl: '♭7–9–♭3–5' },
      '7':  { aIvs: [4, 7, 10, 2], bIvs: [10, 2, 4, 7], aLbl: '3–5–♭7–9', bLbl: '♭7–9–3–5' },
      '9':  { aIvs: [4, 7, 10, 2], bIvs: [10, 2, 4, 7], aLbl: '3–5–♭7–9', bLbl: '♭7–9–3–5' },
      '13': { aIvs: [4, 9, 10, 2], bIvs: [10, 2, 4, 9], aLbl: '3–13–♭7–9', bLbl: '♭7–9–3–13' },
      '7b9': { aIvs: [4, 7, 10, 1], bIvs: [10, 1, 4, 7], aLbl: '3–5–♭7–♭9', bLbl: '♭7–♭9–3–5' },
      // Sur 7#9, la #9 reste au-dessus de la 3ce majeure en Type B (évite le frottement #9 sous 3)
      '7#9': { aIvs: [4, 7, 10, 3], bIvs: [10, 4, 7, 3], aLbl: '3–5–♭7–♯9', bLbl: '♭7–3–5–♯9' }
    };

    const rl = rootlessConfig[chordId];
    if (rl) {
      const buildRootless = (ivs: number[]): number[] => {
        const res: number[] = [];
        ivs.forEach((iv, idx) => {
          let n = 48 + ((root.pitchClass + iv) % 12);
          if (idx === 0 && n > 60) n -= 12;
          if (idx === 0 && n < 48) n += 12;
          while (idx > 0 && n <= res[idx - 1]) n += 12;
          res.push(n);
        });
        return res;
      };

      const typeARaw = buildRootless(rl.aIvs);
      const typeBRaw = buildRootless(rl.bIvs);
      const typeA = fitRange(typeARaw, splitHandsIfWide(typeARaw));
      const typeB = fitRange(typeBRaw, splitHandsIfWide(typeBRaw));

      voicings.push({
        name: `Rootless Type A (${rl.aLbl})`,
        ...typeA,
        kind: 'rootless'
      });
      voicings.push({
        name: `Rootless Type B (${rl.bLbl})`,
        ...typeB,
        kind: 'rootless'
      });
    }

    return voicings;
  }

  /**
   * Transpose une NoteIdentity de ±N demi-tons en choisissant une orthographe propre.
   */
  transposeNote(note: NoteIdentity, semitones: number, preferFlats?: boolean): NoteIdentity {
    const pc = ((note.pitchClass + semitones) % 12 + 12) % 12;
    const useFlats = preferFlats ?? (note.accidental < 0 || [1, 3, 8, 10].includes(pc));
    const preferred = this.roots.find(r => r.pitchClass === pc && (useFlats ? r.accidental <= 0 : r.accidental >= 0));
    return preferred ?? this.roots.find(r => r.pitchClass === pc) ?? this.roots[0];
  }

  /**
   * Transpose un symbole d'accord (y compris basse slash, ex: "D/F#") de ±N demi-tons en ASCII propre.
   */
  transposeChordSymbol(rawChord: string, semitones: number): string {
    if (!semitones) return rawChord;
    const parts = rawChord.split('/');
    const parsed = this.parseChordSymbol(parts[0]);
    if (!parsed) return rawChord;

    const newRoot = this.transposeNote(parsed.root, semitones);
    const chordDef = this.getChordById(parsed.chordId);
    const suffixAscii = chordDef.symbol.replace(/♭/g, 'b').replace(/♯/g, '#');
    let result = `${this.formatNoteAscii(newRoot)}${suffixAscii}`;

    if (parts[1]) {
      const parsedBass = this.parseChordSymbol(parts[1]);
      if (parsedBass) {
        const newBass = this.transposeNote(parsedBass.root, semitones);
        result += `/${this.formatNoteAscii(newBass)}`;
      }
    }
    return result;
  }

  transposeRootString(rawRoot: string, semitones: number): string {
    if (!semitones) return rawRoot;
    const r = this.parseRootString(rawRoot);
    return this.formatNoteAscii(this.transposeNote(r, semitones));
  }

  /**
   * Identifie les accords correspondant à un ensemble de notes MIDI sélectionnées
   * (y compris renversements / accords slash C/E, D/F♯ et voicings sans quinte).
   */
  identifyChords(midiNotes: number[]): ReverseChordMatch[] {
    if (midiNotes.length < 2) return [];
    const sorted = [...midiNotes].sort((a, b) => a - b);
    const bassPc = ((sorted[0] % 12) + 12) % 12;
    const uniquePcs = Array.from(new Set(sorted.map(m => ((m % 12) + 12) % 12)));
    if (uniquePcs.length < 2) return [];

    const selectedSet = new Set(uniquePcs);
    const preferFlats = [1, 3, 5, 8, 10].includes(bassPc);
    const pickRoot = (pc: number): NoteIdentity =>
      this.roots.find(r => r.pitchClass === pc && (preferFlats ? r.accidental <= 0 : r.accidental >= 0))
      ?? this.roots.find(r => r.pitchClass === pc)
      ?? this.roots[0];

    const matches: ReverseChordMatch[] = [];

    for (const rootPc of uniquePcs) {
      const root = pickRoot(rootPc);
      const isRootInBass = rootPc === bassPc;

      for (const chord of this.chords) {
        const chordPcs = chord.intervals.map(i => (rootPc + i) % 12);
        const chordSet = new Set(chordPcs);

        // Toutes les notes sélectionnées doivent appartenir à l'accord candidat
        const allSelectedInChord = uniquePcs.every(pc => chordSet.has(pc));
        if (!allSelectedInChord) continue;

        const missing = chordPcs.filter(pc => !selectedSet.has(pc));
        const isExact = missing.length === 0;

        // Autorise uniquement l'omission de la quinte juste sur un accord à 4+ sons (ex: shell voicing)
        const perfectFifthPc = (rootPc + 7) % 12;
        const omittedFifth = !isExact && chord.intervals.length >= 4 && missing.length === 1 && missing[0] === perfectFifthPc;
        if (!isExact && !omittedFifth) continue;

        // Score favorisant : correspondance exacte, fondamentale à la basse, accords usuels simples
        let score = isExact ? 100 : 72;
        if (isRootInBass) score += 26;
        if (['maj', 'min', '7', 'maj7', 'm7'].includes(chord.id)) score += 8;
        if (chord.id === '5' && uniquePcs.length === 2) score += 10;
        if (['sus2', 'sus4'].includes(chord.id) && !isRootInBass) score -= 6;

        matches.push({
          root,
          chordId: chord.id,
          bass: isRootInBass ? null : pickRoot(bassPc),
          score,
          isExact,
          omittedFifth
        });
      }
    }

    // Dédoublonne par (rootPc, chordId) et trie par pertinence
    const seen = new Set<string>();
    return matches
      .sort((a, b) => b.score - a.score)
      .filter(m => {
        const key = `${m.root.pitchClass}:${m.chordId}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 6);
  }

  /**
   * Trouve les gammes contenant toutes les classes de hauteur sélectionnées.
   */
  findCompatibleScales(midiNotes: number[], preferredRootPc?: number): CompatibleScaleMatch[] {
    const uniquePcs = Array.from(new Set(midiNotes.map(m => ((m % 12) + 12) % 12)));
    if (uniquePcs.length < 2) return [];

    const candidateScaleIds = ['major', 'natural_minor', 'dorian', 'mixolydian', 'harmonic_minor', 'pentatonic_major', 'pentatonic_minor'];
    const results: { match: CompatibleScaleMatch; score: number }[] = [];

    for (const root of this.circleMajor) {
      for (const sid of candidateScaleIds) {
        const scale = this.getScaleById(sid);
        const scalePcs = new Set(scale.intervals.map(i => (root.pitchClass + i) % 12));
        if (uniquePcs.every(pc => scalePcs.has(pc))) {
          let score = sid === 'major' || sid === 'natural_minor' ? 20 : sid === 'dorian' || sid === 'mixolydian' ? 12 : 8;
          if (preferredRootPc !== undefined && root.pitchClass === preferredRootPc) score += 30;
          results.push({ match: { root, scale }, score });
        }
      }
    }

    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(r => r.match);
  }

  /**
   * Calcule les relations harmoniques d'une tonalité pour le Cercle des Quintes :
   * armure, tonalités voisines (IV, V, relative), dominantes secondaires et emprunts modaux.
   */
  getKeyHarmonyInfo(root: NoteIdentity, isMinor: boolean, lang: NotationLang): KeyHarmonyInfo {
    const circleList = isMinor ? this.circleMinor : this.circleMajor;
    let idx = circleList.findIndex(r => r.pitchClass === root.pitchClass);
    if (idx < 0) idx = 0;

    const subdominant = circleList[(idx + 11) % 12];
    const dominant = circleList[(idx + 1) % 12];
    const relative = isMinor
      ? { root: this.circleMajor[idx], scaleId: 'major' as const }
      : { root: this.circleMinor[idx], scaleId: 'natural_minor' as const };

    // Armure (nb de # ou b) basée sur la position sur le cercle (0=C/Am, 1=G/Em..6=F#, 7=-5=Db..11=-1=F)
    const sigCount = idx <= 6 ? idx : idx - 12;
    const sharpOrderEn = ['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯'];
    const sharpOrderFr = ['Fa♯', 'Do♯', 'Sol♯', 'Ré♯', 'La♯', 'Mi♯'];
    const flatOrderEn = ['B♭', 'E♭', 'A♭', 'D♭', 'G♭'];
    const flatOrderFr = ['Si♭', 'Mi♭', 'La♭', 'Ré♭', 'Sol♭'];

    const accidentals = sigCount > 0
      ? (lang === 'FR' ? sharpOrderFr : sharpOrderEn).slice(0, sigCount)
      : sigCount < 0
        ? (lang === 'FR' ? flatOrderFr : flatOrderEn).slice(0, -sigCount)
        : [];

    const preferFlats = sigCount < 0;
    const noteAt = (semi: number) => this.transposeNote(circleList[idx], semi, preferFlats);

    // Dominantes secondaires classiques (V7 de chaque degré diatonique)
    const secondaryDominants = isMinor
      ? [
          { label: 'V7/iv', root: noteAt(0), chordId: '7' },
          { label: 'V7/v', root: noteAt(2), chordId: '7' },
          { label: 'V7/♭VI', root: noteAt(3), chordId: '7' },
          { label: 'V7/♭VII', root: noteAt(5), chordId: '7' }
        ]
      : [
          { label: 'V7/ii', root: noteAt(9), chordId: '7' },
          { label: 'V7/iii', root: noteAt(11), chordId: '7' },
          { label: 'V7/IV', root: noteAt(0), chordId: '7' },
          { label: 'V7/V', root: noteAt(2), chordId: '7' },
          { label: 'V7/vi', root: noteAt(4), chordId: '7' }
        ];

    // Emprunts modaux (majeur <-> mineur parallèle)
    const modalBorrowings = isMinor
      ? [
          { label: 'IV (Dorien)', root: noteAt(5), chordId: 'maj' },
          { label: 'I (Picardie)', root: noteAt(0), chordId: 'maj' },
          { label: '♭II (Phrygien)', root: noteAt(1), chordId: 'maj7' },
          { label: 'V7 (Harm.)', root: noteAt(7), chordId: '7' }
        ]
      : [
          { label: 'iv', root: noteAt(5), chordId: 'min' },
          { label: '♭VI', root: noteAt(8), chordId: 'maj' },
          { label: '♭VII', root: noteAt(10), chordId: 'maj' },
          { label: '♭III', root: noteAt(3), chordId: 'maj' },
          { label: 'iiø7', root: noteAt(2), chordId: 'm7b5' }
        ];

    return {
      keySignatureCount: sigCount,
      accidentals,
      subdominant,
      dominant,
      relative,
      secondaryDominants,
      modalBorrowings
    };
  }

  /**
   * Calcule la notation en degré romain (ex: Imaj7, ii7, V7, iiø7, ♭VI, vii°)
   * d'un accord par rapport à une tonalité et une gamme données.
   */
  getRomanDegree(chordRoot: NoteIdentity, chordId: string, keyRoot: NoteIdentity, scaleId = 'major'): string {
    const semitones = ((chordRoot.pitchClass - keyRoot.pitchClass) % 12 + 12) % 12;
    const isMinorQuality = ['min', 'm7', 'dim', 'dim7', 'm7b5', 'mMaj7'].includes(chordId);

    // Table de référence par demi-ton par rapport à la tonique
    const isMinorKey = ['natural_minor', 'harmonic_minor', 'melodic_minor', 'dorian', 'phrygian', 'locrian', 'pentatonic_minor', 'blues'].includes(scaleId);
    const romanBySemiMajor = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];
    const romanBySemiMinor = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];

    // Si la fondamentale appartient aux 7 degrés de la gamme active, préfère l'orthographe diatonique exacte
    const scale = this.getScaleById(scaleId);
    let numeral = (isMinorKey ? romanBySemiMinor : romanBySemiMajor)[semitones];
    if (scale.isHeptatonic) {
      const degIdx = scale.intervals.indexOf(semitones);
      if (degIdx >= 0) {
        const majorRef = [0, 2, 4, 5, 7, 9, 11][degIdx];
        const diff = semitones - majorRef;
        const acc = diff === -1 ? '♭' : diff === 1 ? '♯' : '';
        numeral = `${acc}${ROMAN_UPPER[degIdx]}`;
      }
    }

    if (isMinorQuality) {
      numeral = numeral.replace(/[IVX]+/g, m => m.toLowerCase());
    }

    const suffixMap: Record<string, string> = {
      maj: '',
      min: '',
      dim: '°',
      aug: '+',
      sus2: 'sus2',
      sus4: 'sus4',
      '5': '5',
      maj7: 'maj7',
      '7': '7',
      m7: '7',
      m7b5: 'ø7',
      dim7: '°7',
      mMaj7: 'Maj7',
      add9: 'add9',
      '9': '9'
    };

    return `${numeral}${suffixMap[chordId] ?? ''}`;
  }

  /**
   * Retourne les notes cibles (Guide Tones : tierce et septième) d'un accord.
   */
  getGuideTonePitchClasses(root: NoteIdentity, chordId: string): { third: NoteIdentity | null; seventh: NoteIdentity | null } {
    const chord = this.getChordById(chordId);
    const notes = this.getChordNotes(root, chordId);
    let third: NoteIdentity | null = null;
    let seventh: NoteIdentity | null = null;
    chord.intervalLabels.forEach((lbl, idx) => {
      if (lbl === '3' || lbl === 'b3') third = notes[idx];
      if (lbl === '7' || lbl === 'b7' || lbl === 'bb7') seventh = notes[idx];
    });
    return { third, seventh };
  }

  /**
   * Analyse tous les accords d'une progression (ou d'une section) et classe les gammes/modes
   * qui couvrent le mieux l'ensemble de leurs notes.
   */
  findCompatibleScalesForProgression(
    chords: { root: NoteIdentity; chordId: string }[],
    topN = 6
  ): ProgressionScaleMatch[] {
    if (chords.length === 0) return [];

    // Poids par pitchClass sur toute la progression (les toniques & tierces pèsent davantage)
    const pcWeights = new Float64Array(12);
    let totalWeight = 0;
    const uniquePcs = new Set<number>();

    for (const ch of chords) {
      const def = this.getChordById(ch.chordId);
      def.intervals.forEach((iv, idx) => {
        const pc = (ch.root.pitchClass + iv) % 12;
        const w = idx === 0 ? 1.45 : idx === 1 ? 1.25 : 1.0;
        pcWeights[pc] += w;
        totalWeight += w;
        uniquePcs.add(pc);
      });
    }
    if (totalWeight === 0) return [];

    const firstRootPc = chords[0].root.pitchClass;
    const lastRootPc = chords[chords.length - 1].root.pitchClass;
    const preferredScaleIds = [
      'major',
      'natural_minor',
      'pentatonic_minor',
      'pentatonic_major',
      'dorian',
      'mixolydian',
      'harmonic_minor',
      'blues',
      'lydian'
    ];
    const candidateScales = preferredScaleIds
      .map(id => this.scales.find(s => s.id === id))
      .filter((s): s is ScaleDefinition => Boolean(s));

    // 12 toniques uniques (sans doublons enharmoniques)
    const uniqueRoots: NoteIdentity[] = [];
    const seenRootPc = new Set<number>();
    for (const r of this.roots) {
      if (!seenRootPc.has(r.pitchClass)) {
        seenRootPc.add(r.pitchClass);
        uniqueRoots.push(r);
      }
    }

    interface Scored extends ProgressionScaleMatch {
      rankScore: number;
    }

    const results: Scored[] = [];
    for (const root of uniqueRoots) {
      for (const sc of candidateScales) {
        const scaleSet = new Set(sc.intervals.map(iv => (root.pitchClass + iv) % 12));

        let matchedWeight = 0;
        for (let pc = 0; pc < 12; pc++) {
          if (pcWeights[pc] > 0 && scaleSet.has(pc)) {
            matchedWeight += pcWeights[pc];
          }
        }
        const coveragePct = Math.round((matchedWeight / totalWeight) * 100);
        if (coveragePct < 65) continue;

        let matchedUnique = 0;
        for (const pc of uniquePcs) {
          if (scaleSet.has(pc)) matchedUnique++;
        }

        // Petit bonus de musicalité : tonique alignée sur le 1er ou dernier accord,
        // et gammes majeures/mineures/pentatoniques privilégiées à couverture égale
        let bonus = 0;
        if (root.pitchClass === firstRootPc) bonus += 4.5;
        if (root.pitchClass === lastRootPc) bonus += 3.5;
        if (sc.id === 'major' || sc.id === 'natural_minor') bonus += 2.2;
        else if (sc.id === 'pentatonic_minor' || sc.id === 'pentatonic_major') bonus += 1.8;
        else if (sc.id === 'dorian' || sc.id === 'mixolydian') bonus += 1.2;

        // Pour les pentatoniques (5 notes), une excellente couverture des notes de l'accord sans fausse note est très recherchée
        const scaleToneBonus = sc.intervals.length === 5 && matchedUnique >= 4 ? 1.5 : 0;

        results.push({
          root,
          scaleId: sc.id,
          scaleNameFr: sc.nameFr,
          scaleNameEn: sc.nameEn,
          coveragePct,
          matchedUnique,
          totalUnique: uniquePcs.size,
          rankScore: coveragePct + bonus + scaleToneBonus
        });
      }
    }

    results.sort((a, b) => b.rankScore - a.rankScore || b.coveragePct - a.coveragePct);

    // Garder de la diversité (éviter 3 modes identiques d'affilée au profit d'un mix gamme + pentatonique + mode)
    const picked: ProgressionScaleMatch[] = [];
    const seenKeys = new Set<string>();
    for (const item of results) {
      const k = `${item.root.pitchClass}:${item.scaleId}`;
      if (seenKeys.has(k)) continue;
      seenKeys.add(k);
      picked.push({
        root: item.root,
        scaleId: item.scaleId,
        scaleNameFr: item.scaleNameFr,
        scaleNameEn: item.scaleNameEn,
        coveragePct: item.coveragePct,
        matchedUnique: item.matchedUnique,
        totalUnique: item.totalUnique
      });
      if (picked.length >= topN) break;
    }

    return picked;
  }

  /**
   * Propose des enrichissements, substitutions harmoniques et enchaînements naturels
   * ("Quel accord jouer ensuite ?") à partir de l'accord actif dans la tonalité courante.
   */
  getChordSuggestions(
    activeRoot: NoteIdentity,
    activeChordId: string,
    keyRoot: NoteIdentity,
    scaleId: string,
    uiLang: UiLang = 'fr'
  ): ChordSuggestionsBundle {
    const isFr = uiLang === 'fr';
    const isMinorKey = scaleId === 'natural_minor' || scaleId === 'harmonic_minor' || scaleId === 'melodic_minor' || scaleId === 'dorian' || scaleId === 'phrygian';
    const preferFlats = keyRoot.accidental < 0 || [5, 10, 3, 8, 1].includes(keyRoot.pitchClass);
    const makeRoot = (pc: number): NoteIdentity => {
      const targetPc = ((pc % 12) + 12) % 12;
      const match = this.roots.find(r => r.pitchClass === targetPc && (preferFlats ? r.accidental <= 0 : r.accidental >= 0));
      return match ?? this.roots.find(r => r.pitchClass === targetPc) ?? this.roots[0];
    };

    const addUnique = (
      list: ChordSuggestionItem[],
      seen: Set<string>,
      root: NoteIdentity,
      chordId: string,
      reasonFr: string,
      reasonEn: string
    ) => {
      if (root.pitchClass === activeRoot.pitchClass && chordId === activeChordId) return;
      const key = `${root.pitchClass}:${chordId}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push({
        root,
        chordId,
        reason: isFr ? reasonFr : reasonEn
      });
    };

    // 1. Enrichissements / Couleurs sur la même fondamentale
    const enrichments: ChordSuggestionItem[] = [];
    const seenEnrich = new Set<string>();
    const isDom = ['7', '9', '13', '7sus4', '7#9', '7b9'].includes(activeChordId);
    const isMin = ['min', 'm7', 'm9', 'm6', 'mMaj7'].includes(activeChordId);
    const isDim = ['dim', 'dim7', 'm7b5'].includes(activeChordId);

    if (isDom) {
      addUnique(enrichments, seenEnrich, activeRoot, '9', 'Couleur 9e', '9th color');
      addUnique(enrichments, seenEnrich, activeRoot, '13', 'Couleur 13e', '13th color');
      addUnique(enrichments, seenEnrich, activeRoot, '7sus4', 'Suspension', 'Suspended');
      addUnique(enrichments, seenEnrich, activeRoot, '7b9', 'Tension ♭9', 'Altered ♭9');
      addUnique(enrichments, seenEnrich, activeRoot, '7#9', 'Hendrix ♯9', 'Hendrix ♯9');
    } else if (isMin) {
      addUnique(enrichments, seenEnrich, activeRoot, 'm7', '7e mineure', 'Minor 7th');
      addUnique(enrichments, seenEnrich, activeRoot, 'm9', 'Couleur 9e', 'Lush 9th');
      addUnique(enrichments, seenEnrich, activeRoot, 'm6', 'Dorien / 6e', 'Dorian 6th');
      addUnique(enrichments, seenEnrich, activeRoot, 'mMaj7', 'Cinématique', 'Cinematic');
      addUnique(enrichments, seenEnrich, activeRoot, 'min', 'Triade simple', 'Clean triad');
    } else if (isDim) {
      addUnique(enrichments, seenEnrich, activeRoot, 'm7b5', 'Demi-diminué', 'Half-dim');
      addUnique(enrichments, seenEnrich, activeRoot, 'dim7', 'Diminué 7', 'Full dim7');
      addUnique(enrichments, seenEnrich, activeRoot, 'dim', 'Triade dim', 'Dim triad');
    } else {
      addUnique(enrichments, seenEnrich, activeRoot, 'maj7', '7e majeure', 'Major 7th');
      addUnique(enrichments, seenEnrich, activeRoot, 'add9', 'Ouvert add9', 'Open add9');
      addUnique(enrichments, seenEnrich, activeRoot, '6', 'Couleur 6e', 'Major 6th');
      addUnique(enrichments, seenEnrich, activeRoot, 'maj9', 'Jazz maj9', 'Jazz maj9');
      addUnique(enrichments, seenEnrich, activeRoot, 'sus4', 'Suspension', 'Sus4 tension');
    }

    // 2. Substitutions harmoniques
    const substitutions: ChordSuggestionItem[] = [];
    const seenSub = new Set<string>();

    if (isDom) {
      // Substitution tritonique (ex: G7 <-> Db7)
      addUnique(substitutions, seenSub, makeRoot(activeRoot.pitchClass + 6), '7', 'Sub. tritonique', 'Tritone sub');
      // Diminué sur la tierce (ex: G7 -> Bdim7)
      addUnique(substitutions, seenSub, makeRoot(activeRoot.pitchClass + 4), 'dim7', 'Diminué de 3ce', 'Dim7 on 3rd');
      // Relatif ii7 avant dominante
      addUnique(substitutions, seenSub, makeRoot(activeRoot.pitchClass + 7), 'm7', 'ii7 associé', 'Paired ii7');
    } else if (isMin) {
      // Relatif majeur (+3 demi-tons)
      addUnique(substitutions, seenSub, makeRoot(activeRoot.pitchClass + 3), 'maj7', 'Relatif majeur', 'Relative major');
      // Sub médiante inférieure (-4 demi-tons)
      addUnique(substitutions, seenSub, makeRoot(activeRoot.pitchClass - 4), 'maj7', 'Sub. tonique', 'Mediant sub');
      // Emprunt majeur parallèle
      addUnique(substitutions, seenSub, activeRoot, 'maj', 'Majeur parallèle', 'Parallel major');
    } else if (!isDim) {
      // Relatif mineur (-3 demi-tons)
      addUnique(substitutions, seenSub, makeRoot(activeRoot.pitchClass - 3), 'm7', 'Relatif mineur', 'Relative minor');
      // Médiante (+4 demi-tons)
      addUnique(substitutions, seenSub, makeRoot(activeRoot.pitchClass + 4), 'm7', 'Sub. médiante', 'Mediant sub');
      // Emprunt mineur parallèle (ex: F -> Fm)
      addUnique(substitutions, seenSub, activeRoot, 'min', 'Emprunt mineur', 'Modal borrow');
    } else {
      // Dominante 7b9 un demi-ton en dessous (ex: Bdim7 -> G7b9)
      addUnique(substitutions, seenSub, makeRoot(activeRoot.pitchClass - 4), '7b9', 'Dom. 7♭9', 'Dom 7♭9');
      addUnique(substitutions, seenSub, makeRoot(activeRoot.pitchClass + 3), 'm6', 'Relatif m6', 'Relative m6');
    }

    // 3. Enchaînements naturels ("Quel accord jouer ensuite ?") dans la tonalité courante
    const nextChords: ChordSuggestionItem[] = [];
    const seenNext = new Set<string>();
    const semi = (activeRoot.pitchClass - keyRoot.pitchClass + 12) % 12;

    // Si c'est une dominante 7e, sa résolution naturelle à la quinte descendante vient toujours en 1er
    if (isDom) {
      const targetPc = (activeRoot.pitchClass + 5) % 12;
      const targetSemi = (targetPc - keyRoot.pitchClass + 12) % 12;
      const targetIsMinor = isMinorKey
        ? [0, 5].includes(targetSemi)
        : [2, 4, 9].includes(targetSemi);
      addUnique(
        nextChords,
        seenNext,
        makeRoot(targetPc),
        targetIsMinor ? 'm7' : 'maj7',
        'Résolution V→I',
        'V→I resolution'
      );
    }

    const addKeyDeg = (degSemi: number, chordId: string, fr: string, en: string) => {
      addUnique(nextChords, seenNext, makeRoot(keyRoot.pitchClass + degSemi), chordId, fr, en);
    };

    if (isMinorKey) {
      if (semi === 0) {
        addKeyDeg(8, 'maj7', '♭VI lumineux', 'Bright ♭VI');
        addKeyDeg(5, 'm7', 'iv sous-dom.', 'Subdom iv');
        addKeyDeg(10, 'maj', '♭VII rock/pop', 'Rock ♭VII');
        addKeyDeg(7, '7', 'V7 tension', 'V7 tension');
      } else if (semi === 5) {
        addKeyDeg(7, '7', 'Vers V7', 'To V7');
        addKeyDeg(10, 'maj', 'Vers ♭VII', 'To ♭VII');
        addKeyDeg(0, 'm7', 'Retour i', 'Home i');
        addKeyDeg(8, 'maj7', 'Vers ♭VI', 'To ♭VI');
      } else if (semi === 7) {
        addKeyDeg(0, 'm7', 'Résolution i', 'Resolve to i');
        addKeyDeg(8, 'maj7', 'Cadence rompue', 'Deceptive ♭VI');
        addKeyDeg(5, 'm7', 'Retour iv', 'Back to iv');
      } else if (semi === 8) {
        addKeyDeg(10, 'maj', 'Montée ♭VII', 'Step to ♭VII');
        addKeyDeg(7, '7', 'Tension V7', 'To V7');
        addKeyDeg(5, 'm7', 'Vers iv', 'To iv');
        addKeyDeg(0, 'm7', 'Retour i', 'Home i');
      } else if (semi === 10) {
        addKeyDeg(0, 'm7', 'Résolution i', 'Resolve to i');
        addKeyDeg(3, 'maj7', 'Relatif ♭III', 'To ♭III');
        addKeyDeg(8, 'maj7', 'Descente ♭VI', 'Down to ♭VI');
      } else {
        addKeyDeg(7, '7', 'Vers V7', 'To V7');
        addKeyDeg(0, 'm7', 'Retour i', 'Home i');
        addKeyDeg(5, 'm7', 'Vers iv', 'To iv');
        addKeyDeg(8, 'maj7', 'Vers ♭VI', 'To ♭VI');
      }
    } else {
      if (semi === 0) {
        addKeyDeg(5, 'maj7', 'IV ouvert', 'Subdom IV');
        addKeyDeg(7, '7', 'V7 tension', 'Dom V7');
        addKeyDeg(9, 'm7', 'vi relatif', 'Relative vi');
        addKeyDeg(2, 'm7', 'ii pré-dom.', 'Pre-dom ii');
        addKeyDeg(2, '7', 'V/V (II7)', 'Sec. dom II7');
      } else if (semi === 2) {
        addKeyDeg(7, '7', 'Cadence II–V', 'II–V cadence');
        addKeyDeg(5, 'maj7', 'Vers IV', 'To IV');
        addKeyDeg(0, 'maj7', 'Retour I', 'Home I');
        addKeyDeg(1, '7', 'Sub. triton ♭II7', 'Tritone ♭II7');
      } else if (semi === 4) {
        addKeyDeg(9, 'm7', 'Quintes iii→vi', '5ths iii→vi');
        addKeyDeg(5, 'maj7', 'Demi-ton IV', 'Half-step IV');
        addKeyDeg(2, 'm7', 'Vers ii', 'To ii');
      } else if (semi === 5) {
        addKeyDeg(7, '7', 'Cadence IV–V', 'IV–V lift');
        addKeyDeg(0, 'maj7', 'Plagale IV–I', 'Plagal IV–I');
        addKeyDeg(5, 'min', 'Emprunt iv', 'Borrowed iv');
        addKeyDeg(2, 'm7', 'Vers ii', 'To ii');
      } else if (semi === 7) {
        addKeyDeg(0, 'maj7', 'Résolution I', 'Resolve to I');
        addKeyDeg(9, 'm7', 'Cadence rompue', 'Deceptive vi');
        addKeyDeg(5, 'maj7', 'Retour IV', 'Back to IV');
      } else if (semi === 9) {
        addKeyDeg(5, 'maj7', 'Pop vi–IV', 'Pop vi–IV');
        addKeyDeg(2, 'm7', 'Quintes vi→ii', '5ths vi→ii');
        addKeyDeg(7, '7', 'Vers V7', 'To V7');
        addKeyDeg(2, '7', 'V/V (II7)', 'Sec. dom II7');
      } else {
        addKeyDeg(0, 'maj7', 'Résolution I', 'Resolve to I');
        addKeyDeg(7, '7', 'Vers V7', 'To V7');
        addKeyDeg(5, 'maj7', 'Vers IV', 'To IV');
        addKeyDeg(9, 'm7', 'Vers vi', 'To vi');
      }
    }

    return {
      enrichments: enrichments.slice(0, 4),
      substitutions: substitutions.slice(0, 3),
      nextChords: nextChords.slice(0, 4)
    };
  }

  /**
   * Retourne une fiche musicale synthétique (couleur, note caractéristique, utilisation,
   * morceaux repères, formule tons/½ tons et raccourcis relatifs) pour toute gamme/mode.
   */
  getScaleInsight(
    root: NoteIdentity,
    scaleId: string,
    lang: NotationLang,
    uiLang: UiLang = 'fr'
  ): ScaleInsight {
    const isFr = uiLang === 'fr';
    const scale = this.getScaleById(scaleId);
    const notes = this.getScaleNotes(root, scaleId);
    const preferFlats = root.accidental < 0 || [1, 3, 5, 8, 10].includes(root.pitchClass);

    // Formule dynamique tons / demi-tons à partir des intervalles exacts
    const steps: string[] = [];
    for (let i = 0; i < scale.intervals.length; i++) {
      const cur = scale.intervals[i];
      const next = i + 1 < scale.intervals.length ? scale.intervals[i + 1] : 12;
      const diff = next - cur;
      if (diff === 1) steps.push(isFr ? '½' : 'H');
      else if (diff === 2) steps.push(isFr ? 'T' : 'W');
      else if (diff === 3) steps.push(isFr ? '1½' : 'W+H');
      else steps.push(`${diff}st`);
    }
    const stepFormula = steps.join(' · ');

    const metaMap: Record<string, {
      moodFr: string; moodEn: string;
      usageFr: string; usageEn: string;
      examples: string;
      charIdx: number | null;
    }> = {
      major: {
        moodFr: 'Lumineux, stable et chantant — pop, folk, variété, classique.',
        moodEn: 'Bright, stable and singable — pop, folk, classic melodies.',
        usageFr: 'Sur les progressions majeures (I–V–vi–IV, I–IV–V) et accords Imaj7.',
        usageEn: 'Over major progressions (I–V–vi–IV, I–IV–V) and Imaj7 chords.',
        examples: 'Let It Be · Here Comes the Sun',
        charIdx: 6
      },
      natural_minor: {
        moodFr: 'Mélancolique, dramatique et expressif — rock, pop, ballades.',
        moodEn: 'Melancholic, dramatic and expressive — rock, pop, ballads.',
        usageFr: 'Sur i–♭VI–♭VII, i–iv–v et la majorité des morceaux rock/pop mineurs.',
        usageEn: 'Over i–♭VI–♭VII, i–iv–v and most rock/pop minor progressions.',
        examples: 'Stairway to Heaven · Losing My Religion',
        charIdx: 5
      },
      harmonic_minor: {
        moodFr: 'Tendu, néo-classique et oriental grâce à la sensible 7.',
        moodEn: 'Dramatic, neoclassical and exotic thanks to the leading tone 7.',
        usageFr: 'Sur le V7 d’un II–V–i mineur (ex. E7 → Am) ou riffs métal/flamenco.',
        usageEn: 'Over the V7 in a minor II–V–i (e.g. E7 → Am) or neoclassical riffs.',
        examples: 'Autumn Leaves (sur V7) · Misirlou',
        charIdx: 6
      },
      melodic_minor: {
        moodFr: 'Mineur fluide et jazz — sonorités modernes, fusion et altérées.',
        moodEn: 'Smooth, sophisticated jazz minor — modern fusion & altered colors.',
        usageFr: 'Sur un accord mMaj7, m6, ou en jazz pour colorer les accords de dominante.',
        usageEn: 'Over mMaj7, m6 chords, or in jazz for altered dominant colors.',
        examples: 'Solar · Nardis',
        charIdx: 5
      },
      dorian: {
        moodFr: 'Mineur lumineux et groovy grâce à la 6te majeure — funk, soul, jazz modal.',
        moodEn: 'Bright, groovy minor thanks to the natural 6th — funk, soul, modal jazz.',
        usageFr: 'Sur les vamps i7–IV7, le ii7 d’un II–V–I, et les grooves funk/latino.',
        usageEn: 'Over i7–IV7 vamps, the ii7 of a II–V–I, and funk/Latin grooves.',
        examples: 'So What · Oye Como Va',
        charIdx: 5
      },
      phrygian: {
        moodFr: 'Sombre, espagnol et incisif grâce à la seconde mineure ♭2.',
        moodEn: 'Dark, Spanish and incisive thanks to the flat second ♭2.',
        usageFr: 'Sur i–♭II (ex. Em–F), flamenco, métal moderne et ambiances cinématiques.',
        usageEn: 'Over i–♭II vamps (e.g. Em–F), flamenco, modern metal & tense grooves.',
        examples: 'Wherever I May Roam · White Rabbit',
        charIdx: 1
      },
      lydian: {
        moodFr: 'Rêveur, aérien et cinématique grâce à la quarte augmentée ♯4.',
        moodEn: 'Dreamy, floating and cinematic thanks to the raised ♯4.',
        usageFr: 'Sur Imaj7–II (ex. Cmaj7–D), accords maj7♯11, musiques de film et prog.',
        usageEn: 'Over Imaj7–II (e.g. Cmaj7–D), maj7♯11 chords, film scores & prog.',
        examples: 'Flying in a Blue Dream · The Simpsons',
        charIdx: 3
      },
      mixolydian: {
        moodFr: 'Majeur bluesy et entraînant grâce à la 7e mineure ♭7.',
        moodEn: 'Bluesy, driving major thanks to the flat seventh ♭7.',
        usageFr: 'Sur les accords de dominante (I7), I–♭VII–IV, blues-rock et funk.',
        usageEn: 'Over dominant 7th chords (I7), I–♭VII–IV, blues-rock and funk.',
        examples: 'Sweet Child O’ Mine · Norwegian Wood',
        charIdx: 6
      },
      locrian: {
        moodFr: 'Très sombre et instable (quinte diminuée ♭5 et seconde ♭2).',
        moodEn: 'Very dark and unstable (diminished ♭5 and flat 2nd ♭2).',
        usageFr: 'Sur l’accord demi-diminué m7♭5 (iiø7 d’un II–V–i mineur) ou riffs extrêmes.',
        usageEn: 'Over half-diminished m7♭5 chords (iiø7 in minor II–V–i) or dark riffs.',
        examples: 'Army of Me · YYZ (intro)',
        charIdx: 4
      },
      pentatonic_major: {
        moodFr: 'Chaud, mélodique et sans fausse note — country, folk, pop, blues majeur.',
        moodEn: 'Warm, melodic and effortless — country, folk, pop, major blues.',
        usageFr: 'Improvisation immédiate sur les progressions majeures I–IV–V et ballades.',
        usageEn: 'Instant melodic soloing over major I–IV–V progressions and ballads.',
        examples: 'My Girl · Honky Tonk Women',
        charIdx: 4
      },
      pentatonic_minor: {
        moodFr: 'Direct, expressif et incontournable — rock, blues, funk, pop.',
        moodEn: 'Punchy, expressive and essential — rock, blues, funk, pop.',
        usageFr: 'Passe-partout sur accords mineurs (i7), blues 12 mesures (I7) et riffs rock.',
        usageEn: 'Go-to scale over minor chords (i7), 12-bar blues (I7) and rock riffs.',
        examples: 'Back in Black · Smoke on the Water',
        charIdx: 1
      },
      blues: {
        moodFr: 'Mordant et expressif grâce à la « blue note » ♭5.',
        moodEn: 'Gritty and expressive with the signature ♭5 blue note.',
        usageFr: 'Sur grilles blues 12 mesures, rock-blues et phrasés soul/funk.',
        usageEn: 'Over 12-bar blues charts, blues-rock and soulful phrases.',
        examples: 'Sunshine of Your Love · The Thrill Is Gone',
        charIdx: 3
      }
    };

    const meta = metaMap[scale.id] ?? metaMap['major'];
    const charIndex = meta.charIdx !== null && meta.charIdx < notes.length ? meta.charIdx : null;
    const charNote = charIndex !== null
      ? {
          index: charIndex,
          noteLabel: this.formatNote(notes[charIndex], lang),
          intervalLabel: this.formatInterval(scale.intervalLabels[charIndex])
        }
      : null;

    // Raccourcis 1-clic (gamme parente / relative / pentatonique associée)
    const shortcuts: ScaleShortcutItem[] = [];
    const addShortcut = (labelFr: string, labelEn: string, targetRoot: NoteIdentity, targetScaleId: string) => {
      const targetScale = this.getScaleById(targetScaleId);
      const shortScaleName = targetScaleId === 'major'
        ? (isFr ? 'Maj' : 'Maj')
        : targetScaleId === 'natural_minor'
          ? (isFr ? 'Min' : 'Min')
          : targetScaleId === 'pentatonic_major'
            ? (isFr ? 'Penta Maj' : 'Maj Penta')
            : targetScaleId === 'pentatonic_minor'
              ? (isFr ? 'Penta Min' : 'Min Penta')
              : targetScaleId === 'blues'
                ? 'Blues'
                : (isFr ? targetScale.nameFr : targetScale.nameEn);
      shortcuts.push({
        prefix: isFr ? labelFr : labelEn,
        label: `${this.formatNote(targetRoot, lang)} ${shortScaleName}`,
        root: targetRoot,
        scaleId: targetScaleId
      });
    };

    const parentMajorOffsets: Record<string, number> = {
      dorian: -2,
      phrygian: -4,
      lydian: -5,
      mixolydian: -7,
      locrian: -11
    };

    if (scale.id in parentMajorOffsets) {
      const parentRoot = this.transposeNote(root, parentMajorOffsets[scale.id], preferFlats);
      addShortcut('Mêmes notes', 'Same notes', parentRoot, 'major');
    } else if (scale.id === 'major') {
      addShortcut('Relatif', 'Relative', this.transposeNote(root, -3, preferFlats), 'natural_minor');
    } else if (scale.id === 'natural_minor') {
      addShortcut('Relatif', 'Relative', this.transposeNote(root, 3, preferFlats), 'major');
    } else if (scale.id === 'harmonic_minor' || scale.id === 'melodic_minor') {
      addShortcut('Base', 'Base', root, 'natural_minor');
    } else if (scale.id === 'pentatonic_major') {
      addShortcut('Relatif', 'Relative', this.transposeNote(root, -3, preferFlats), 'pentatonic_minor');
      addShortcut('Gamme', 'Full scale', root, 'major');
    } else if (scale.id === 'pentatonic_minor') {
      addShortcut('+♭5', '+♭5', root, 'blues');
      addShortcut('Relatif', 'Relative', this.transposeNote(root, 3, preferFlats), 'pentatonic_major');
    } else if (scale.id === 'blues') {
      addShortcut('Mode', 'Mode', root, 'dorian');
    }

    return {
      mood: isFr ? meta.moodFr : meta.moodEn,
      usage: isFr ? meta.usageFr : meta.usageEn,
      examples: meta.examples,
      stepFormula,
      charNote,
      shortcuts
    };
  }
}

export interface ScaleShortcutItem {
  prefix: string;
  label: string;
  root: NoteIdentity;
  scaleId: string;
}

export interface ScaleInsight {
  mood: string;
  usage: string;
  examples: string;
  stepFormula: string;
  charNote: { index: number; noteLabel: string; intervalLabel: string } | null;
  shortcuts: ScaleShortcutItem[];
}

export interface ChordSuggestionItem {
  root: NoteIdentity;
  chordId: string;
  reason: string;
}

export interface ChordSuggestionsBundle {
  enrichments: ChordSuggestionItem[];
  substitutions: ChordSuggestionItem[];
  nextChords: ChordSuggestionItem[];
}

export interface ProgressionScaleMatch {
  root: NoteIdentity;
  scaleId: string;
  scaleNameFr: string;
  scaleNameEn: string;
  coveragePct: number;
  matchedUnique: number;
  totalUnique: number;
}
