/**
 * 8-Bit Snake — Pure Web Audio API Chiptune Sound Synthesizer
 * Exposes window.SnakeAudio with graceful fallback when Web Audio is unavailable.
 */
(function (global) {
  "use strict";

  var audioCtx = null;
  var muted = false;

  /**
   * Lazily instantiate and resume the Web Audio API context on user gesture.
   * Returns null if Web Audio is unavailable or blocked.
   */
  function getContext() {
    try {
      if (!audioCtx) {
        var AudioContextCtor = global.AudioContext || global.webkitAudioContext;
        if (!AudioContextCtor) {
          return null;
        }
        audioCtx = new AudioContextCtor();
      }
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        var resumeResult = audioCtx.resume();
        if (resumeResult && typeof resumeResult.catch === "function") {
          resumeResult.catch(function () {});
        }
      }
      return audioCtx;
    } catch (_err) {
      return null;
    }
  }

  /**
   * Schedule a single 8-bit chiptune note with crisp retro attack/decay.
   */
  function playTone(ctx, opts) {
    var now = opts.startTime;
    var duration = opts.duration;
    var peakGain = opts.gain !== undefined ? opts.gain : 0.12;

    var osc = ctx.createOscillator();
    var gainNode = ctx.createGain();

    osc.type = opts.type || "square";
    osc.frequency.setValueAtTime(opts.freq, now);

    if (opts.endFreq && opts.endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(opts.endFreq, now + duration);
    }

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(peakGain, now + 0.008);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  /**
   * Play a sequence of notes safely.
   */
  function playSequence(notes) {
    if (muted) {
      return;
    }
    var ctx = getContext();
    if (!ctx) {
      return;
    }
    try {
      var baseTime = ctx.currentTime + 0.005;
      for (var i = 0; i < notes.length; i++) {
        var n = notes[i];
        playTone(ctx, {
          freq: n.freq,
          endFreq: n.endFreq,
          type: n.type || "square",
          gain: n.gain !== undefined ? n.gain : 0.11,
          startTime: baseTime + (n.offset || 0),
          duration: n.duration || 0.08
        });
      }
    } catch (_err) {
      // Fail silently if audio hardware or scheduling is unavailable.
    }
  }

  var SnakeAudio = {
    /**
     * Upbeat 8-bit arpeggio when starting/restarting a run.
     */
    playStart: function () {
      playSequence([
        { freq: 523.25, offset: 0.00, duration: 0.065, type: "square", gain: 0.10 }, // C5
        { freq: 659.25, offset: 0.06, duration: 0.065, type: "square", gain: 0.10 }, // E5
        { freq: 783.99, offset: 0.12, duration: 0.065, type: "square", gain: 0.11 }, // G5
        { freq: 1046.50, offset: 0.18, duration: 0.14, type: "square", gain: 0.12 }, // C6
        { freq: 261.63, offset: 0.18, duration: 0.14, type: "triangle", gain: 0.12 } // C4 bass
      ]);
    },

    /**
     * Crisp retro 2-step upward blip when eating an apple.
     */
    playEat: function () {
      playSequence([
        { freq: 587.33, offset: 0.00, duration: 0.045, type: "square", gain: 0.10 }, // D5
        { freq: 880.00, offset: 0.04, duration: 0.075, type: "square", gain: 0.11 }  // A5
      ]);
    },

    /**
     * Sparkling 3-note coin chime for the golden bonus berry.
     */
    playBonus: function () {
      playSequence([
        { freq: 987.77, offset: 0.00, duration: 0.06, type: "square", gain: 0.10 },  // B5
        { freq: 1318.51, offset: 0.055, duration: 0.07, type: "square", gain: 0.11 }, // E6
        { freq: 1975.53, offset: 0.115, duration: 0.16, type: "square", gain: 0.12 }  // B6
      ]);
    },

    /**
     * Classic 8-bit ascending fanfare when advancing a level.
     */
    playLevelUp: function () {
      playSequence([
        { freq: 523.25, offset: 0.00, duration: 0.07, type: "square", gain: 0.10 },  // C5
        { freq: 659.25, offset: 0.07, duration: 0.07, type: "square", gain: 0.10 },  // E5
        { freq: 783.99, offset: 0.14, duration: 0.07, type: "square", gain: 0.11 },  // G5
        { freq: 1046.50, offset: 0.21, duration: 0.09, type: "square", gain: 0.11 }, // C6
        { freq: 783.99, offset: 0.30, duration: 0.07, type: "square", gain: 0.10 },  // G5
        { freq: 1046.50, offset: 0.37, duration: 0.20, type: "square", gain: 0.13 }, // C6
        { freq: 523.25, offset: 0.37, duration: 0.20, type: "triangle", gain: 0.12 } // C5 harmony
      ]);
    },

    /**
     * Descending retro wah-wah when the game ends.
     */
    playGameOver: function () {
      playSequence([
        { freq: 392.00, endFreq: 369.99, offset: 0.00, duration: 0.14, type: "sawtooth", gain: 0.11 }, // G4
        { freq: 349.23, endFreq: 329.63, offset: 0.15, duration: 0.14, type: "sawtooth", gain: 0.11 }, // F4
        { freq: 311.13, endFreq: 293.66, offset: 0.30, duration: 0.15, type: "sawtooth", gain: 0.11 }, // Eb4
        { freq: 261.63, endFreq: 130.81, offset: 0.46, duration: 0.36, type: "sawtooth", gain: 0.12 }  // C4 -> C3 drop
      ]);
    },

    /**
     * Toggle mute state and return the new boolean (true = muted).
     */
    toggleMute: function () {
      muted = !muted;
      return muted;
    },

    /**
     * Return current mute state (true = muted, false = sound on).
     */
    isMuted: function () {
      return muted;
    }
  };

  global.SnakeAudio = SnakeAudio;
})(window);
