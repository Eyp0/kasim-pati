// Romantic Procedural Ambient Audio Engine using Web Audio API
// 100% self-contained, no external MP3 dependencies!

class RomanticAudio {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.masterGain = null;
    this.chordsTimer = null;
    this.melodyTimer = null;

    // Romantic Chord Frequencies (Ebmaj9, Cm9, Abmaj7, Bb9)
    this.chordProgression = [
      [155.56, 196.00, 233.08, 293.66, 349.23], // Ebmaj9 (Eb3, G3, Bb3, D4, F4)
      [130.81, 155.56, 196.00, 233.08, 293.66], // Cm9 (C3, Eb3, G3, Bb3, D4)
      [103.83, 155.56, 207.65, 261.63, 311.13], // Abmaj7 (Ab2, Eb3, Ab3, C4, Eb4)
      [116.54, 174.61, 233.08, 293.66, 349.23]  // Bb9 (Bb2, F3, Bb3, D4, F4)
    ];
    this.currentChordIndex = 0;

    // Romantic chime frequencies for ethereal wind chimes
    this.chimeScale = [587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66]; // D5, E5, G5, A5, C6, D6
  }

  init() {
    if (this.ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContext();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.18, this.ctx.currentTime);

    // Warm Lowpass filter for dreamy underwater/cloudy atmosphere
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.setValueAtTime(1200, this.ctx.currentTime);
    this.filter.Q.setValueAtTime(1.5, this.ctx.currentTime);

    this.masterGain.connect(this.filter);
    this.filter.connect(this.ctx.destination);
  }

  toggle() {
    if (!this.ctx) this.init();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  start() {
    this.isPlaying = true;
    this.playChordStep();
    this.scheduleNextChord();
    this.scheduleMelodyChimes();
  }

  stop() {
    this.isPlaying = false;
    clearTimeout(this.chordsTimer);
    clearTimeout(this.melodyTimer);
  }

  playChordStep() {
    if (!this.isPlaying || !this.ctx) return;

    const chord = this.chordProgression[this.currentChordIndex];
    this.currentChordIndex = (this.currentChordIndex + 1) % this.chordProgression.length;

    const now = this.ctx.currentTime;
    const chordDuration = 5.5;

    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      // Warm sound: mix sine with slight detuned triangle
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 0.8, now);

      // Smooth romantic envelope
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 1.8);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + chordDuration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + chordDuration + 0.1);
    });
  }

  scheduleNextChord() {
    if (!this.isPlaying) return;
    this.chordsTimer = setTimeout(() => {
      this.playChordStep();
      this.scheduleNextChord();
    }, 5000);
  }

  scheduleMelodyChimes() {
    if (!this.isPlaying) return;

    const delay = 1200 + Math.random() * 2500;
    this.melodyTimer = setTimeout(() => {
      this.playChime();
      this.scheduleMelodyChimes();
    }, delay);
  }

  playChime() {
    if (!this.isPlaying || !this.ctx) return;

    const now = this.ctx.currentTime;
    const freq = this.chimeScale[Math.floor(Math.random() * this.chimeScale.length)];

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Delicate bell envelope
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 3.0);
  }
}

window.romanticAudio = new RomanticAudio();

