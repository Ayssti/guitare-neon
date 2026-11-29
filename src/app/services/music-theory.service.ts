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
  VoicingCategory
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
  { id: '9', symbol: '9', nameFr: 'Dominante 9', nameEn: 'Dominant 9', intervals: [0, 4, 7, 10, 2], degreeOffsets: [0, 2, 4, 6, 1], intervalLabels: ['R', '3', '5', 'b7', '9'] }
];

export const TUNINGS: TuningDefinition[] = [
  { id: 'standard', name: 'Standard (E A D G B E)', midiNotes: [40, 45, 50, 55, 59, 64] },
  { id: 'drop_d', name: 'Drop D (D A D G B E)', midiNotes: [38, 45, 50, 55, 59, 64] },
  { id: 'eb_standard', name: 'E♭ Standard (E♭ A♭ D♭ G♭ B♭ E♭)', midiNotes: [39, 44, 49, 54, 58, 63] },
  { id: 'dadgad', name: 'DADGAD (D A D G A D)', midiNotes: [38, 45, 50, 55, 57, 62] }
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
  readonly progressions = PROGRESSION_PRESETS;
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
    if (['2', 'b2', '4', '#4', '6', 'b6', '9', '11', '13'].includes(intervalLabel)) return 'extension';
    return 'scale';
  }

  /**
   * Parse un symbole d'accord (EN ou FR, ASCII ou Unicode, avec ou sans espace, ex: "Am7", "Fa♯ maj7", "Mi♭ aug", "Sol 7")
   */
  parseChordSymbol(raw: string): { root: NoteIdentity; chordId: string } | null {
    const clean = raw.trim();
    if (!clean) return null;

    // Match FR first (Do, Ré/Re, Mi, Fa, Sol, La, Si)
    const frRegex = /^(Do|Ré|Re|Mi|Fa|Sol|La|Si)(#|♯|b|♭)?\s*(.*)$/i;
    const enRegex = /^([A-G])(#|♯|b|♭)?\s*(.*)$/;

    let letterIndex: number;
    let accStr: string;
    let suffix: string;

    const frMatch = clean.match(frRegex);
    if (frMatch) {
      const map: Record<string, number> = {
        'do': 0, 'ré': 1, 're': 1, 'mi': 2, 'fa': 3, 'sol': 4, 'la': 5, 'si': 6
      };
      letterIndex = map[frMatch[1].toLowerCase()];
      accStr = frMatch[2] || '';
      suffix = (frMatch[3] || '').trim();
    } else {
      const enMatch = clean.match(enRegex);
      if (!enMatch) return null;
      letterIndex = NATURAL_LETTERS_EN.indexOf(enMatch[1]);
      accStr = enMatch[2] || '';
      suffix = (enMatch[3] || '').trim();
    }

    const accidental = (accStr === '#' || accStr === '♯') ? 1 : (accStr === 'b' || accStr === '♭') ? -1 : 0;
    const pitchClass = (NATURAL_PITCHES[letterIndex] + accidental + 12) % 12;
    const root: NoteIdentity = { letterIndex, accidental, pitchClass };

    // Remove slash bass for core chord lookup
    const baseSuffix = suffix.split('/')[0].trim();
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
    else if (normalized === '5') chordId = '5';
    else if (normalized === 'mmaj7' || normalized === 'minmaj7') chordId = 'mMaj7';
    else if (normalized === 'add9') chordId = 'add9';
    else if (normalized === '9') chordId = '9';

    return { root, chordId };
  }

  parseRootString(raw: string): NoteIdentity {
    const parsed = this.parseChordSymbol(raw);
    return parsed ? parsed.root : this.roots[0];
  }

  formatChordParts(root: NoteIdentity, chordId: string, lang: NotationLang): { rootLabel: string; qualityLabel: string; separator: string } {
    const chord = this.getChordById(chordId);
    const rootLabel = this.formatNote(root, lang);
    const qualityLabel = chord.symbol;
    if (!qualityLabel) {
      return { rootLabel, qualityLabel: '', separator: '' };
    }
    const wordSuffixes = new Set(['aug', 'dim', 'dim7', 'sus2', 'sus4', 'add9']);
    const separator = lang === 'FR' || wordSuffixes.has(chordId) ? ' ' : '';
    return { rootLabel, qualityLabel, separator };
  }

  formatChordName(root: NoteIdentity, chordId: string, lang: NotationLang): string {
    const { rootLabel, qualityLabel, separator } = this.formatChordParts(root, chordId, lang);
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
  generateVoicings(root: NoteIdentity, chordId: string, tuning: TuningDefinition, uiLang: UiLang = 'fr'): ChordVoicing[] {
    const chordDef = this.getChordById(chordId);
    const chordPcs = chordDef.intervals.map(i => (root.pitchClass + i) % 12);
    const chordPitchSet = new Set(chordPcs);
    const requiredPcs = this.getRequiredPitchClasses(root.pitchClass, chordDef);
    const isFr = uiLang === 'fr';

    const voicings: ChordVoicing[] = [];
    const seen = new Set<string>();

    const tryAdd = (
      frets: (number | null)[],
      name: string,
      category: VoicingCategory,
      opts: { allowGap?: boolean; checkRequired?: boolean; maxSpan?: number; maxOpenFret?: number } = {}
    ): boolean => {
      const sig = frets.join(',');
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
      if (hasOpen && maxFret > (opts.maxOpenFret ?? 4)) return false;

      const { fingers, barreFret } = this.estimateFingers(frets);
      if (fingers > 4) return false;

      const presentPcs = new Set<number>();
      for (const s of playedIndices) {
        const pc = (tuning.midiNotes[s] + frets[s]!) % 12;
        if (!chordPitchSet.has(pc)) return false;
        presentPcs.add(pc);
      }

      if (opts.checkRequired !== false) {
        if (requiredPcs.some(pc => !presentPcs.has(pc))) return false;
      }

      const baseFret = (hasOpen && maxFret <= 4) || maxFret <= 4 ? 1 : minFret;
      seen.add(sig);
      voicings.push({
        name,
        category,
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
      const perStringOptions: number[][] = [];
      for (let s = bassString + 1; s < 6; s++) {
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

      // Teste jusqu'à quelle corde aiguë l'accord s'étend (toujours au moins 3 cordes, 4 si accord 4+ sons)
      const minTopString = Math.min(5, bassString + (chordPcs.length >= 4 ? 3 : 2));
      const working: (number | null)[] = [null, null, null, null, null, null];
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
          if (topString === 5) score += 4; // préfère aller jusqu'à la corde 1 quand jouable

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

      for (let topS = 5; topS >= minTopString; topS--) {
        working.fill(null);
        working[bassString] = bassFret;
        dfs(bassString + 1, topS);
      }

      return bestShape;
    };

    const stringLabel = (s: number) => {
      if (s === 0) return isFr ? 'Basse corde 6' : 'String 6 bass';
      if (s === 1) return isFr ? 'Basse corde 5' : 'String 5 bass';
      return isFr ? 'Basse corde 4' : 'String 4 bass';
    };

    // =========================================================================
    // 1. ACCORDS OUVERTS / CORDES À VIDE
    // =========================================================================
    for (const bassString of [0, 1, 2]) {
      const openMidi = tuning.midiNotes[bassString];
      for (let f = 0; f <= 3; f++) {
        if ((openMidi + f) % 12 !== root.pitchClass) continue;
        const shape = searchBestFullShape(bassString, f, 1, 4, true, true);
        if (shape) {
          const label = isFr
            ? `Ouvert · Cordes à vide (${stringLabel(bassString)})`
            : `Open · Open strings (${stringLabel(bassString)})`;
          tryAdd(shape, label, 'open', { maxSpan: 4, maxOpenFret: 4 });
        }
      }
    }

    // 1b. Variantes résonantes (position milieu avec cordes aiguës 1 ou 2 à vide)
    for (const bassString of [0, 1]) {
      const openMidi = tuning.midiNotes[bassString];
      const highOpenInChord = [4, 5].some(s => chordPitchSet.has(tuning.midiNotes[s] % 12));
      if (!highOpenInChord) continue;
      for (let f = 4; f <= 9; f++) {
        if ((openMidi + f) % 12 !== root.pitchClass) continue;
        const frets: (number | null)[] = [null, null, null, null, null, null];
        frets[bassString] = f;
        const used = new Set<number>([root.pitchClass]);
        for (let s = bassString + 1; s < 6; s++) {
          const om = tuning.midiNotes[s];
          if (s >= 4 && chordPitchSet.has(om % 12)) {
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
          if (tryAdd(frets, label, 'open', { maxSpan: 3, maxOpenFret: 12 })) {
            break;
          }
        }
      }
    }

    // =========================================================================
    // 2. POSITIONS COMPLÈTES (CAGED / BARRÉS) + DROP 2
    // =========================================================================
    const cagedConfigs: { bassString: number; frLabel: string; enLabel: string }[] = [
      { bassString: 0, frLabel: 'Forme Mi (Corde 6)', enLabel: 'E-Shape (String 6)' },
      { bassString: 1, frLabel: 'Forme La (Corde 5)', enLabel: 'A-Shape (String 5)' },
      { bassString: 2, frLabel: 'Forme Ré (Corde 4)', enLabel: 'D-Shape (String 4)' }
    ];

    for (const cfg of cagedConfigs) {
      const openMidi = tuning.midiNotes[cfg.bassString];
      let added = 0;
      for (let f = 1; f <= 12 && added < 2; f++) {
        if ((openMidi + f) % 12 !== root.pitchClass) continue;

        // Forme vers les frettes supérieures (E / A / D)
        const fwd = searchBestFullShape(cfg.bassString, f, f, Math.min(15, f + 3), false, false);
        if (fwd) {
          const lbl = isFr ? `${cfg.frLabel} · Fr. ${f}` : `${cfg.enLabel} · Fr. ${f}`;
          if (tryAdd(fwd, lbl, 'full', { maxSpan: 4 })) added++;
        }

        // Forme vers les frettes inférieures (C / G) si f >= 3
        if (f >= 3 && added < 2) {
          const bwd = searchBestFullShape(cfg.bassString, f, Math.max(1, f - 3), f, false, false);
          if (bwd) {
            const minFr = Math.min(...bwd.filter((x): x is number => x !== null && x > 0));
            const shapeName = cfg.bassString === 0
              ? (isFr ? 'Forme Sol (Corde 6)' : 'G-Shape (String 6)')
              : cfg.bassString === 1
                ? (isFr ? 'Forme Do (Corde 5)' : 'C-Shape (String 5)')
                : (isFr ? 'Forme Ré compacte' : 'Compact D-Shape');
            const lbl = `${shapeName} · Fr. ${minFr}`;
            if (tryAdd(bwd, lbl, 'full', { maxSpan: 4 })) added++;
          }
        }
      }
    }

    // 2b. Voicings Drop 2 sur 4 cordes adjacentes pour les accords 7èmes (tous les 4 sons présents)
    if (chordPcs.length === 4) {
      const dropSets: { strings: [number, number, number, number]; fr: string; en: string }[] = [
        { strings: [2, 3, 4, 5], fr: 'Drop 2 (cordes 1–4)', en: 'Drop 2 (strings 1–4)' },
        { strings: [1, 2, 3, 4], fr: 'Drop 2 (cordes 2–5)', en: 'Drop 2 (strings 2–5)' }
      ];
      for (const ds of dropSets) {
        const [s0, s1, s2, s3] = ds.strings;
        let foundDrop = 0;
        for (let f0 = 1; f0 <= 10 && foundDrop < 2; f0++) {
          const pc0 = (tuning.midiNotes[s0] + f0) % 12;
          if (pc0 !== root.pitchClass) continue;
          const m0 = tuning.midiNotes[s0] + f0;
          const others = chordPcs.filter(pc => pc !== pc0);
          // Cherche le combo le plus compact contenant exactement les 4 sons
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
            const frets: (number | null)[] = [null, null, null, null, null, null];
            frets[s0] = bestCombo[0];
            frets[s1] = bestCombo[1];
            frets[s2] = bestCombo[2];
            frets[s3] = bestCombo[3];
            const lbl = `${isFr ? ds.fr : ds.en} · Fr. ${Math.min(...bestCombo.filter(x => x > 0))}`;
            if (tryAdd(frets, lbl, 'full', { maxSpan: 4 })) foundDrop++;
          }
        }
      }
    }

    // =========================================================================
    // 3. TRIADES COMPLÈTES (4 GROUPES DE 3 CORDES × 3 RENVERSEMENTS = 12 TRIADES)
    //    + SHELL VOICINGS (3 NOTES) POUR LES ACCORDS 7ÈMES / 9ÈMES
    // =========================================================================
    if (chordPcs.length >= 3) {
      // Choix théoriquement juste des 3 notes pour les voicings 3 cordes
      let triadPcs: number[];
      let triadPrefix: string;
      let invNames: [string, string, string];

      if (chordPcs.length === 3) {
        triadPcs = [chordPcs[0], chordPcs[1], chordPcs[2]];
        triadPrefix = isFr ? 'Triade' : 'Triad';
        invNames = isFr ? ['Fond.', '1er renv.', '2e renv.'] : ['Root pos.', '1st inv.', '2nd inv.'];
      } else if (chordId === 'm7b5' || chordId === 'dim7') {
        // Pour demi-diminué / diminué 7 : R + b5 + 7 (ou b3 + b5 + 7) pour garder la couleur altérée
        triadPcs = [chordPcs[0], chordPcs[2], chordPcs[3]];
        triadPrefix = isFr ? 'Shell (R–♭5–7)' : 'Shell (R–♭5–7)';
        invNames = isFr ? ['Basse R', 'Basse ♭5', 'Basse 7'] : ['Root bass', '♭5 bass', '7th bass'];
      } else if (chordId === 'add9') {
        triadPcs = [chordPcs[0], chordPcs[1], chordPcs[3]]; // R, 3, 9
        triadPrefix = isFr ? 'Triade add9 (R–3–9)' : 'Add9 triad (R–3–9)';
        invNames = isFr ? ['Basse R', 'Basse 3', 'Basse 9'] : ['Root bass', '3rd bass', '9th bass'];
      } else if (chordId === '9') {
        triadPcs = [chordPcs[1], chordPcs[3], chordPcs[4]]; // Voicing rootless 3–♭7–9 très utilisé à la guitare
        triadPrefix = isFr ? 'Shell 9 (3–♭7–9)' : '9th Shell (3–♭7–9)';
        invNames = isFr ? ['Basse 3', 'Basse ♭7', 'Basse 9'] : ['3rd bass', '♭7 bass', '9th bass'];
      } else {
        // maj7, 7, m7, mMaj7 -> Shell voicing classique (R, 3, 7)
        triadPcs = [chordPcs[0], chordPcs[1], chordPcs[3]];
        triadPrefix = isFr ? 'Shell (R–3–7)' : 'Shell (R–3–7)';
        invNames = isFr ? ['Basse R', 'Basse 3', 'Basse 7'] : ['Root bass', '3rd bass', '7th bass'];
      }

      const adjacentSets: { strings: [number, number, number]; fr: string; en: string }[] = [
        { strings: [3, 4, 5], fr: 'cordes 1–2–3', en: 'strings 1–2–3' },
        { strings: [2, 3, 4], fr: 'cordes 2–3–4', en: 'strings 2–3–4' },
        { strings: [1, 2, 3], fr: 'cordes 3–4–5', en: 'strings 3–4–5' },
        { strings: [0, 1, 2], fr: 'cordes 4–5–6', en: 'strings 4–5–6' }
      ];

      for (const set of adjacentSets) {
        const [sA, sB, sC] = set.strings;
        const setName = isFr ? set.fr : set.en;

        // Pour chaque renversement (note de basse = triadPcs[invIdx]), trouve la position fermée la plus confortable
        for (let invIdx = 0; invIdx < 3; invIdx++) {
          const bassPc = triadPcs[invIdx];
          const midPc = triadPcs[(invIdx + 1) % 3];
          const topPc = triadPcs[(invIdx + 2) % 3];
          // Vérifie aussi l'ordre alternatif (mid/top inversés) au cas où l'accordage (ex: DADGAD) change les intervalles
          const orders: [number, number][] = [[midPc, topPc], [topPc, midPc]];

          let bestFrets: [number, number, number] | null = null;
          let bestScore = -Infinity;

          for (let fA = 0; fA <= 14; fA++) {
            if ((tuning.midiNotes[sA] + fA) % 12 !== bassPc) continue;
            const midiA = tuning.midiNotes[sA] + fA;

            for (const [pcB, pcC] of orders) {
              // Trouve fB (note la plus proche au-dessus de midiA dans 0..17)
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

                  // Privilégie la position fermée standard (ordre canonique mid/top), faible écart, et frette basse/moyenne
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
            const frets: (number | null)[] = [null, null, null, null, null, null];
            frets[sA] = bestFrets[0];
            frets[sB] = bestFrets[1];
            frets[sC] = bestFrets[2];
            const label = `${triadPrefix} (${setName}) · ${invNames[invIdx]}`;
            tryAdd(frets, label, 'triad', { checkRequired: false, maxSpan: 4, maxOpenFret: 4 });
          }
        }
      }

      // 3b. Pour les accords 7èmes : ajoute aussi les voicings Jazz Shell classiques avec corde sautée (6-4-3 et 5-3-2)
      if (chordPcs.length >= 4 && chordId !== 'add9') {
        const jazzSkipSets: { strings: [number, number, number]; fr: string; en: string }[] = [
          { strings: [0, 2, 3], fr: 'Jazz Shell (cordes 6–4–3)', en: 'Jazz Shell (strings 6–4–3)' },
          { strings: [1, 3, 4], fr: 'Jazz Shell (cordes 5–3–2)', en: 'Jazz Shell (strings 5–3–2)' }
        ];
        const shellNotes = chordId === 'm7b5' || chordId === 'dim7'
          ? [chordPcs[0], chordPcs[2], chordPcs[3]]
          : [chordPcs[0], chordPcs[1], chordPcs[3]];

        for (const js of jazzSkipSets) {
          const [s0, s1, s2] = js.strings;
          for (let f0 = 1; f0 <= 10; f0++) {
            if ((tuning.midiNotes[s0] + f0) % 12 !== shellNotes[0]) continue;
            let bestPair: [number, number] | null = null;
            let bestSpan = 99;
            for (let f1 = Math.max(0, f0 - 2); f1 <= f0 + 2; f1++) {
              const pc1 = (tuning.midiNotes[s1] + f1) % 12;
              if (pc1 !== shellNotes[1] && pc1 !== shellNotes[2]) continue;
              const need2 = pc1 === shellNotes[1] ? shellNotes[2] : shellNotes[1];
              for (let f2 = Math.max(0, f0 - 2); f2 <= f0 + 2; f2++) {
                if ((tuning.midiNotes[s2] + f2) % 12 !== need2) continue;
                const nonZero = [f0, f1, f2].filter(x => x > 0);
                const span = nonZero.length > 1 ? Math.max(...nonZero) - Math.min(...nonZero) : 0;
                if (span <= 3 && span < bestSpan) {
                  bestSpan = span;
                  bestPair = [f1, f2];
                }
              }
            }
            if (bestPair) {
              const frets: (number | null)[] = [null, null, null, null, null, null];
              frets[s0] = f0;
              frets[s1] = bestPair[0];
              frets[s2] = bestPair[1];
              const lbl = `${isFr ? js.fr : js.en} · Fr. ${Math.min(...[f0, bestPair[0], bestPair[1]].filter(x => x > 0))}`;
              if (tryAdd(frets, lbl, 'triad', { allowGap: true, checkRequired: false, maxSpan: 3 })) {
                break;
              }
            }
          }
        }
      }
    }

    return voicings;
  }

  /**
   * Génère des voicings piano (état fondamental, renversements, accord ouvert, shell).
   */
  generatePianoVoicings(root: NoteIdentity, chordId: string, uiLang: UiLang = 'fr'): PianoVoicing[] {
    const chordDef = this.getChordById(chordId);
    const isFr = uiLang === 'fr';
    const baseMidi = 48 + root.pitchClass; // C3..B3

    const rootPos: number[] = [];
    chordDef.intervals.forEach((interval, idx) => {
      let note = baseMidi + interval;
      if (idx > 0 && note <= rootPos[idx - 1]) {
        note += 12;
      }
      rootPos.push(note);
    });

    const voicings: PianoVoicing[] = [
      { name: isFr ? 'État fondamental' : 'Root position', midiNotes: rootPos }
    ];

    let prev = [...rootPos];
    const maxInv = Math.min(3, rootPos.length - 1);
    const invNames = isFr
      ? ['1er renversement', '2e renversement', '3e renversement']
      : ['1st inversion', '2nd inversion', '3rd inversion'];
    for (let inv = 0; inv < maxInv; inv++) {
      const next = [...prev.slice(1), prev[0] + 12];
      const shifted = next[0] >= 64 ? next.map(n => n - 12) : next;
      voicings.push({ name: invNames[inv], midiNotes: shifted });
      prev = next;
    }

    if (rootPos.length >= 3) {
      const bass = baseMidi - 12 >= 36 ? baseMidi - 12 : baseMidi;
      const upper = rootPos.map((n, i) => (i === 1 ? n + 12 : n)).sort((a, b) => a - b);
      const spread = Array.from(new Set([bass, ...upper])).sort((a, b) => a - b);
      voicings.push({
        name: isFr ? 'Accord ouvert (2 mains)' : 'Open voicing (2 hands)',
        midiNotes: spread
      });
    }

    if (rootPos.length >= 4 && chordId !== 'add9') {
      const shell = chordId === 'm7b5' || chordId === 'dim7'
        ? [rootPos[0], rootPos[2], rootPos[3]]
        : [rootPos[0], rootPos[1], rootPos[3]];
      voicings.push({
        name: isFr
          ? (chordId === 'm7b5' || chordId === 'dim7' ? 'Shell Jazz (R + ♭5 + 7)' : 'Shell Jazz (R + 3 + 7)')
          : (chordId === 'm7b5' || chordId === 'dim7' ? 'Jazz Shell (R + ♭5 + 7)' : 'Jazz Shell (R + 3 + 7)'),
        midiNotes: shell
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
