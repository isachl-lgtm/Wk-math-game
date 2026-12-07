(function (global) {
  "use strict";

  const MUSIC_TRACKS = [
    "https://mathsgame.kwwclpms.com/music/music-1.mp3",
    "https://mathsgame.kwwclpms.com/music/music-2.mp3",
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxGain = null;
      this.musicGain = null;

      this.musicVol = this._loadVol("wkgarden.musicVol", 0.6);
      this.sfxVol = this._loadVol("wkgarden.sfxVol", 0.9);

      this._musicStarted = false;
      this._trackIndex = 0;
      this._audioEl = null;
      this._usingFallbackMusic = false;
      this._fallbackTimer = null;
      this._fallbackStep = 0;
    }

    _loadVol(key, defVal) {
      try {
        const raw = localStorage.getItem(key);
        if (raw !== null) {
          const n = parseFloat(raw);
          if (!Number.isNaN(n)) return Math.max(0, Math.min(1, n));
        }
      } catch (_) {}
      return defVal;
    }

    _saveVol(key, val) {
      try {
        localStorage.setItem(key, String(val));
      } catch (_) {}
    }

    _ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxVol;
        this.sfxGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicVol * 0.55;
        this.musicGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMusicVol(val01) {
      this.musicVol = Math.max(0, Math.min(1, val01));
      this._saveVol("wkgarden.musicVol", this.musicVol);
      if (this._audioEl) {
        this._audioEl.volume = this.musicVol * 0.55;
      }
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setValueAtTime(this.musicVol * 0.55, this.ctx.currentTime);
      }
    }

    setSfxVol(val01) {
      this.sfxVol = Math.max(0, Math.min(1, val01));
      this._saveVol("wkgarden.sfxVol", this.sfxVol);
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setValueAtTime(this.sfxVol, this.ctx.currentTime);
      }
    }

    startMusic() {
      this._ensureContext();
      if (this._musicStarted) {
        if (this._audioEl && this._audioEl.paused && !this._usingFallbackMusic) {
          this._audioEl.play().catch(() => {});
        }
        return;
      }
      this._musicStarted = true;
      this._playTrack(this._trackIndex);
    }

    _playTrack(idx) {
      if (this._usingFallbackMusic) return;
      const url = MUSIC_TRACKS[idx % MUSIC_TRACKS.length];
      if (!this._audioEl) {
        this._audioEl = new Audio();
        this._audioEl.preload = "auto";
        this._audioEl.addEventListener("ended", () => {
          this._trackIndex = (this._trackIndex + 1) % MUSIC_TRACKS.length;
          this._playTrack(this._trackIndex);
        });
        this._audioEl.addEventListener("error", () => {
          this._startFallbackMusic();
        });
      }
      this._audioEl.volume = this.musicVol * 0.55;
      this._audioEl.src = url;
      const p = this._audioEl.play();
      if (p && typeof p.catch === "function") {
        p.catch((err) => {
          if (err && err.name !== "NotAllowedError") {
            this._startFallbackMusic();
          } else {
            // Allow retry on next pointer gesture if autoplay blocked
            this._musicStarted = false;
          }
        });
      }
    }

    _startFallbackMusic() {
      if (this._usingFallbackMusic) return;
      this._usingFallbackMusic = true;
      const ctx = this._ensureContext();
      if (!ctx) return;
      const melody = [
        523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
        523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 587.33, 392.0,
      ];
      const bass = [261.63, 261.63, 392.0, 392.0, 349.23, 349.23, 392.0, 293.66];
      const stepMs = 220;
      const tick = () => {
        if (!this.ctx || this.ctx.state !== "running") return;
        const now = this.ctx.currentTime;
        const freq = melody[this._fallbackStep % melody.length];
        const bFreq = bass[Math.floor(this._fallbackStep / 2) % bass.length];
        this._toneOn(this.musicGain, "triangle", freq, now, 0.16, 0.16);
        if (this._fallbackStep % 2 === 0) {
          this._toneOn(this.musicGain, "sine", bFreq, now, 0.25, 0.12);
        }
        this._fallbackStep++;
      };
      this._fallbackTimer = setInterval(tick, stepMs);
    }

    _toneOn(dest, type, freq, startTime, duration, vol, endFreq) {
      if (!this.ctx || !dest) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
      }
      gain.gain.setValueAtTime(vol, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }

    click() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      this._toneOn(this.sfxGain, "triangle", 900, ctx.currentTime, 0.06, 0.15);
    }

    countdown(n) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      if (n > 0) {
        this._toneOn(this.sfxGain, "square", 620, ctx.currentTime, 0.16, 0.16);
      } else {
        this._toneOn(this.sfxGain, "square", 990, ctx.currentTime, 0.4, 0.2);
      }
    }

    fanfare() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const notes = [523, 659, 784, 1047, 1319];
      const t0 = ctx.currentTime;
      notes.forEach((f, i) => {
        this._toneOn(this.sfxGain, "square", f, t0 + i * 0.1, 0.16, 0.14);
      });
    }

    correct() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const notes = [523, 659, 784, 1047];
      const t0 = ctx.currentTime;
      notes.forEach((f, i) => {
        this._toneOn(this.sfxGain, "square", f, t0 + i * 0.09, 0.12, 0.12);
      });
    }

    wrong() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      this._toneOn(this.sfxGain, "sawtooth", 220, ctx.currentTime, 0.28, 0.18, 110);
    }

    clang() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Bandpass white noise burst (2800 Hz, Q=1.2, 0.3s, vol=0.5)
      const len = Math.floor(ctx.sampleRate * 0.3);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2800;
      filter.Q.value = 1.2;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.5, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxGain);
      noise.start(now);

      // Metallic square partials
      this._toneOn(this.sfxGain, "square", 340, now, 0.4, 0.22, 170);
      this._toneOn(this.sfxGain, "square", 507, now, 0.35, 0.15, 250);
    }

    tickUrgent() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      this._toneOn(this.sfxGain, "square", 1100, ctx.currentTime, 0.07, 0.1);
    }

    sad() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const notes = [392, 330, 262];
      const t0 = ctx.currentTime;
      notes.forEach((f, i) => {
        this._toneOn(this.sfxGain, "triangle", f, t0 + i * 0.22, 0.3, 0.16);
      });
    }
  }

  global.WKAudio = new SoundEngine();
})(window);
