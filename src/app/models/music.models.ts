export type NotationLang = 'FR' | 'EN';
export type DisplayMode = 'NOTES' | 'INTERVALS';
export type InstrumentMode = 'guitar' | 'bass' | 'piano';
export type VoicingCategory = 'full' | 'shell' | 'triad';

export interface NoteIdentity {
  letterIndex: number; // 0=C, 1=D, 2=E, 3=F, 4=G, 5=A, 6=B
  accidental: number;  // -2=bb, -1=b, 0=nat, 1=#, 2=x
  pitchClass: number;  // 0..11
}

export interface ScaleDefinition {
  id: string;
  nameFr: string;
  nameEn: string;
  intervals: number[];      // semitones from root
  degreeOffsets: number[];  // diatonic letter offsets (0..6)
  intervalLabels: string[]; // e.g. ['R', '2', '3', '4', '5', '6', '7']
  isHeptatonic: boolean;
}

export interface ChordDefinition {
  id: string;
  symbol: string;
  nameFr: string;
  nameEn: string;
  intervals: number[];
  degreeOffsets: number[];
  intervalLabels: string[];
}

export interface DiatonicChord {
  degree: number; // 1..7
  roman: string;
  root: NoteIdentity;
  chordId: string;
  chordSymbol: string;
  notes: NoteIdentity[];
}

export interface TuningDefinition {
  id: string;
  name: string;
  midiNotes: number[]; // from lowest string to highest string (4, 5, 6, or 7 strings)
}

export type VoicingDifficulty = 'easy' | 'barre' | 'jazz';

export interface ChordVoicing {
  name: string;
  category: VoicingCategory;
  difficulty?: VoicingDifficulty;
  frets: (number | null)[]; // length 6, index 0 = string 6 (low E) .. index 5 = string 1 (high E), null = muted
  baseFret: number;
  barres?: number[];
}

export type PianoVoicingKind = 'slash' | 'inversion' | 'open' | 'drop2' | 'shell' | 'rootless';

export interface PianoVoicing {
  name: string;
  midiNotes: number[];
  leftHandNotes?: number[];
  kind?: PianoVoicingKind;
  inversionIndex?: number;
}

export interface ChordAlternative {
  chord: string;
  confidence: number; // 0..100
}

export interface SongMeasure {
  id: string;
  chord: string;        // e.g. "Am7", "D7", "Gmaj7", "D/F#"
  beats: number;        // default 4
  startSec?: number;    // exact tracked audio start time (seconds)
  endSec?: number;      // exact tracked audio end time (seconds)
  alternatives?: ChordAlternative[]; // Top-3 neural chord candidates
  keyRoot?: string;     // optional modulation e.g. "G", "Bb"
  keyScaleId?: string;  // optional scale id e.g. "major", "harmonic_minor"
  section?: string;     // e.g. "A", "Refrain", "Pont"
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  category?: string;
  favorite?: boolean;
  bpm: number;
  timeSignature: number; // 4 for 4/4, 3 for 3/4
  defaultKeyRoot: string;
  defaultScaleId: string;
  measures: SongMeasure[];
  audioTrackId?: string;
  audioFileName?: string;
  audioDuration?: number;
  audioOffsetSec?: number;
  audioBaseOffsetSec?: number;
  audioOriginalBpm?: number;
}

export type HarmonicRole = 'root' | 'third' | 'fifth' | 'seventh' | 'extension' | 'scale' | 'none';
