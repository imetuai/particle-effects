/**
 * Christmas Music Box & Festive SFX Engine (Web Audio API)
 * Pure procedural synthesis — works 100% locally with zero external MP3 dependencies.
 */

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Gs4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50,
};

// [note, durationInBeats, bassNote (optional)]
const TRACKS = [
  {
    name: 'Jingle Bells',
    bpm: 138,
    notes: [
      ['E5', 1, 'C4'], ['E5', 1, null], ['E5', 2, 'G3'],
      ['E5', 1, 'C4'], ['E5', 1, null], ['E5', 2, 'G3'],
      ['E5', 1, 'C4'], ['G5', 1, null], ['C5', 1.5, 'E3'], ['D5', 0.5, null],
      ['E5', 4, 'C4'],
      ['F5', 1, 'F3'], ['F5', 1, null], ['F5', 1.5, 'A3'], ['F5', 0.5, null],
      ['F5', 1, 'C4'], ['E5', 1, null], ['E5', 1, 'G3'], ['E5', 0.5, null], ['E5', 0.5, null],
      ['E5', 1, 'D3'], ['D5', 1, null], ['D5', 1, 'A3'], ['E5', 1, null],
      ['D5', 2, 'G3'], ['G5', 2, 'B3'],
      ['E5', 1, 'C4'], ['E5', 1, null], ['E5', 2, 'G3'],
      ['E5', 1, 'C4'], ['E5', 1, null], ['E5', 2, 'G3'],
      ['E5', 1, 'C4'], ['G5', 1, null], ['C5', 1.5, 'E3'], ['D5', 0.5, null],
      ['E5', 4, 'C4'],
      ['F5', 1, 'F3'], ['F5', 1, null], ['F5', 1.5, 'A3'], ['F5', 0.5, null],
      ['F5', 1, 'C4'], ['E5', 1, null], ['E5', 1, 'G3'], ['E5', 0.5, null], ['E5', 0.5, null],
      ['G5', 1, 'G3'], ['G5', 1, null], ['F5', 1, 'B3'], ['D5', 1, null],
      ['C5', 4, 'C4'],
    ],
  },
  {
    name: 'We Wish You a Merry Xmas',
    bpm: 132,
    notes: [
      ['G4', 1, 'G3'],
      ['C5', 1, 'C4'], ['C5', 0.5, null], ['D5', 0.5, null], ['C5', 0.5, null], ['B4', 0.5, null],
      ['A4', 1, 'F3'], ['A4', 1, null], ['A4', 1, 'A3'],
      ['D5', 1, 'D3'], ['D5', 0.5, null], ['E5', 0.5, null], ['D5', 0.5, null], ['C5', 0.5, null],
      ['B4', 1, 'G3'], ['G4', 1, null], ['G4', 1, 'B3'],
      ['E5', 1, 'E3'], ['E5', 0.5, null], ['F5', 0.5, null], ['E5', 0.5, null], ['D5', 0.5, null],
      ['C5', 1, 'A3'], ['A4', 1, null], ['G4', 0.5, 'G3'], ['G4', 0.5, null],
      ['A4', 1, 'F3'], ['D5', 1, 'G3'], ['B4', 1, null],
      ['C5', 2, 'C4'], ['G4', 1, 'G3'],
      ['C5', 1, 'C4'], ['C5', 1, null], ['C5', 1, 'E3'],
      ['B4', 2, 'G3'], ['B4', 1, null],
      ['C5', 1, 'A3'], ['B4', 1, null], ['A4', 1, 'D3'],
      ['G4', 2, 'G3'], ['D5', 1, 'B3'],
      ['E5', 1, 'C4'], ['D5', 1, 'G3'], ['C5', 1, 'E3'],
      ['G5', 1, 'C4'], ['G4', 1, 'G3'], ['G4', 0.5, null], ['G4', 0.5, null],
      ['A4', 1, 'F3'], ['D5', 1, 'G3'], ['B4', 1, null],
      ['C5', 3, 'C4'],
    ],
  },
  {
    name: 'Silent Night',
    bpm: 84,
    notes: [
      ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, 'G3'],
      ['E4', 3, 'C4'],
      ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, 'G3'],
      ['E4', 3, 'C4'],
      ['D5', 2, 'G3'], ['D5', 1, null],
      ['B4', 3, 'B3'],
      ['C5', 2, 'C4'], ['C5', 1, null],
      ['G4', 3, 'E3'],
      ['A4', 2, 'F3'], ['A4', 1, null],
      ['C5', 1.5, 'A3'], ['B4', 0.5, null], ['A4', 1, null],
      ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, 'G3'],
      ['E4', 3, 'C4'],
      ['A4', 2, 'F3'], ['A4', 1, null],
      ['C5', 1.5, 'A3'], ['B4', 0.5, null], ['A4', 1, null],
      ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, 'G3'],
      ['E4', 3, 'C4'],
      ['D5', 2, 'G3'], ['D5', 1, null],
      ['F5', 1.5, 'B3'], ['D5', 0.5, null], ['B4', 1, null],
      ['C5', 3, 'C4'],
      ['E5', 3, 'G3'],
      ['C5', 1.5, 'C4'], ['G4', 0.5, null], ['E4', 1, 'G3'],
      ['G4', 1.5, 'G3'], ['F4', 0.5, null], ['D4', 1, 'B3'],
      ['C4', 4, 'C3'],
    ],
  },
];

export class ChristmasAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.delayGain = null;
    this.isPlaying = false;
    this.currentTrackIndex = 0;
    this.noteIndex = 0;
    this.timerId = null;
    this.volume = 0.7;
    this.beatEnergy = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume * 0.42;

    // Dreamy shimmer echo
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.28;
    this.delayGain = this.ctx.createGain();
    this.delayGain.gain.value = 0.28;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;

    this.masterGain.connect(this.ctx.destination);
    this.masterGain.connect(this.delayNode);
    this.delayNode.connect(filter);
    filter.connect(this.delayGain);
    this.delayGain.connect(this.delayNode);
    this.delayGain.connect(this.ctx.destination);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.42, this.ctx.currentTime, 0.05);
    }
  }

  playBellNote(freq, durationSec, velocity = 0.65) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime;

    // Main warm celesta sine
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Shimmer octave overtone
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    // Crystal bell partial
    const osc3 = this.ctx.createOscillator();
    const gain3 = this.ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);

    const release = Math.max(0.45, durationSec * 1.45);

    gain1.gain.setValueAtTime(0.0001, now);
    gain1.gain.linearRampToValueAtTime(velocity, now + 0.014);
    gain1.gain.exponentialRampToValueAtTime(0.0008, now + release);

    gain2.gain.setValueAtTime(0.0001, now);
    gain2.gain.linearRampToValueAtTime(velocity * 0.22, now + 0.01);
    gain2.gain.exponentialRampToValueAtTime(0.0008, now + release * 0.65);

    gain3.gain.setValueAtTime(0.0001, now);
    gain3.gain.linearRampToValueAtTime(velocity * 0.08, now + 0.006);
    gain3.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);

    osc1.connect(gain1).connect(this.masterGain);
    osc2.connect(gain2).connect(this.masterGain);
    osc3.connect(gain3).connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(now + release + 0.05);
    osc2.stop(now + release + 0.05);
    osc3.stop(now + 0.28);
  }

  playPadNote(freq, durationSec) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const dur = Math.max(0.8, durationSec * 1.6);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  playTrack(index = this.currentTrackIndex) {
    this.init();
    this.stop();
    this.currentTrackIndex = index % TRACKS.length;
    this.noteIndex = 0;
    this.isPlaying = true;
    this._scheduleNext();
  }

  _scheduleNext() {
    if (!this.isPlaying) return;
    const track = TRACKS[this.currentTrackIndex];
    const [noteName, beats, bassName] = track.notes[this.noteIndex];
    const beatSec = 60 / track.bpm;
    const durSec = beats * beatSec;

    const freq = NOTE_FREQ[noteName];
    this.playBellNote(freq, durSec, 0.58);
    if (bassName && NOTE_FREQ[bassName]) {
      this.playPadNote(NOTE_FREQ[bassName], durSec * 1.4);
      this.beatEnergy = 1.0;
    } else {
      this.beatEnergy = Math.max(this.beatEnergy, 0.55);
    }

    this.noteIndex = (this.noteIndex + 1) % track.notes.length;
    this.timerId = window.setTimeout(() => this._scheduleNext(), durSec * 1000);
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    this.playTrack(this.currentTrackIndex);
    return true;
  }

  /** Interactive Gesture Sound Effects */
  playSparkleChime(ascending = true) {
    this.init();
    const notes = ascending
      ? [523.25, 659.25, 783.99, 1046.5]
      : [1046.5, 783.99, 659.25, 523.25];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playBellNote(f, 0.4, 0.35), idx * 55);
    });
    this.beatEnergy = 1.0;
  }

  playFireworkBurst() {
    this.init();
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    chord.forEach((f, i) => {
      setTimeout(() => this.playBellNote(f, 0.65, 0.28), i * 32);
    });
    this.beatEnergy = 1.25;
  }

  sampleEnergy(dt) {
    this.beatEnergy = Math.max(0, this.beatEnergy - dt * 2.4);
    return this.beatEnergy;
  }
}
